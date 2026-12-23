import crypto from "node:crypto";
import { firestoreGetDoc, VerifiedAuthUser } from "./firestoreRest.js";

// Strictly server-side allowlist module (never imported by client code).
const BOOTSTRAP_ADMIN_EMAIL = "sandhyaamadhu711@gmail.com";

export function getServerAdminAllowlist(): Set<string> {
  const raw = (process.env.ADMIN_EMAILS || "").trim();
  if (raw) {
    const parsed = raw
      .split(",")
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean);
    if (parsed.length > 0) {
      return new Set(parsed);
    }
  }
  return new Set([BOOTSTRAP_ADMIN_EMAIL]);
}

export function isEmailInServerAdminAllowlist(email?: string | null): boolean {
  if (!email) return false;
  return getServerAdminAllowlist().has(email.trim().toLowerCase());
}

export function hashAllowlistEmail(email: string): string {
  return crypto.createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}

export async function verifyProtectedAdmin(
  user: VerifiedAuthUser | null,
  idToken?: string
): Promise<boolean> {
  if (!user || !user.emailVerified || !idToken) {
    return false;
  }

  // 1. Check server-side environment/backend allowlist first
  if (isEmailInServerAdminAllowlist(user.email)) {
    return true;
  }

  // 2. Check locked-down Firestore admin registries (client writes disabled by rules)
  const [uidAdminDoc, emailAllowDoc] = await Promise.all([
    firestoreGetDoc("admins", user.uid, idToken),
    user.email ? firestoreGetDoc("admin_allowlist", hashAllowlistEmail(user.email), idToken) : Promise.resolve(null),
  ]);

  if (uidAdminDoc) return true;
  if (emailAllowDoc && emailAllowDoc.active !== false) return true;

  return false;
}
