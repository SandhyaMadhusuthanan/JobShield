import dns from "node:dns/promises";
import net from "node:net";

export interface RdapDomainResult {
  domain: string;
  available: boolean;
  registrar?: string;
  registrationDate?: string;
  lastChangedDate?: string;
  expirationDate?: string;
  domainAgeDays?: number;
  isNewlyRegistered?: boolean;
  riskFlag: "safe_established" | "caution_new_domain" | "high_risk_brand_new" | "unavailable";
  summary: string;
  source: "rdap.org";
}

export interface CareersPageCheckResult {
  checkedUrl: string;
  reachable: boolean;
  httpStatus?: number;
  roleKeywordMatched: boolean;
  matchedTerms: string[];
  hasJobPortalSignals: boolean;
  summary: string;
}

export interface DnsVerificationResult {
  domain: string;
  verified: boolean;
  method: "dns_txt" | "mx_only" | "failed";
  txtRecordsFound: string[];
  mxRecordsFound: string[];
  summary: string;
}

export interface McaCompanyRecord {
  cin: string;
  registeredName: string;
  status: "Active" | "Strike Off" | "Amalgamated";
  roc: string;
  incorporationDate: string;
  officialDomain: string;
  verificationSource: string;
  transparencyNote: string;
}

const PRIVATE_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "metadata.google.internal",
  "metadata",
]);

function isPrivateOrReservedIp(ip: string): boolean {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map((n) => parseInt(n, 10));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (
      lower === "::" ||
      lower === "::1" ||
      lower.startsWith("fc") ||
      lower.startsWith("fd") ||
      lower.startsWith("fe80") ||
      lower.startsWith("::ffff:127.") ||
      lower.startsWith("::ffff:10.") ||
      lower.startsWith("::ffff:192.168.") ||
      lower.startsWith("::ffff:169.254.")
    ) {
      return true;
    }
    return false;
  }
  return true;
}

/**
 * SSRF Guard: Ensures outbound requests only target public HTTP/HTTPS hosts.
 */
export async function validateSafeExternalUrl(rawUrl: string): Promise<{ safe: boolean; url?: URL; reason?: string }> {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { safe: false, reason: "Only http and https protocols are permitted." };
    }
    if (parsed.username || parsed.password) {
      return { safe: false, reason: "Embedded credentials in URLs are not permitted." };
    }
    const host = parsed.hostname.toLowerCase();
    if (!host || PRIVATE_HOSTNAMES.has(host) || host.endsWith(".local") || host.endsWith(".internal")) {
      return { safe: false, reason: "Internal or private hostnames are blocked." };
    }
    if (net.isIP(host)) {
      if (isPrivateOrReservedIp(host)) {
        return { safe: false, reason: "Private or reserved IP targets are blocked." };
      }
      return { safe: true, url: parsed };
    }
    try {
      const resolved = await dns.lookup(host, { all: true });
      if (!resolved.length) {
        return { safe: false, reason: "Domain could not be resolved." };
      }
      for (const addr of resolved) {
        if (isPrivateOrReservedIp(addr.address)) {
          return { safe: false, reason: "Domain resolves to a private or reserved network range." };
        }
      }
    } catch {
      return { safe: false, reason: "DNS resolution failed for hostname." };
    }
    return { safe: true, url: parsed };
  } catch {
    return { safe: false, reason: "Malformed URL." };
  }
}

export function normalizeCleanDomain(input: string): string {
  return (input || "")
    .trim()
    .toLowerCase()
    .replace(/^mailto:/, "")
    .replace(/^.*@/, "")
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .split("?")[0]
    .split(":")[0];
}

const FREE_WEBMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.in",
  "rediffmail.com",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "protonmail.com",
  "proton.me",
  "icloud.com",
  "zohomail.in",
]);

export function isFreeWebmailDomain(domainOrEmail: string): boolean {
  const dom = normalizeCleanDomain(domainOrEmail);
  return FREE_WEBMAIL_DOMAINS.has(dom);
}

/**
 * Live RDAP Domain Age & Registration Lookup via public rdap.org bootstrap API.
 */
export async function lookupDomainRdap(domainInput: string): Promise<RdapDomainResult> {
  const domain = normalizeCleanDomain(domainInput);
  if (!domain || !domain.includes(".") || domain.length > 160 || !/^[a-z0-9.-]+$/.test(domain)) {
    return {
      domain: domain || "unknown",
      available: false,
      riskFlag: "unavailable",
      summary: "No valid domain provided for RDAP registration lookup.",
      source: "rdap.org",
    };
  }

  try {
    const response = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      headers: { Accept: "application/rdap+json, application/json" },
      signal: AbortSignal.timeout(4500),
    });

    if (!response.ok) {
      return {
        domain,
        available: false,
        riskFlag: "unavailable",
        summary: `RDAP registry returned HTTP ${response.status} for ${domain}. Manual WHOIS verification recommended.`,
        source: "rdap.org",
      };
    }

    const data: any = await response.json();
    const events: Array<{ eventAction?: string; eventDate?: string }> = Array.isArray(data?.events) ? data.events : [];

    const regEvent = events.find((e) => e.eventAction?.toLowerCase() === "registration");
    const changedEvent = events.find(
      (e) => e.eventAction?.toLowerCase() === "last changed" || e.eventAction?.toLowerCase() === "last update of rdap database"
    );
    const expEvent = events.find((e) => e.eventAction?.toLowerCase() === "expiration");

    let registrar: string | undefined;
    if (Array.isArray(data?.entities)) {
      const regEntity = data.entities.find(
        (ent: any) => Array.isArray(ent?.roles) && ent.roles.includes("registrar")
      );
      const fnCard = regEntity?.vcardArray?.[1]?.find((entry: any) => entry?.[0] === "fn");
      if (fnCard && typeof fnCard[3] === "string") {
        registrar = fnCard[3];
      } else if (typeof regEntity?.handle === "string") {
        registrar = regEntity.handle;
      }
    }

    const regDateStr = regEvent?.eventDate;
    let domainAgeDays: number | undefined;
    if (regDateStr) {
      const regTime = Date.parse(regDateStr);
      if (!Number.isNaN(regTime)) {
        domainAgeDays = Math.max(0, Math.floor((Date.now() - regTime) / (1000 * 60 * 60 * 24)));
      }
    }

    let riskFlag: RdapDomainResult["riskFlag"] = "safe_established";
    let isNewlyRegistered = false;
    let summary = `Domain ${domain} registered via ${registrar || "accredited registrar"}`;

    if (typeof domainAgeDays === "number") {
      if (domainAgeDays < 90) {
        riskFlag = "high_risk_brand_new";
        isNewlyRegistered = true;
        summary = `HIGH RISK: Domain ${domain} was registered only ${domainAgeDays} day(s) ago (${regDateStr?.slice(0, 10)}). Impersonator domains are typically created within 90 days.`;
      } else if (domainAgeDays < 365) {
        riskFlag = "caution_new_domain";
        isNewlyRegistered = true;
        summary = `CAUTION: Domain ${domain} is relatively young (${domainAgeDays} days old, registered ${regDateStr?.slice(0, 10)}). Confirm corporate ownership.`;
      } else {
        const years = (domainAgeDays / 365).toFixed(1);
        summary = `Established domain ${domain}: active for ~${years} years (${domainAgeDays} days, registered ${regDateStr?.slice(0, 10)})${registrar ? ` via ${registrar}` : ""}.`;
      }
    } else {
      riskFlag = "caution_new_domain";
      summary = `RDAP record found for ${domain}${registrar ? ` (${registrar})` : ""}, registration timestamp unavailable.`;
    }

    return {
      domain,
      available: true,
      registrar,
      registrationDate: regDateStr?.slice(0, 10),
      lastChangedDate: changedEvent?.eventDate?.slice(0, 10),
      expirationDate: expEvent?.eventDate?.slice(0, 10),
      domainAgeDays,
      isNewlyRegistered,
      riskFlag,
      summary,
      source: "rdap.org",
    };
  } catch (err: any) {
    return {
      domain,
      available: false,
      riskFlag: "unavailable",
      summary: `Live RDAP lookup for ${domain} timed out or is unavailable (${err?.name || "network"}). Verify via ICANN lookup before proceeding.`,
      source: "rdap.org",
    };
  }
}

/**
 * Live Careers Page Check: SSRF-safe server fetch of official careers URL & job title keyword matching.
 */
export async function checkCareersPageForJob(
  careersUrl: string,
  roleTitle?: string
): Promise<CareersPageCheckResult> {
  const safeCheck = await validateSafeExternalUrl(careersUrl);
  if (!safeCheck.safe || !safeCheck.url) {
    return {
      checkedUrl: careersUrl,
      reachable: false,
      roleKeywordMatched: false,
      matchedTerms: [],
      hasJobPortalSignals: false,
      summary: `Blocked unsafe or invalid careers URL: ${safeCheck.reason || "invalid URL"}`,
    };
  }

  try {
    const res = await fetch(safeCheck.url.toString(), {
      method: "GET",
      headers: {
        "User-Agent": "JobShield-Verification-Bot/1.0 (+https://jobshield.local)",
        Accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) {
      return {
        checkedUrl: safeCheck.url.toString(),
        reachable: false,
        httpStatus: res.status,
        roleKeywordMatched: false,
        matchedTerms: [],
        hasJobPortalSignals: false,
        summary: `Careers portal returned HTTP ${res.status}. Portal may block automated fetches or use client-rendered ATS.`,
      };
    }

    const rawHtml = (await res.text()).slice(0, 260000);
    // Strip scripts/styles and HTML tags safely to analyze visible text only
    const textOnly = rawHtml
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .toLowerCase();

    const portalKeywords = ["careers", "jobs", "openings", "apply", "requisition", "hiring", "positions", "search jobs"];
    const hasJobPortalSignals = portalKeywords.some((kw) => textOnly.includes(kw));

    const matchedTerms: string[] = [];
    if (roleTitle && roleTitle.trim()) {
      const stopWords = new Set(["and", "for", "the", "with", "job", "role", "position", "junior", "senior", "remote"]);
      const tokens = roleTitle
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 3 && !stopWords.has(t));
      for (const tok of tokens.slice(0, 6)) {
        if (textOnly.includes(tok)) {
          matchedTerms.push(tok);
        }
      }
    }

    const roleKeywordMatched = matchedTerms.length > 0;
    const summary = roleKeywordMatched
      ? `Live careers portal reachable (HTTP ${res.status}); matched role terms (${matchedTerms.join(", ")}) on ${safeCheck.url.hostname}.`
      : hasJobPortalSignals
      ? `Official careers portal (${safeCheck.url.hostname}) is live (HTTP ${res.status}). Modern JS-rendered ATS portals require searching exact Requisition ID in-browser.`
      : `Fetched ${safeCheck.url.hostname} (HTTP ${res.status}), but explicit active job board keywords were sparse.`;

    return {
      checkedUrl: safeCheck.url.toString(),
      reachable: true,
      httpStatus: res.status,
      roleKeywordMatched,
      matchedTerms,
      hasJobPortalSignals,
      summary,
    };
  } catch (err: any) {
    return {
      checkedUrl: safeCheck.url.toString(),
      reachable: false,
      roleKeywordMatched: false,
      matchedTerms: [],
      hasJobPortalSignals: false,
      summary: `Could not reach careers URL directly (${err?.name || "timeout"}). Open the official URL in a browser to verify.`,
    };
  }
}

/**
 * Live DNS TXT & MX Verification for Employer Onboarding & Email Domain Checks.
 */
export async function verifyEmployerDnsTxt(
  domainInput: string,
  expectedToken?: string
): Promise<DnsVerificationResult> {
  const domain = normalizeCleanDomain(domainInput);
  if (!domain || !domain.includes(".") || !/^[a-z0-9.-]+$/.test(domain)) {
    return {
      domain: domain || "invalid",
      verified: false,
      method: "failed",
      txtRecordsFound: [],
      mxRecordsFound: [],
      summary: "Invalid corporate domain format.",
    };
  }

  let txtRecordsFound: string[] = [];
  let mxRecordsFound: string[] = [];

  try {
    const txtRaw = await Promise.race([
      dns.resolveTxt(domain),
      new Promise<string[][]>((_, rej) => setTimeout(() => rej(new Error("timeout")), 3500)),
    ]);
    txtRecordsFound = txtRaw.map((chunks) => chunks.join("")).slice(0, 20);
  } catch {
    txtRecordsFound = [];
  }

  try {
    const mxRaw = await Promise.race([
      dns.resolveMx(domain),
      new Promise<Array<{ exchange: string; priority: number }>>((_, rej) => setTimeout(() => rej(new Error("timeout")), 3500)),
    ]);
    mxRecordsFound = mxRaw.map((m) => `${m.exchange} (prio ${m.priority})`).slice(0, 10);
  } catch {
    mxRecordsFound = [];
  }

  const tokenNeedle = expectedToken ? `jobshield-verify=${expectedToken}` : "jobshield-verify=";
  const txtMatched = txtRecordsFound.some((rec) => rec.includes(tokenNeedle));

  if (txtMatched) {
    return {
      domain,
      verified: true,
      method: "dns_txt",
      txtRecordsFound,
      mxRecordsFound,
      summary: `Verified! Found DNS TXT ownership token (${tokenNeedle}) on ${domain}.`,
    };
  }

  if (mxRecordsFound.length > 0) {
    return {
      domain,
      verified: false,
      method: "mx_only",
      txtRecordsFound,
      mxRecordsFound,
      summary: `Domain ${domain} has live MX mail servers (${mxRecordsFound[0]}), but TXT record "${tokenNeedle}" is not yet published. Add the TXT record or complete official corporate email confirmation / manual MCA audit.`,
    };
  }

  return {
    domain,
    verified: false,
    method: "failed",
    txtRecordsFound,
    mxRecordsFound,
    summary: `No matching TXT verification token or MX mail servers resolved for ${domain}.`,
  };
}

/**
 * Hand-Verified MCA (Ministry of Corporate Affairs) Corporate Registry Subset
 * Explicitly disclosed as a manual demo subset because MCA v3 portals forbid unauthenticated automated scraping.
 */
export const HAND_VERIFIED_MCA_COMPANIES: McaCompanyRecord[] = [
  {
    cin: "L22210MH1995PLC084781",
    registeredName: "Tata Consultancy Services Limited",
    status: "Active",
    roc: "RoC-Mumbai",
    incorporationDate: "1995-01-19",
    officialDomain: "tcs.com",
    verificationSource: "Hand-Verified MCA Master Data (Demo Registry)",
    transparencyNote: "CIN verified manually via official MCA portal; automated scraping is disabled per portal terms.",
  },
  {
    cin: "L85110KA1981PLC013115",
    registeredName: "Infosys Limited",
    status: "Active",
    roc: "RoC-Bangalore",
    incorporationDate: "1981-07-02",
    officialDomain: "infosys.com",
    verificationSource: "Hand-Verified MCA Master Data (Demo Registry)",
    transparencyNote: "CIN verified manually via official MCA portal; automated scraping is disabled per portal terms.",
  },
  {
    cin: "L32102KA1945PLC020800",
    registeredName: "Wipro Limited",
    status: "Active",
    roc: "RoC-Bangalore",
    incorporationDate: "1945-12-29",
    officialDomain: "wipro.com",
    verificationSource: "Hand-Verified MCA Master Data (Demo Registry)",
    transparencyNote: "CIN verified manually via official MCA portal; automated scraping is disabled per portal terms.",
  },
  {
    cin: "L65920MH1994PLC080618",
    registeredName: "HDFC Bank Limited",
    status: "Active",
    roc: "RoC-Mumbai",
    incorporationDate: "1994-08-30",
    officialDomain: "hdfcbank.com",
    verificationSource: "Hand-Verified MCA Master Data (Demo Registry)",
    transparencyNote: "CIN verified manually via official MCA portal; automated scraping is disabled per portal terms.",
  },
  {
    cin: "L65190GJ1994PLC021012",
    registeredName: "ICICI Bank Limited",
    status: "Active",
    roc: "RoC-Ahmedabad",
    incorporationDate: "1994-01-05",
    officialDomain: "icicibank.com",
    verificationSource: "Hand-Verified MCA Master Data (Demo Registry)",
    transparencyNote: "CIN verified manually via official MCA portal; automated scraping is disabled per portal terms.",
  },
  {
    cin: "L99999MH1946PLC004768",
    registeredName: "Larsen & Toubro Limited",
    status: "Active",
    roc: "RoC-Mumbai",
    incorporationDate: "1946-02-07",
    officialDomain: "larsentoubro.com",
    verificationSource: "Hand-Verified MCA Master Data (Demo Registry)",
    transparencyNote: "CIN verified manually via official MCA portal; automated scraping is disabled per portal terms.",
  },
  {
    cin: "L85110TN1979PLC008035",
    registeredName: "Apollo Hospitals Enterprise Limited",
    status: "Active",
    roc: "RoC-Chennai",
    incorporationDate: "1979-12-05",
    officialDomain: "apollohospitals.com",
    verificationSource: "Hand-Verified MCA Master Data (Demo Registry)",
    transparencyNote: "CIN verified manually via official MCA portal; automated scraping is disabled per portal terms.",
  },
  {
    cin: "L62100DL2004PLC129768",
    registeredName: "InterGlobe Aviation Limited (IndiGo)",
    status: "Active",
    roc: "RoC-Delhi",
    incorporationDate: "2004-01-13",
    officialDomain: "goindigo.in",
    verificationSource: "Hand-Verified MCA Master Data (Demo Registry)",
    transparencyNote: "CIN verified manually via official MCA portal; automated scraping is disabled per portal terms.",
  },
  {
    cin: "U72900KA2012PTC066107",
    registeredName: "Flipkart Internet Private Limited",
    status: "Active",
    roc: "RoC-Bangalore",
    incorporationDate: "2012-10-01",
    officialDomain: "flipkart.com",
    verificationSource: "Hand-Verified MCA Master Data (Demo Registry)",
    transparencyNote: "CIN verified manually via official MCA portal; automated scraping is disabled per portal terms.",
  },
  {
    cin: "U72900KA2013PTC096568",
    registeredName: "Amazon Seller Services Private Limited",
    status: "Active",
    roc: "RoC-Bangalore",
    incorporationDate: "2013-02-07",
    officialDomain: "amazon.jobs",
    verificationSource: "Hand-Verified MCA Master Data (Demo Registry)",
    transparencyNote: "CIN verified manually via official MCA portal; automated scraping is disabled per portal terms.",
  },
];

export function lookupHandVerifiedMca(companyNameOrDomain: string): McaCompanyRecord | null {
  const q = (companyNameOrDomain || "").toLowerCase().trim();
  if (!q) return null;
  return (
    HAND_VERIFIED_MCA_COMPANIES.find((rec) => {
      const reg = rec.registeredName.toLowerCase();
      const dom = rec.officialDomain.toLowerCase();
      const shortBrand = dom.split(".")[0];
      return (
        reg.includes(q) ||
        q.includes(shortBrand) ||
        q.includes(dom) ||
        (shortBrand === "tcs" && q.includes("tata consultancy")) ||
        (shortBrand === "larsentoubro" && (q.includes("l&t") || q.includes("larsen")))
      );
    }) || null
  );
}
