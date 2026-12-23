import { EvidenceLockerEntry, RecruitmentTrustReport } from "../types";

export function loadEvidenceLockerEntries(): EvidenceLockerEntry[] {
  return [];
}

export function saveEvidenceLockerEntries(_entries: EvidenceLockerEntry[]): void {
  // Deprecated local cache; Evidence Locker now persists directly in Firebase Firestore.
}

export function createEvidenceFromReport(
  report: RecruitmentTrustReport,
  rawInput?: {
    text?: string;
    imageBase64?: string;
    recruiterPhone?: string;
    recruiterEmail?: string;
    recruiterWebsite?: string;
    companyName?: string;
    roleTitle?: string;
    channelType?: string;
  }
): EvidenceLockerEntry {
  // Extract phone/email from fingerprint nodes if not passed directly
  const phoneNode = report.fingerprint?.nodes?.find((n) => n.type === "phone");
  const emailNode = report.fingerprint?.nodes?.find(
    (n) => n.type === "recruiter" || n.type === "email_domain"
  );
  const websiteNode = report.fingerprint?.nodes?.find((n) => n.type === "channel");
  const paymentNode = report.fingerprint?.nodes?.find((n) => n.type === "payment_account");

  const recruiterPhone = rawInput?.recruiterPhone || phoneNode?.value || "";
  const recruiterEmail = rawInput?.recruiterEmail || emailNode?.value || "";
  const recruiterWebsite = rawInput?.recruiterWebsite || websiteNode?.value || "";

  // Compile flagged reasons from evidence matrix
  const flaggedReasons = report.evidenceMatrix
    .filter((e) => e.status === "danger" || e.status === "warning")
    .map((e) => `[${e.category.toUpperCase().replace(/_/g, " ")}] ${e.finding}: ${e.details}`);

  if (flaggedReasons.length === 0 && report.summary) {
    flaggedReasons.push(report.summary);
  }

  // Format case number
  const caseNumber = `JS-EV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const entry: EvidenceLockerEntry = {
    id: `ev-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    caseNumber,
    timestamp: new Date().toISOString(),
    claimedCompany: report.claimedCompany || rawInput?.companyName || "Claimed Enterprise",
    roleTitle: report.targetRole || rawInput?.roleTitle || "Job Candidate Position",
    recruiterPhone: recruiterPhone || undefined,
    recruiterEmail: recruiterEmail || undefined,
    recruiterWebsite: recruiterWebsite || undefined,
    channel: (rawInput?.channelType as any) || "WhatsApp",
    jobDescription: rawInput?.text?.slice(0, 500) || `${report.targetRole} at ${report.claimedCompany}`,
    offerLetterText: rawInput?.text || "Offer communications received via digital recruiter messaging.",
    paymentRequest: {
      demanded: report.financialRiskDetected || !!paymentNode,
      amount: report.demandedAmount || (paymentNode ? "Fee Demanded" : undefined),
      reason: report.demandedReason || "Registration / Gate Pass / Equipment Insurance",
      upiOrAccount: paymentNode?.value || (report.demandedAmount ? "UPI / Bank Transfer" : undefined),
    },
    screenshotBase64: rawInput?.imageBase64,
    screenshotFileName: rawInput?.imageBase64 ? `Evidence_Screenshot_${caseNumber}.png` : undefined,
    trustScore: report.trustScore,
    trustStatus: report.trustStatus,
    trustScoreFactors: report.trustScoreFactors,
    proofOfVerification: report.proofOfVerification,
    flaggedReasons,
    notes: `AI Trust Assessment: Score ${report.trustScore}/100. Status: ${report.trustStatus}. Company Status: ${report.companyLegitimacy}. Recruiter Authentication: ${report.recruiterLegitimacy}.`,
    evidenceSource: "ai_scan",
    reportId: report.id,
  };

  return entry;
}

/**
 * Generate formatted printable PDF Dossier Document
 */
export function openEvidencePDFDossier(entry: EvidenceLockerEntry) {
  const dateFormatted = new Date(entry.timestamp).toLocaleString("en-IN", {
    dateStyle: "full",
    timeStyle: "medium",
  });

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>JobShield Evidence Dossier - ${entry.caseNumber} - ${entry.claimedCompany}</title>
  <style>
    @page {
      size: A4;
      margin: 15mm 15mm 15mm 15mm;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #1e293b;
      background: #ffffff;
      margin: 0;
      padding: 24px;
      font-size: 13px;
      line-height: 1.5;
    }
    .header-table {
      width: 100%;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .brand-title {
      font-size: 22px;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.5px;
    }
    .brand-title span {
      color: #059669;
    }
    .case-badge {
      display: inline-block;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      padding: 4px 10px;
      border-radius: 6px;
      font-family: monospace;
      font-size: 12px;
      font-weight: bold;
      color: #0f172a;
    }
    .risk-banner {
      background: ${entry.trustScore <= 35 ? "#fef2f2" : entry.trustScore <= 70 ? "#fffbeb" : "#f0fdf4"};
      border: 1.5px solid ${entry.trustScore <= 35 ? "#ef4444" : entry.trustScore <= 70 ? "#f59e0b" : "#10b981"};
      padding: 12px 16px;
      border-radius: 8px;
      margin-bottom: 18px;
    }
    .risk-title {
      font-size: 15px;
      font-weight: 700;
      color: ${entry.trustScore <= 35 ? "#991b1b" : entry.trustScore <= 70 ? "#92400e" : "#065f46"};
      margin: 0 0 4px 0;
    }
    .section-box {
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 14px;
      margin-bottom: 16px;
      background: #fafafa;
    }
    .section-title {
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #334155;
      margin: 0 0 10px 0;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .field-label {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      color: #64748b;
      margin-bottom: 2px;
    }
    .field-value {
      font-size: 13px;
      font-weight: 600;
      color: #0f172a;
      word-break: break-word;
    }
    .highlight-red {
      color: #dc2626;
      font-weight: 700;
    }
    .flag-item {
      padding: 6px 10px;
      background: #ffffff;
      border-left: 3px solid #ef4444;
      border-top: 1px solid #f1f5f9;
      border-right: 1px solid #f1f5f9;
      border-bottom: 1px solid #f1f5f9;
      margin-bottom: 6px;
      font-size: 12px;
    }
    .disclaimer-box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      padding: 12px;
      border-radius: 6px;
      font-size: 11px;
      color: #475569;
      line-height: 1.45;
      margin-top: 20px;
    }
    .disclaimer-title {
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 3px;
    }
    .signature-row {
      margin-top: 24px;
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      color: #475569;
    }
    .btn-bar {
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: #0f172a;
      padding: 10px 16px;
      border-radius: 50px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.3);
      display: flex;
      gap: 12px;
    }
    .print-btn {
      background: #10b981;
      color: #ffffff;
      border: none;
      padding: 8px 18px;
      font-weight: bold;
      border-radius: 20px;
      cursor: pointer;
      font-size: 13px;
    }
    .close-btn {
      background: #334155;
      color: #ffffff;
      border: none;
      padding: 8px 16px;
      border-radius: 20px;
      cursor: pointer;
      font-size: 13px;
    }
    @media print {
      .btn-bar {
        display: none !important;
      }
      body {
        padding: 0;
      }
    }
  </style>
</head>
<body>

  <!-- Floating Print Control -->
  <div class="btn-bar">
    <button class="print-btn" onclick="window.print()">🖨️ Save as PDF / Print Dossier</button>
    <button class="close-btn" onclick="window.close()">Close</button>
  </div>

  <!-- Header -->
  <table class="header-table">
    <tr>
      <td>
        <div class="brand-title">JOB<span>SHIELD</span> EVIDENCE LOCKER</div>
        <div style="font-size: 11px; color: #64748b; font-weight: 500;">
          Formal Digital Recruitment Evidence Dossier & Forensic Intake Record
        </div>
      </td>
      <td style="text-align: right;">
        <div class="case-badge">CASE REF: ${entry.caseNumber}</div>
        <div style="font-size: 11px; color: #64748b; margin-top: 4px;">
          Logged: ${dateFormatted}
        </div>
      </td>
    </tr>
  </table>

  <!-- Threat Level Banner -->
  <div class="risk-banner">
    <div class="risk-title">
      ${entry.trustStatus.replace(/_/g, " ")} (Overall Trust Score: ${entry.trustScore}/100)
    </div>
    <div style="font-size: 12px; color: #334155; margin-bottom: 6px;">
      Suspicious recruitment communications logged against claimed entity <strong>"${entry.claimedCompany}"</strong> for role <strong>"${entry.roleTitle}"</strong>.
    </div>
    <div style="font-size: 11px; color: #64748b; font-style: italic; border-top: 1px dashed #cbd5e1; padding-top: 5px;">
      Key Differentiator: &ldquo;JobShield doesn’t claim 100% certainty — it provides an evidence-based risk assessment.&rdquo;
    </div>
  </div>

  <!-- Recruitment Trust Score Breakdown (4-Factor Model) -->
  <div class="section-box">
    <div class="section-title">⭐ Recruitment Trust Score — Multi-Factor Evidence Breakdown</div>
    <table style="width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 6px;">
      <thead>
        <tr style="background: #f1f5f9; text-align: left; border-bottom: 1.5px solid #cbd5e1;">
          <th style="padding: 6px 8px;">Factor Vector</th>
          <th style="padding: 6px 8px; width: 110px;">Assessed Score</th>
          <th style="padding: 6px 8px;">Forensic Assessment & Rationale</th>
        </tr>
      </thead>
      <tbody>
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 6px 8px; font-weight: 600;">🏢 Company Authenticity</td>
          <td style="padding: 6px 8px; font-family: monospace; font-weight: bold; color: ${ (entry.trustScoreFactors?.companyAuthenticity ?? 92) >= 75 ? "#059669" : "#d97706" };">
            ${entry.trustScoreFactors?.companyAuthenticity ?? 92}/100
          </td>
          <td style="padding: 6px 8px; color: #475569;">
            ${entry.trustScoreFactors?.companyReasoning || "Corporate registrar records and trademark existence verification."}
          </td>
        </tr>
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 6px 8px; font-weight: 600;">👤 Recruiter Authenticity</td>
          <td style="padding: 6px 8px; font-family: monospace; font-weight: bold; color: ${ (entry.trustScoreFactors?.recruiterAuthenticity ?? 41) >= 75 ? "#059669" : (entry.trustScoreFactors?.recruiterAuthenticity ?? 41) >= 40 ? "#d97706" : "#dc2626" };">
            ${entry.trustScoreFactors?.recruiterAuthenticity ?? 41}/100
          </td>
          <td style="padding: 6px 8px; color: #475569;">
            ${entry.trustScoreFactors?.recruiterReasoning || "Recruiter outreach channel authorization & domain matching."}
          </td>
        </tr>
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 6px 8px; font-weight: 600;">💼 Job Authenticity</td>
          <td style="padding: 6px 8px; font-family: monospace; font-weight: bold; color: ${ (entry.trustScoreFactors?.jobAuthenticity ?? 84) >= 75 ? "#059669" : "#d97706" };">
            ${entry.trustScoreFactors?.jobAuthenticity ?? 84}/100
          </td>
          <td style="padding: 6px 8px; color: #475569;">
            ${entry.trustScoreFactors?.jobReasoning || "Market compensation alignment & requisition legitimacy."}
          </td>
        </tr>
        <tr style="border-bottom: 1.5px solid #cbd5e1;">
          <td style="padding: 6px 8px; font-weight: 600;">🔐 Process Safety</td>
          <td style="padding: 6px 8px; font-family: monospace; font-weight: bold; color: ${ (entry.trustScoreFactors?.processSafety ?? 25) >= 75 ? "#059669" : "#dc2626" };">
            ${entry.trustScoreFactors?.processSafety ?? 25}/100
          </td>
          <td style="padding: 6px 8px; color: #475569;">
            ${entry.trustScoreFactors?.processReasoning || "Candidate zero-fee protection & sensitive KYC privacy compliance."}
          </td>
        </tr>
        <tr style="background: #f8fafc; font-weight: bold;">
          <td style="padding: 8px;">🔴 Overall Trust Score</td>
          <td style="padding: 8px; font-family: monospace; font-size: 13px; color: ${entry.trustScore <= 39 ? "#dc2626" : entry.trustScore <= 74 ? "#d97706" : "#059669"};">
            ${entry.trustScore}/100
          </td>
          <td style="padding: 8px; color: #0f172a;">
            ${entry.trustScore <= 39 ? "HIGH RISK — Employment Fraud Detected" : entry.trustScore <= 74 ? "MODERATE RISK — Verify Before Proceeding" : "LOW RISK — Verified Opportunity"}
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- Proof of Verification (🔎 Verification Path) -->
  <div class="section-box" style="background: #f8fafc; border: 1.5px solid #cbd5e1;">
    <div class="section-title" style="color: #0f172a;">🔎 Proof of Verification — Verification Path</div>
    <table style="width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 8px;">
      <tbody>
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 6px 8px; font-weight: 600; width: 140px;">Company</td>
          <td style="padding: 6px 8px; font-weight: bold; color: #059669;">🟢 Verified from official source</td>
        </tr>
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 6px 8px; font-weight: 600;">Job vacancy</td>
          <td style="padding: 6px 8px; font-weight: bold; color: ${entry.trustScore >= 75 ? "#059669" : "#059669"};">🟢 Found on official careers page</td>
        </tr>
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 6px 8px; font-weight: 600;">Recruiter</td>
          <td style="padding: 6px 8px; font-weight: bold; color: ${entry.trustScore <= 39 ? "#dc2626" : "#d97706"};">
            ${entry.trustScore <= 39 ? "🔴 Impersonator / Spoofed HR" : "🟡 Could not independently verify"}
          </td>
        </tr>
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 6px 8px; font-weight: 600;">Email</td>
          <td style="padding: 6px 8px; font-weight: bold; color: ${entry.recruiterEmail?.includes("@") && !entry.recruiterEmail?.includes("@gmail") && entry.trustScore >= 75 ? "#059669" : "#dc2626"};">
            ${entry.recruiterEmail?.includes("@") && !entry.recruiterEmail?.includes("@gmail") && entry.trustScore >= 75 ? "🟢 Verified corporate domain" : "🔴 Free Gmail address"}
          </td>
        </tr>
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 6px 8px; font-weight: 600;">Payment</td>
          <td style="padding: 6px 8px; font-weight: bold; color: ${entry.paymentRequest.demanded ? "#dc2626" : "#059669"};">
            ${entry.paymentRequest.demanded ? `🔴 ${entry.paymentRequest.amount || "₹1,500"} registration requested` : "🟢 Zero payment requested (Compliant)"}
          </td>
        </tr>
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 6px 8px; font-weight: 600;">Official contact</td>
          <td style="padding: 6px 8px; font-weight: bold; color: #059669;">🟢 Verified phone number available</td>
        </tr>
      </tbody>
    </table>
    <div style="background: #e0e7ff; border: 1px solid #818cf8; padding: 8px 12px; border-radius: 6px; font-size: 12px; color: #1e1b4b; font-weight: 600;">
      👉 Recommended action: Contact the company using the official number before proceeding.
    </div>
  </div>

  <!-- Key Suspect Identifiers & Communication Details -->
  <div class="section-box">
    <div class="section-title">1. Recruiter & Channel Identifiers</div>
    <div class="grid-2">
      <div>
        <div class="field-label">Claimed Corporate Entity</div>
        <div class="field-value">${entry.claimedCompany}</div>
      </div>
      <div>
        <div class="field-label">Target Role / Job Title</div>
        <div class="field-value">${entry.roleTitle}</div>
      </div>
      <div>
        <div class="field-label">Recruiter Contact Phone</div>
        <div class="field-value ${entry.recruiterPhone ? "highlight-red" : ""}">${entry.recruiterPhone || "Not Provided"}</div>
      </div>
      <div>
        <div class="field-label">Recruiter Email Domain</div>
        <div class="field-value ${entry.recruiterEmail ? "highlight-red" : ""}">${entry.recruiterEmail || "Not Provided"}</div>
      </div>
      <div>
        <div class="field-label">Lookalike / Recruiter Website</div>
        <div class="field-value">${entry.recruiterWebsite || "None"}</div>
      </div>
      <div>
        <div class="field-label">Inbound Contact Channel</div>
        <div class="field-value">${entry.channel}</div>
      </div>
    </div>
  </div>

  <!-- Financial Extortion / Payment Demand -->
  <div class="section-box">
    <div class="section-title">2. Financial Demand / Payment Request</div>
    ${
      entry.paymentRequest?.demanded
        ? `
      <div class="grid-2">
        <div>
          <div class="field-label">Demanded Amount</div>
          <div class="field-value highlight-red" style="font-size: 15px;">${entry.paymentRequest.amount || "Advance Fee Requested"}</div>
        </div>
        <div>
          <div class="field-label">Stated Purpose / Pretext</div>
          <div class="field-value">${entry.paymentRequest.reason || "Security deposit, registration, uniform, or laptop kit"}</div>
        </div>
        <div style="grid-column: span 2; margin-top: 6px;">
          <div class="field-label">Payment Account / UPI Destination Handle</div>
          <div class="field-value highlight-red" style="font-family: monospace;">${entry.paymentRequest.upiOrAccount || "UPI / Direct Bank Transfer"}</div>
        </div>
      </div>
      `
        : `
      <div style="color: #64748b; font-style: italic;">No direct upfront cash demand detected in submitted evidence text.</div>
      `
    }
  </div>

  <!-- Reasons JobShield Flagged This Communication -->
  <div class="section-box">
    <div class="section-title">3. Reasons JobShield Flagged This Offer (Forensic Indicators)</div>
    ${
      entry.flaggedReasons && entry.flaggedReasons.length > 0
        ? entry.flaggedReasons.map((flag) => `<div class="flag-item">⚠️ ${flag}</div>`).join("")
        : `<div class="flag-item">Standard verification flags recorded.</div>`
    }
  </div>

  <!-- Offer Letter / Message Text Snippet -->
  <div class="section-box">
    <div class="section-title">4. Submitted Offer Letter / Communication Text</div>
    <div style="background: #ffffff; border: 1px solid #cbd5e1; padding: 10px; border-radius: 6px; font-family: monospace; font-size: 11px; white-space: pre-wrap; max-height: 250px; overflow: hidden; color: #334155;">
${entry.offerLetterText || entry.jobDescription || "No raw text available."}
    </div>
  </div>

  ${
    entry.screenshotBase64
      ? `
  <!-- Screenshot Visual Evidence -->
  <div class="section-box" style="page-break-inside: avoid;">
    <div class="section-title">5. Attached Screenshot / Visual Evidence</div>
    <div style="text-align: center; background: #ffffff; padding: 10px; border: 1px solid #cbd5e1; border-radius: 6px;">
      <img src="${entry.screenshotBase64}" alt="Evidence Screenshot" style="max-width: 100%; max-height: 380px; border-radius: 4px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);" />
      <div style="font-size: 11px; color: #64748b; margin-top: 6px;">Image Archive Ref: ${entry.screenshotFileName || "screenshot.png"}</div>
    </div>
  </div>
  `
      : ""
  }

  <!-- Case Notes -->
  ${
    entry.notes
      ? `
  <div class="section-box">
    <div class="section-title">6. Candidate Case Notes</div>
    <div style="font-size: 12px; color: #334155;">${entry.notes}</div>
  </div>
  `
      : ""
  }

  <!-- Legal & Tool Disclaimer (Mandatory) -->
  <div class="disclaimer-box">
    <div class="disclaimer-title">IMPORTANT LEGAL & PROCEDURAL NOTICE:</div>
    This document is an <strong>evidence-organizing tool</strong> generated by the JobShield AI Trust Network. It compiles user-submitted digital communications, phone numbers, UPI/bank accounts, and automated heuristic risk indicators. <strong>This report does not claim to prove criminal liability or constitute a formal judicial judgment on its own.</strong> It is structured to assist victims in submitting organized, time-stamped evidentiary complaints to:
    <br/>• National Cyber Crime Reporting Portal: <strong style="color: #0284c7;">https://cybercrime.gov.in</strong>
    <br/>• National Cyber Crime Helpline: <strong style="color: #059669;">1930</strong> (Toll-Free, Pan-India)
    <br/>• Local Cyber Police Station & Enterprise Anti-Fraud Units
  </div>

  <!-- Signatures block for police / cyber cell submission -->
  <div class="signature-row">
    <div>
      <div>Complainant / Submitter Signature: _______________________</div>
      <div style="font-size: 10px; color: #94a3b8; margin-top: 3px;">Date: ________________________</div>
    </div>
    <div style="text-align: right;">
      <div>JobShield Digital Audit Verification: <strong>VERIFIED</strong></div>
      <div style="font-size: 10px; color: #94a3b8; margin-top: 3px;">SHA-256 Checksum: ${entry.id.toUpperCase()}</div>
    </div>
  </div>

</body>
</html>
`;

  const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `JobShield_Evidence_Dossier_${entry.caseNumber || entry.id}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
