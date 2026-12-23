export type EntityKind = "phone" | "email" | "domain" | "UPI" | "URL";

/**
 * Redacts Aadhaar (12 digits), PAN (ABCDE1234F), Bank Account numbers, and Card digits
 * before any text or evidence case is saved to Firestore.
 */
export function redactSensitivePII(text: string = ""): {
  redactedText: string;
  redactionCount: number;
  redactedTypes: string[];
} {
  if (!text) return { redactedText: "", redactionCount: 0, redactedTypes: [] };

  let output = text;
  let redactionCount = 0;
  const types = new Set<string>();

  // 1. PAN Card Pattern: 5 uppercase letters + 4 digits + 1 letter
  output = output.replace(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/gi, () => {
    redactionCount++;
    types.add("PAN");
    return "[REDACTED-PAN]";
  });

  // 2. Aadhaar Pattern: 12 digits (spaced, hyphenated, or contiguous, not starting with 0/1 or contextualized)
  output = output.replace(/\b[2-9][0-9]{3}[\s-]?[0-9]{4}[\s-]?[0-9]{4}\b/g, (match) => {
    // Avoid mistaking 10-digit Indian phone numbers (+91 ...)
    const digits = match.replace(/\D/g, "");
    if (digits.length === 12) {
      redactionCount++;
      types.add("Aadhaar");
      return "[REDACTED-AADHAAR]";
    }
    return match;
  });

  // 3. Bank Account Numbers (contextualized like A/c No, Account No, or 11-18 contiguous digits)
  output = output.replace(
    /\b(?:a\/c|acct|account|acc\s*no\.?|bank\s*a\/c)[\s:#-]*([0-9]{9,18})\b/gi,
    (full) => {
      redactionCount++;
      types.add("Bank Account");
      return full.replace(/[0-9]{9,18}/, "[REDACTED-BANK-AC]");
    }
  );
  output = output.replace(/\b[0-9]{13,18}\b/g, () => {
    redactionCount++;
    types.add("Bank Account");
    return "[REDACTED-BANK-AC]";
  });

  // 4. IFSC Codes (e.g. SBIN0001234)
  output = output.replace(/\b[A-Z]{4}0[A-Z0-9]{6}\b/g, () => {
    redactionCount++;
    types.add("IFSC");
    return "[REDACTED-IFSC]";
  });

  return {
    redactedText: output,
    redactionCount,
    redactedTypes: Array.from(types),
  };
}

export function normalizeEntityValue(type: EntityKind, rawValue: string): string {
  const clean = (rawValue || "").trim();
  if (!clean) return "";

  switch (type) {
    case "phone": {
      const digits = clean.replace(/\D/g, "");
      if (digits.length >= 10) {
        return `+91${digits.slice(-10)}`;
      }
      return digits;
    }
    case "email":
      return clean.toLowerCase();
    case "UPI":
      return clean.toLowerCase();
    case "domain": {
      return clean
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .replace(/^www\./, "")
        .split("/")[0]
        .split("?")[0];
    }
    case "URL": {
      return clean.toLowerCase().split("?")[0];
    }
    default:
      return clean.toLowerCase();
  }
}

export function maskEntityForDisplay(type: EntityKind, normalized: string): string {
  if (!normalized) return "";
  switch (type) {
    case "phone": {
      if (normalized.length >= 6) {
        return `${normalized.slice(0, 3)} ******${normalized.slice(-4)}`;
      }
      return "***";
    }
    case "email": {
      const [local, dom] = normalized.split("@");
      if (!dom) return "***";
      return `${local.slice(0, 2)}***@${dom}`;
    }
    case "UPI": {
      const [handle, psp] = normalized.split("@");
      if (!psp) return "***";
      return `${handle.slice(0, 3)}***@${psp}`;
    }
    case "domain":
    case "URL":
      return normalized;
    default:
      return normalized;
  }
}

/**
 * Deterministic SHA-256 hex digest (safe across browser + Node WebCrypto)
 * returning a Firestore-valid document ID (hex lowercase <= 64 chars).
 */
export async function computeEntityDocId(type: EntityKind, rawValue: string): Promise<string> {
  const normalized = normalizeEntityValue(type, rawValue);
  const input = `${type}:${normalized}`;
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  const bytes = Array.from(new Uint8Array(digest));
  return bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function extractAllEntitiesFromText(
  text: string = "",
  extras?: { phone?: string; email?: string; website?: string }
): Array<{ type: EntityKind; raw: string; normalized: string }> {
  const found: Array<{ type: EntityKind; raw: string; normalized: string }> = [];
  const seen = new Set<string>();

  const add = (type: EntityKind, raw?: string) => {
    if (!raw || !raw.trim()) return;
    const normalized = normalizeEntityValue(type, raw);
    if (!normalized || normalized.length < 3) return;
    const key = `${type}:${normalized}`;
    if (!seen.has(key)) {
      seen.add(key);
      found.push({ type, raw: raw.trim(), normalized });
    }
  };

  if (extras?.phone) add("phone", extras.phone);
  if (extras?.email) {
    add("email", extras.email);
    const parts = extras.email.split("@");
    if (parts[1]) add("domain", parts[1]);
  }
  if (extras?.website) {
    add("URL", extras.website);
    add("domain", extras.website);
  }

  // Extract UPI IDs
  const upiRegex = /\b[a-zA-Z0-9._-]{2,}@(?:okaxis|okicici|oksbi|okhdfcbank|ybl|ibl|axl|paytm|icici|sbi|hdfcbank|apl|upi|fbl|kotak|indus|barodampay|federal|airtel|jio)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = upiRegex.exec(text)) !== null) {
    add("UPI", m[0]);
  }

  // Extract Emails (excluding UPI handles already caught)
  const emailRegex = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
  while ((m = emailRegex.exec(text)) !== null) {
    add("email", m[0]);
    const dom = m[0].split("@")[1];
    if (dom) add("domain", dom);
  }

  // Extract Phone Numbers (Indian/International 10+ digits)
  const phoneRegex = /(?:\+?\d{1,3}[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g;
  while ((m = phoneRegex.exec(text)) !== null) {
    add("phone", m[0]);
  }

  // Extract URLs
  const urlRegex = /\bhttps?:\/\/[^\s<>"{}|\\^`[\]]+/gi;
  while ((m = urlRegex.exec(text)) !== null) {
    add("URL", m[0]);
    add("domain", m[0]);
  }

  return found;
}
