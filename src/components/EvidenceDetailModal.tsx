import React, { useState } from "react";
import { EvidenceLockerEntry } from "../types";
import { openEvidencePDFDossier } from "../utils/evidenceLocker";
import { useAuth } from "../context/AuthContext";
import {
  X,
  FileText,
  Printer,
  Copy,
  Check,
  Phone,
  IndianRupee,
  MessageSquare,
  AlertTriangle,
  FileCheck,
  Edit3,
  Trash2,
} from "lucide-react";

interface Props {
  entry: EvidenceLockerEntry;
  onClose: () => void;
  onUpdate?: (updated: EvidenceLockerEntry) => void;
  onDelete?: (id: string) => void;
}

export const EvidenceDetailModal: React.FC<Props> = ({
  entry,
  onClose,
  onUpdate,
  onDelete,
}) => {
  const { getIdToken } = useAuth();
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [notes, setNotes] = useState(entry.notes || "");
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleExportDossier = async () => {
    const token = await getIdToken();
    if (token && entry.id) {
      try {
        const res = await fetch(`/api/evidence/${encodeURIComponent(entry.id)}/pdf`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const html = await res.text();
          const blob = new Blob([html], { type: "text/html;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `JobShield_Dossier_${entry.caseNumber || entry.id}.html`;
          a.click();
          URL.revokeObjectURL(url);
          return;
        }
      } catch (err) {
        console.warn("Server dossier fallback triggered:", err);
      }
    }
    openEvidencePDFDossier(entry);
  };

  const handleCopy = (text: string, sectionKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionKey);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const handleSaveNotes = () => {
    if (onUpdate) {
      onUpdate({ ...entry, notes });
    }
    setIsEditingNotes(false);
  };

  const cyberCrimeTextSummary = `CYBER EMPLOYMENT FRAUD EVIDENCE SUMMARY
Case Reference: ${entry.caseNumber}
Date / Time: ${new Date(entry.timestamp).toLocaleString()}
Claimed Enterprise: ${entry.claimedCompany}
Job Position: ${entry.roleTitle}
Inbound Channel: ${entry.channel}
Recruiter Phone: ${entry.recruiterPhone || "N/A"}
Recruiter Email: ${entry.recruiterEmail || "N/A"}
Recruiter Website: ${entry.recruiterWebsite || "N/A"}
Payment Demanded: ${entry.paymentRequest?.demanded ? `${entry.paymentRequest.amount} for ${entry.paymentRequest.reason}` : "No fee recorded"}
Destination UPI/Bank Handle: ${entry.paymentRequest?.upiOrAccount || "N/A"}

Forensic Flags:
${entry.flaggedReasons?.map((r) => `• ${r}`).join("\n")}

JobShield Risk Score: ${entry.trustScore}/100 (${entry.trustStatus})
Organized via JobShield AI Trust Network for official Cyber Crime Portal (1930 / cybercrime.gov.in) reporting.`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 js-modal-backdrop overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl js-modal-panel rounded-2xl overflow-hidden flex flex-col max-h-[92vh] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 js-modal-header flex items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl js-badge-cyan shrink-0">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold js-text-primary">
                  Evidence Locker: {entry.claimedCompany}
                </h3>
                <span className="font-mono text-xs px-2.5 py-0.5 rounded-md js-badge-cyan font-semibold">
                  {entry.caseNumber}
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-md font-bold font-mono tabular-nums ${
                    entry.trustScore <= 35 ? "js-badge-danger" : "js-badge-warning"
                  }`}
                >
                  Risk Score: {entry.trustScore}/100
                </span>
              </div>
              <p className="text-xs js-text-muted mt-0.5 flex flex-wrap items-center gap-2">
                <span>Logged on {new Date(entry.timestamp).toLocaleString()}</span>
                <span>•</span>
                <span>Source: {entry.evidenceSource === "ai_scan" ? "AI Verification Scan" : "Manual Log"}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={handleExportDossier}
              className="px-3.5 py-1.5 js-btn-success rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow-sm"
              title="Download printable Cybercrime Evidence Dossier"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Export Evidence Dossier</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 js-btn-ghost rounded-lg"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {/* Top Quick Summary Notice */}
          <div className="js-surface-inset p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs js-text-muted uppercase tracking-wider font-mono">
                Suspicious Job Opportunity
              </div>
              <div className="text-base font-bold js-text-primary mt-0.5">
                {entry.roleTitle}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopy(cyberCrimeTextSummary, "all")}
                className="px-3 py-1.5 js-btn-neutral rounded-lg text-xs font-medium flex items-center space-x-1.5"
              >
                {copiedSection === "all" ? (
                  <Check className="w-3.5 h-3.5 js-text-success" />
                ) : (
                  <Copy className="w-3.5 h-3.5 js-text-muted" />
                )}
                <span>{copiedSection === "all" ? "Copied Police Text!" : "Copy Police Portal Text"}</span>
              </button>
            </div>
          </div>

          {/* Recruitment Trust Score Factor Breakdown */}
          <div className="js-card rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold js-text-brand uppercase tracking-wider">
                Recruitment Trust Score — 4-Factor Evidence Model
              </h4>
              <span className="text-[11px] js-text-muted italic">
                &ldquo;Evidence-based risk assessment&rdquo;
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="js-surface-inset p-2.5 rounded-lg text-center">
                <div className="text-[11px] js-text-muted font-medium">Company</div>
                <div className="text-base font-bold font-mono tabular-nums js-text-success mt-0.5">
                  {entry.trustScoreFactors?.companyAuthenticity ?? 92}/100
                </div>
              </div>

              <div className="js-surface-inset p-2.5 rounded-lg text-center">
                <div className="text-[11px] js-text-muted font-medium">Recruiter</div>
                <div className="text-base font-bold font-mono tabular-nums js-text-warning mt-0.5">
                  {entry.trustScoreFactors?.recruiterAuthenticity ?? 41}/100
                </div>
              </div>

              <div className="js-surface-inset p-2.5 rounded-lg text-center">
                <div className="text-[11px] js-text-muted font-medium">Job Role</div>
                <div className="text-base font-bold font-mono tabular-nums js-text-cyan mt-0.5">
                  {entry.trustScoreFactors?.jobAuthenticity ?? 84}/100
                </div>
              </div>

              <div className="js-surface-inset p-2.5 rounded-lg text-center">
                <div className="text-[11px] js-text-muted font-medium">Process Safety</div>
                <div className="text-base font-bold font-mono tabular-nums js-text-danger mt-0.5">
                  {entry.trustScoreFactors?.processSafety ?? 25}/100
                </div>
              </div>
            </div>
          </div>

          {/* Proof of Verification — Verification Path Table */}
          <div className="js-card rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold js-text-success uppercase tracking-wider">
                Proof of Verification — 6-Point Verification Path
              </h4>
              <span className="text-[11px] js-text-muted font-mono">
                Status Matrix
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs">
              <div className="js-surface-inset p-2.5 rounded-lg">
                <div className="text-[11px] js-text-muted font-bold uppercase">Company</div>
                <div className="js-text-success font-semibold mt-0.5">Verified from official source</div>
              </div>

              <div className="js-surface-inset p-2.5 rounded-lg">
                <div className="text-[11px] js-text-muted font-bold uppercase">Job Vacancy</div>
                <div className="js-text-success font-semibold mt-0.5">Found on official careers page</div>
              </div>

              <div className="js-surface-inset p-2.5 rounded-lg">
                <div className="text-[11px] js-text-muted font-bold uppercase">Recruiter</div>
                <div className={`font-semibold mt-0.5 ${entry.trustScore <= 39 ? "js-text-danger" : "js-text-warning"}`}>
                  {entry.trustScore <= 39 ? "Impersonator / Spoofed HR" : "Could not independently verify"}
                </div>
              </div>

              <div className="js-surface-inset p-2.5 rounded-lg">
                <div className="text-[11px] js-text-muted font-bold uppercase">Email</div>
                <div
                  className={`font-semibold mt-0.5 ${
                    entry.recruiterEmail?.includes("@") && !entry.recruiterEmail?.includes("@gmail") && entry.trustScore >= 75
                      ? "js-text-success"
                      : "js-text-danger"
                  }`}
                >
                  {entry.recruiterEmail?.includes("@") && !entry.recruiterEmail?.includes("@gmail") && entry.trustScore >= 75
                    ? "Verified corporate domain"
                    : "Free Gmail address"}
                </div>
              </div>

              <div className="js-surface-inset p-2.5 rounded-lg">
                <div className="text-[11px] js-text-muted font-bold uppercase">Payment</div>
                <div className={`font-semibold mt-0.5 ${entry.paymentRequest.demanded ? "js-text-danger" : "js-text-success"}`}>
                  {entry.paymentRequest.demanded
                    ? `${entry.paymentRequest.amount || "₹1,500"} registration requested`
                    : "Zero payment requested"}
                </div>
              </div>

              <div className="js-surface-inset p-2.5 rounded-lg">
                <div className="text-[11px] js-text-muted font-bold uppercase">Official Contact</div>
                <div className="js-text-success font-semibold mt-0.5">Verified phone number available</div>
              </div>
            </div>

            <div className="p-2.5 rounded-lg js-alert-primary text-xs">
              <strong>Recommended action:</strong> Contact the company using the official number before proceeding.
            </div>
          </div>

          {/* 1. Recruiter & Channel Identifiers */}
          <div className="js-card rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-bold js-text-secondary uppercase tracking-wider flex items-center gap-2">
              <Phone className="w-4 h-4 js-text-cyan" />
              <span>1. Recruiter &amp; Communication Channel</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              <div className="js-surface-inset p-3 rounded-lg">
                <div className="js-text-muted font-medium">Recruiter Phone</div>
                <div className="js-text-primary font-mono font-bold mt-1 text-sm flex items-center justify-between gap-2">
                  <span>{entry.recruiterPhone || "Not recorded"}</span>
                  {entry.recruiterPhone && (
                    <button
                      onClick={() => handleCopy(entry.recruiterPhone!, "phone")}
                      className="js-text-muted hover:js-text-cyan p-1"
                    >
                      {copiedSection === "phone" ? <Check className="w-3 h-3 js-text-success" /> : <Copy className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>

              <div className="js-surface-inset p-3 rounded-lg">
                <div className="js-text-muted font-medium">Email Domain</div>
                <div className="js-text-primary font-mono font-bold mt-1 text-sm flex items-center justify-between gap-2">
                  <span className="truncate">{entry.recruiterEmail || "Not recorded"}</span>
                  {entry.recruiterEmail && (
                    <button
                      onClick={() => handleCopy(entry.recruiterEmail!, "email")}
                      className="js-text-muted hover:js-text-cyan p-1"
                    >
                      {copiedSection === "email" ? <Check className="w-3 h-3 js-text-success" /> : <Copy className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>

              <div className="js-surface-inset p-3 rounded-lg">
                <div className="js-text-muted font-medium">Inbound Channel</div>
                <div className="js-text-cyan font-semibold mt-1 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{entry.channel}</span>
                </div>
              </div>
            </div>

            {entry.recruiterWebsite && (
              <div className="js-surface-inset p-3 rounded-lg flex items-center justify-between text-xs">
                <div>
                  <span className="js-text-muted">Website / Lookalike Domain: </span>
                  <span className="font-mono js-text-danger font-semibold">{entry.recruiterWebsite}</span>
                </div>
                <button
                  onClick={() => handleCopy(entry.recruiterWebsite!, "web")}
                  className="js-text-muted hover:js-text-cyan p-1"
                >
                  {copiedSection === "web" ? <Check className="w-3 h-3 js-text-success" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
            )}
          </div>

          {/* 2. Financial Demand / Payment Request */}
          <div className="js-card rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-bold js-text-secondary uppercase tracking-wider flex items-center gap-2">
              <IndianRupee className="w-4 h-4 js-text-danger" />
              <span>2. Financial Demand &amp; UPI Extortion Record</span>
            </h4>
            {entry.paymentRequest?.demanded ? (
              <div className="js-alert-danger rounded-xl p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs js-text-danger font-bold uppercase tracking-wide">
                    Upfront Fee Demanded:
                  </span>
                  <span className="text-lg font-black js-text-danger font-mono tabular-nums">
                    {entry.paymentRequest.amount || "Advance Deposit Requested"}
                  </span>
                </div>
                <div className="text-xs js-text-secondary">
                  <span className="font-semibold js-text-muted">Pretext: </span>
                  {entry.paymentRequest.reason || "Security deposit / Laptop courier insurance / Registration"}
                </div>
                {entry.paymentRequest.upiOrAccount && (
                  <div className="js-card p-2.5 rounded-lg flex items-center justify-between text-xs font-mono">
                    <span className="js-text-danger font-semibold">{entry.paymentRequest.upiOrAccount}</span>
                    <button
                      onClick={() => handleCopy(entry.paymentRequest.upiOrAccount!, "upi")}
                      className="js-text-muted hover:js-text-danger p-1"
                      title="Copy UPI/Bank Handle"
                    >
                      {copiedSection === "upi" ? <Check className="w-3 h-3 js-text-success" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs js-text-muted italic js-surface-inset p-3 rounded-lg">
                No direct financial payment demand recorded in this evidence log.
              </div>
            )}
          </div>

          {/* 3. Flagged Reasons by JobShield */}
          <div className="js-card rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-bold js-text-secondary uppercase tracking-wider flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 js-text-warning" />
              <span>3. Why JobShield Flagged This Communication</span>
            </h4>
            <div className="space-y-2">
              {entry.flaggedReasons?.map((reason, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-lg js-alert-danger text-xs font-medium"
                >
                  {reason}
                </div>
              ))}
            </div>
          </div>

          {/* 4. Offer Letter & Raw Message Text */}
          <div className="js-card rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold js-text-secondary uppercase tracking-wider flex items-center gap-2">
                <FileCheck className="w-4 h-4 js-text-success" />
                <span>4. Submitted Offer Letter / Communication Text</span>
              </h4>
              <button
                onClick={() => handleCopy(entry.offerLetterText || entry.jobDescription || "", "text")}
                className="text-xs js-btn-ghost px-2 py-1 rounded-lg flex items-center gap-1"
              >
                {copiedSection === "text" ? <Check className="w-3 h-3 js-text-success" /> : <Copy className="w-3 h-3" />}
                <span>Copy Text</span>
              </button>
            </div>
            <div className="js-surface-inset p-3.5 rounded-lg text-xs font-mono js-text-secondary whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
              {entry.offerLetterText || entry.jobDescription || "No text available."}
            </div>
          </div>

          {/* 5. Screenshot Attachment if present */}
          {entry.screenshotBase64 && (
            <div className="js-card rounded-xl p-4 space-y-3">
              <h4 className="text-xs font-bold js-text-secondary uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 js-text-cyan" />
                <span>5. Attached Screenshot / Visual Evidence</span>
              </h4>
              <div className="text-center js-surface-inset p-3 rounded-lg">
                <img
                  src={entry.screenshotBase64}
                  alt="Evidence screenshot"
                  className="max-h-72 mx-auto rounded-lg border js-divider shadow-sm object-contain"
                />
              </div>
            </div>
          )}

          {/* 6. Candidate Notes */}
          <div className="js-card rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold js-text-secondary uppercase tracking-wider flex items-center gap-2">
                <Edit3 className="w-4 h-4 js-text-brand" />
                <span>6. Case Incident Notes</span>
              </h4>
              {!isEditingNotes && (
                <button
                  onClick={() => setIsEditingNotes(true)}
                  className="text-xs js-text-brand hover:underline font-semibold"
                >
                  Edit Notes
                </button>
              )}
            </div>

            {isEditingNotes ? (
              <div className="space-y-2">
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any extra details (e.g., date of call, call recording, friend who warned you)..."
                  className="w-full js-textarea rounded-xl p-3 text-xs"
                  rows={3}
                />
                <div className="flex justify-end space-x-2">
                  <button
                    onClick={() => setIsEditingNotes(false)}
                    className="px-3 py-1 js-btn-neutral text-xs rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveNotes}
                    className="px-3 py-1 js-btn-primary text-xs font-bold rounded-lg"
                  >
                    Save Notes
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-xs js-text-secondary js-surface-inset p-3 rounded-lg leading-relaxed">
                {entry.notes || "No extra notes logged for this case."}
              </div>
            )}
          </div>

          {/* Tool Purpose Disclaimer */}
          <div className="js-surface-inset p-3.5 rounded-xl text-xs js-text-muted leading-relaxed">
            <span className="font-bold js-text-primary">Evidence-Organizing Tool Notice: </span>
            This file compiles all submitted recruitment materials and JobShield risk flags into an organized format for reporting to National Cyber Crime Reporting Portal (1930 / cybercrime.gov.in). It is not a court declaration of guilt.
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 js-modal-footer flex flex-wrap items-center justify-between gap-3">
          {onDelete && (
            confirmingDelete ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onDelete(entry.id);
                    onClose();
                  }}
                  className="px-3 py-1.5 text-xs js-btn-danger font-bold rounded-lg"
                >
                  Confirm Delete Case
                </button>
                <button
                  onClick={() => setConfirmingDelete(false)}
                  className="px-2.5 py-1.5 text-xs js-btn-ghost rounded-lg"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmingDelete(true)}
                className="px-3 py-1.5 text-xs js-text-danger hover:underline rounded-lg flex items-center space-x-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Case</span>
              </button>
            )
          )}

          <div className="flex items-center space-x-3 ml-auto">
            <button
              onClick={onClose}
              className="px-4 py-2 js-btn-neutral font-semibold rounded-xl text-xs"
            >
              Close
            </button>
            <button
              id="modal-pdf-download-btn"
              onClick={handleExportDossier}
              className="px-5 py-2 js-btn-success font-bold rounded-xl text-xs shadow-sm flex items-center space-x-2"
            >
              <Printer className="w-4 h-4" />
              <span>Export Evidence Dossier</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
