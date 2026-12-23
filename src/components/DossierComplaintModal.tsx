import React, { useState } from "react";
import { RecruitmentTrustReport } from "../types";
import { FileText, Download, Copy, Check, X } from "lucide-react";

interface Props {
  report: RecruitmentTrustReport;
  onClose: () => void;
}

export const DossierComplaintModal: React.FC<Props> = ({ report, onClose }) => {
  const [candidateName, setCandidateName] = useState("");
  const [candidatePhone, setCandidatePhone] = useState("");
  const [candidateCity, setCandidateCity] = useState("Bengaluru, Karnataka");
  const [copied, setCopied] = useState(false);

  const incidentDate = new Date(report.timestamp).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const complaintDraftText = `COMPLAINT REGARDING CYBER EMPLOYMENT FRAUD & IMPERSONATION
To:
The Cyber Crime Police Station / National Cyber Crime Reporting Portal (cybercrime.gov.in)
Emergency Helpline Reference: 1930

1. COMPLAINANT DETAILS:
Name: ${candidateName || "[Complainant Full Name]"}
Contact Number: ${candidatePhone || "[Complainant Phone Number]"}
Location / City: ${candidateCity}
Date of Incident: ${incidentDate}

2. ACCUSED / SUSPECT RECRUITER DETAILS:
Impersonated Enterprise: ${report.claimedCompany}
Claimed Job Role: ${report.targetRole}
Recruiter Domain / Contact: ${report.fingerprint.nodes.find((n) => n.type === "recruiter" || n.type === "email_domain")?.value || "Unverified Contact"}
Payment / Extortion Demanded: ${report.demandedAmount || "Registration / Security Fee"} (${report.demandedReason || "Laptop / Gate Pass / Training deposit"})
Channel Used: WhatsApp / Telegram / SMS / Email

3. STATEMENT OF FACTS & MODUS OPERANDI:
The suspect approached the complainant falsely presenting themselves as an authorized human resources representative of "${report.claimedCompany}".
The suspect presented a fraudulent employment offer and demanded financial transfers / confidential identity documents under the guise of mandatory onboarding procedures.

4. FORENSIC EVIDENCE & JOBSHIELD TRUST LAYER ANALYSIS:
- JobShield Verification Report ID: ${report.id}
- Calculated Trust Score: ${report.trustScore} / 100 (${report.trustStatus})
- Company Status: ${report.companyLegitimacy === "genuine" ? "Legitimate enterprise identity exists, but suspect is an impersonator." : "Unverified entity"}
- Recruiter Authentication: Impersonator / Unverified Agent
- Identified Red Flags:
${report.evidenceMatrix.filter((e) => e.rating === "high_risk" || e.rating === "critical_scam").map((e) => `  * [${e.category.toUpperCase()}]: ${e.explanation}`).join("\n")}

5. PRAYER / RELIEF SOUGHT:
It is requested that:
a) An investigation be initiated against the phone number, email domain, and UPI accounts linked to this scam.
b) The recipient financial handles and SIM cards associated with the fraudster be blocked to prevent loss to other job-seeking youths.
c) Necessary legal action be taken under relevant sections of the Information Technology Act and Indian Penal Code.

Complainant Signature: _______________________
Date: ${incidentDate}
Verification Report Timestamp: ${report.timestamp}
`;

  const handleCopy = () => {
    navigator.clipboard.writeText(complaintDraftText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownload = () => {
    const element = document.createElement("a");
    const file = new Blob([complaintDraftText], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = `JobShield_CyberCrime_Complaint_${report.claimedCompany.replace(/\s+/g, "_")}_${report.id}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div
      className="fixed inset-0 js-modal-backdrop z-50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="js-modal-panel rounded-2xl max-w-2xl w-full overflow-hidden my-8 max-h-[90vh] flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 js-modal-header gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg js-badge-danger shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold js-text-primary">
                Official Cyber Crime Complaint &amp; Evidence Dossier
              </h3>
              <p className="text-xs js-text-muted">
                Pre-formatted formal incident report ready for submission to National Cybercrime Portal (1930 / cybercrime.gov.in)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg js-btn-ghost shrink-0"
            aria-label="Close complaint dossier"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* User Input Section to personalize complaint */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 js-surface-inset p-3.5 rounded-xl text-xs">
            <div>
              <label className="block js-text-muted font-medium mb-1">Your Full Name</label>
              <input
                type="text"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full px-2.5 py-1.5 js-input rounded-lg"
              />
            </div>

            <div>
              <label className="block js-text-muted font-medium mb-1">Your Contact Phone</label>
              <input
                type="text"
                value={candidatePhone}
                onChange={(e) => setCandidatePhone(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="w-full px-2.5 py-1.5 js-input rounded-lg"
              />
            </div>

            <div>
              <label className="block js-text-muted font-medium mb-1">City / State</label>
              <input
                type="text"
                value={candidateCity}
                onChange={(e) => setCandidateCity(e.target.value)}
                placeholder="e.g. Hyderabad, Telangana"
                className="w-full px-2.5 py-1.5 js-input rounded-lg"
              />
            </div>
          </div>

          {/* Complaint Text Box */}
          <div className="js-surface-inset p-4 rounded-xl font-mono text-xs js-text-secondary leading-relaxed max-h-[320px] overflow-y-auto whitespace-pre-wrap">
            {complaintDraftText}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 js-modal-footer">
          <div className="text-xs js-text-muted flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--success-color)" }} />
            <span>Formatted for Section 66D IT Act &amp; Section 419/420 IPC</span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopy}
              className="px-3.5 py-2 js-btn-neutral text-xs font-semibold rounded-xl flex items-center space-x-1.5"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 js-text-success" />
                  <span>Copied to Clipboard!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Complaint</span>
                </>
              )}
            </button>

            <button
              onClick={handleDownload}
              className="px-4 py-2 js-btn-danger text-xs font-bold rounded-xl flex items-center space-x-1.5 shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>Download Evidence Dossier (.txt)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
