import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import {
  EntityKind,
  computeEntityDocId,
  maskEntityForDisplay,
  normalizeEntityValue,
} from "../utils/privacyAndRedaction.js";

interface FirebaseClientConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

function loadFirebaseConfig(): FirebaseClientConfig {
  const cfgPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (!fs.existsSync(cfgPath)) {
    throw new Error("Missing firebase-applet-config.json");
  }
  const parsed = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
  return {
    projectId: parsed.projectId,
    apiKey: parsed.apiKey,
    firestoreDatabaseId: parsed.firestoreDatabaseId || "(default)",
  };
}

const fbConfig = loadFirebaseConfig();

// Initialize Firebase Admin ONLY for stateless ID token verification (zero IAM needed on Starter Tier)
if (getApps().length === 0) {
  initializeApp({ projectId: fbConfig.projectId });
}

export interface VerifiedAuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

export async function verifyBearerToken(authHeader?: string): Promise<VerifiedAuthUser | null> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    const decoded = await getAuth().verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email || "",
      emailVerified: Boolean(decoded.email_verified),
      name: typeof decoded.name === "string" ? decoded.name : undefined,
    };
  } catch (err) {
    console.warn("ID token verification failed:", err instanceof Error ? err.message : err);
    return null;
  }
}

export function extractBearerToken(authHeader?: string): string | undefined {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return undefined;
  return authHeader.slice(7).trim() || undefined;
}

// --- Sliding-Window Rate Limiter ---
const rateLimitBuckets = new Map<string, number[]>();

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const timestamps = (rateLimitBuckets.get(bucketKey) || []).filter((ts) => ts > windowStart);

  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] || now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateLimitBuckets.set(bucketKey, timestamps);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  timestamps.push(now);
  rateLimitBuckets.set(bucketKey, timestamps);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - timestamps.length),
    retryAfterSeconds: 0,
  };
}

// --- Firestore REST API Helpers (Starter-Tier Safe: Enforces firestore.rules via Caller Token) ---

const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${fbConfig.projectId}/databases/${fbConfig.firestoreDatabaseId}`;

function encodeFirestoreValue(val: unknown): Record<string, unknown> {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === "string") return { stringValue: val };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (val instanceof Date) {
    return { timestampValue: val.toISOString() };
  }
  if (Array.isArray(val)) {
    return {
      arrayValue: {
        values: val.map((item) => encodeFirestoreValue(item)),
      },
    };
  }
  if (typeof val === "object") {
    const fields: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = encodeFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function decodeFirestoreValue(val: any): any {
  if (!val || typeof val !== "object") return undefined;
  if ("nullValue" in val) return null;
  if ("stringValue" in val) return val.stringValue;
  if ("booleanValue" in val) return val.booleanValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("timestampValue" in val) return val.timestampValue;
  if ("arrayValue" in val) {
    return Array.isArray(val.arrayValue?.values)
      ? val.arrayValue.values.map((v: any) => decodeFirestoreValue(v))
      : [];
  }
  if ("mapValue" in val) {
    const out: Record<string, any> = {};
    const fields = val.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

export function decodeFirestoreDocument(docJson: any): Record<string, any> | null {
  if (!docJson || !docJson.fields) return null;
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(docJson.fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  if (!out.id && typeof docJson.name === "string") {
    out.id = docJson.name.split("/").pop();
  }
  return out;
}

export function toFirestoreFields(data: Record<string, unknown>): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) {
      fields[k] = encodeFirestoreValue(v);
    }
  }
  return fields;
}

export async function firestoreGetDoc(
  collection: string,
  docId: string,
  idToken?: string
): Promise<Record<string, any> | null> {
  try {
    const safeId = encodeURIComponent(docId);
    const url = `${FIRESTORE_BASE}/documents/${collection}/${safeId}?key=${fbConfig.apiKey}`;
    const headers: Record<string, string> = {};
    if (idToken) headers.Authorization = `Bearer ${idToken}`;

    const res = await fetch(url, { headers, signal: AbortSignal.timeout(4000) });
    if (res.status === 404) return null;
    if (!res.ok) return null;
    const json = await res.json();
    return decodeFirestoreDocument(json);
  } catch {
    return null;
  }
}

export async function firestoreListCollection(
  collection: string,
  pageSize = 30,
  idToken?: string
): Promise<Array<Record<string, any>>> {
  try {
    const url = `${FIRESTORE_BASE}/documents/${collection}?pageSize=${pageSize}&key=${fbConfig.apiKey}`;
    const headers: Record<string, string> = {};
    if (idToken) headers.Authorization = `Bearer ${idToken}`;

    const res = await fetch(url, { headers, signal: AbortSignal.timeout(4500) });
    if (!res.ok) return [];
    const json: any = await res.json();
    const docs = Array.isArray(json?.documents) ? json.documents : [];
    return docs.map((d: any) => decodeFirestoreDocument(d)).filter(Boolean) as Array<Record<string, any>>;
  } catch {
    return [];
  }
}

export async function firestoreRunQueryEquals(
  collection: string,
  fieldPath: string,
  value: string,
  idToken?: string,
  limitCount = 50
): Promise<Array<Record<string, any>>> {
  try {
    const url = `${FIRESTORE_BASE}/documents:runQuery?key=${fbConfig.apiKey}`;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (idToken) headers.Authorization = `Bearer ${idToken}`;

    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: collection }],
          where: {
            fieldFilter: {
              field: { fieldPath },
              op: "EQUAL",
              value: { stringValue: value },
            },
          },
          limit: limitCount,
        },
      }),
      signal: AbortSignal.timeout(4500),
    });

    if (!res.ok) return [];
    const rows: any = await res.json();
    if (!Array.isArray(rows)) return [];
    return rows
      .map((row) => decodeFirestoreDocument(row?.document))
      .filter(Boolean) as Array<Record<string, any>>;
  } catch {
    return [];
  }
}

export async function firestoreCommitWrite(params: {
  collection: string;
  docId: string;
  data: Record<string, unknown>;
  idToken: string;
  serverTimestampFields?: string[];
  updateMask?: string[];
  mustExist?: boolean;
}): Promise<{ ok: boolean; status: number; error?: string }> {
  const {
    collection,
    docId,
    data,
    idToken,
    serverTimestampFields = [],
    updateMask,
    mustExist,
  } = params;

  const docPath = `projects/${fbConfig.projectId}/databases/${fbConfig.firestoreDatabaseId}/documents/${collection}/${docId}`;
  const writeObj: Record<string, any> = {
    update: {
      name: docPath,
      fields: toFirestoreFields(data),
    },
  };

  if (serverTimestampFields.length > 0) {
    writeObj.updateTransforms = serverTimestampFields.map((fieldPath) => ({
      fieldPath,
      setToServerValue: "REQUEST_TIME",
    }));
  }

  if (updateMask && updateMask.length > 0) {
    writeObj.updateMask = { fieldPaths: updateMask };
  }

  if (typeof mustExist === "boolean") {
    writeObj.currentDocument = { exists: mustExist };
  }

  try {
    const res = await fetch(`${FIRESTORE_BASE}/documents:commit?key=${fbConfig.apiKey}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ writes: [writeObj] }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      const errText = await res.text();
      return { ok: false, status: res.status, error: errText };
    }
    return { ok: true, status: 200 };
  } catch (err: any) {
    return { ok: false, status: 500, error: err?.message || "Firestore commit failed" };
  }
}

export async function firestoreDeleteDoc(params: {
  collection: string;
  docId: string;
  idToken: string;
}): Promise<{ ok: boolean; status: number; error?: string }> {
  const { collection, docId, idToken } = params;
  try {
    const safeId = encodeURIComponent(docId);
    const url = `${FIRESTORE_BASE}/documents/${collection}/${safeId}?key=${fbConfig.apiKey}`;
    const res = await fetch(url, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) {
      const errText = await res.text();
      return { ok: false, status: res.status, error: errText };
    }
    return { ok: true, status: 200 };
  } catch (err: any) {
    return { ok: false, status: 500, error: err?.message || "Firestore delete failed" };
  }
}

export function computeEntityDocIdNode(type: EntityKind, rawValue: string): string {
  const normalized = normalizeEntityValue(type, rawValue);
  return crypto.createHash("sha256").update(`${type}:${normalized}`).digest("hex");
}

export async function lookupEntityAggregateFromFirestore(
  type: EntityKind,
  rawValue: string
): Promise<{
  entityId: string;
  type: EntityKind;
  maskedPreview: string;
  found: boolean;
  reportCount: number;
  lastClaimedCompany?: string;
  firstSeen?: string;
  lastSeen?: string;
}> {
  const normalized = normalizeEntityValue(type, rawValue);
  const entityId = await computeEntityDocId(type, normalized);
  const maskedPreview = maskEntityForDisplay(type, normalized);
  const doc = await firestoreGetDoc("entities", entityId);

  if (!doc) {
    return {
      entityId,
      type,
      maskedPreview,
      found: false,
      reportCount: 0,
    };
  }

  return {
    entityId,
    type,
    maskedPreview: doc.maskedPreview || maskedPreview,
    found: true,
    reportCount: Number(doc.reportCount || 0),
    lastClaimedCompany: doc.lastClaimedCompany,
    firstSeen: doc.firstSeen,
    lastSeen: doc.lastSeen,
  };
}

export async function upsertIncrementEntityInFirestore(params: {
  idToken: string;
  type: EntityKind;
  rawValue: string;
  claimedCompany?: string;
}): Promise<{ ok: boolean; entityId: string; reportCount: number }> {
  const { idToken, type, rawValue, claimedCompany } = params;
  const normalized = normalizeEntityValue(type, rawValue);
  const entityId = computeEntityDocIdNode(type, normalized);
  const maskedPreview = maskEntityForDisplay(type, normalized);
  const valueHash = crypto.createHash("sha256").update(normalized).digest("hex");

  const existing = await firestoreGetDoc("entities", entityId, idToken);
  if (existing) {
    const nextCount = Number(existing.reportCount || 0) + 1;
    const res = await firestoreCommitWrite({
      collection: "entities",
      docId: entityId,
      idToken,
      mustExist: true,
      updateMask: claimedCompany ? ["reportCount", "lastClaimedCompany"] : ["reportCount"],
      serverTimestampFields: ["lastSeen"],
      data: {
        reportCount: nextCount,
        ...(claimedCompany ? { lastClaimedCompany: claimedCompany.slice(0, 150) } : {}),
      },
    });
    return { ok: res.ok, entityId, reportCount: res.ok ? nextCount : Number(existing.reportCount || 0) };
  }

  const res = await firestoreCommitWrite({
    collection: "entities",
    docId: entityId,
    idToken,
    mustExist: false,
    serverTimestampFields: ["firstSeen", "lastSeen"],
    data: {
      id: entityId,
      type,
      value: valueHash,
      maskedPreview,
      reportCount: 1,
      ...(claimedCompany ? { lastClaimedCompany: claimedCompany.slice(0, 150) } : {}),
    },
  });
  return { ok: res.ok, entityId, reportCount: res.ok ? 1 : 0 };
}
