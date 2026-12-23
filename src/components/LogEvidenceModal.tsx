import React, { useState } from "react";
import { EvidenceLockerEntry } from "../types";
import {
  X,
  Upload,
  PlusCircle,
  Phone,
  Mail,
  Globe,
  CheckCircle2,
  Image as ImageIcon,
  AlertTriangle,
} from "lucide-react";

interface Props {
  onClose: () => void;
  onSave: (entry: EvidenceLockerEntry) => void;
}

export const LogEvidenceModal: React.FC<Props> = ({ onClose, onSave }) => {
  const [claimedCompany, setClaimedCompany] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [recruiterPhone, setRecruiterPhone] = useState("");
  const [recruiterEmail, setRecruiterEmail] = useState("");
  const [recruiterWebsite, setRecruiterWebsite] = useState("");
  const [channel, setChannel] = useState<EvidenceLockerEntry["channel"]>("WhatsApp");
  const [jobDescription] = useState("");
  const [offerLetterText, setOfferLetterText] = useState("");
  const [feeDemanded, setFeeDemanded] = useState(true);
  const [demandedAmount, setDemandedAmount] = useState("");
  const [demandedReason, setDemandedReason] = useState("Gate Pass & Laptop Courier Insurance");
  const [upiOrAccount, setUpiOrAccount] = useState("");
  const [notes, setNotes] = useState("");
  const [screenshotBase64, setScreenshotBase64] = useState<string | undefined>(undefined);
  const [screenshotName, setScreenshotName] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setScreenshotName(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        setScreenshotBase64(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimedCompany.trim() || !roleTitle.trim()) {
      setFormError("Please specify both the claimed company name and offered job title.");
      return;
    }
    setFormError(null);

    const caseNumber = `JS-EV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const flaggedReasons: string[] = [];
    if (feeDemanded && demandedAmount) {
      flaggedReasons.push(`Upfront fee requested: ${demandedAmount} for ${demandedReason}`);
    }
    if (recruiterEmail.includes("@gmail.com") || recruiterEmail.includes("@yahoo.com") || recruiterEmail.includes("@outlook.com")) {
      flaggedReasons.push(`Recruiter used free public webmail (${recruiterEmail}) instead of corporate enterprise domain.`);
    }
    if (channel === "Telegram" || channel === "WhatsApp") {
      flaggedReasons.push(`Informal third-party messaging channel (${channel}) used for offer issuance.`);
    }
    if (recruiterWebsite && !recruiterWebsite.includes(claimedCompany.toLowerCase().replace(/\s+/g, ""))) {
      flaggedReasons.push(`Suspicious/lookalike web portal (${recruiterWebsite}) not matching parent brand.`);
    }
    if (flaggedReasons.length === 0) {
      flaggedReasons.push("Manually logged suspicious recruitment interaction.");
    }

    const newEntry: EvidenceLockerEntry = {
      id: `ev-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      caseNumber,
      timestamp: new Date().toISOString(),
      claimedCompany: claimedCompany.trim(),
      roleTitle: roleTitle.trim(),
      recruiterPhone: recruiterPhone.trim() || undefined,
      recruiterEmail: recruiterEmail.trim() || undefined,
      recruiterWebsite: recruiterWebsite.trim() || undefined,
      channel,
      jobDescription: jobDescription.trim() || `${roleTitle} offer at ${claimedCompany}`,
      offerLetterText: offerLetterText.trim() || "Offer details logged by applicant.",
      paymentRequest: {
        demanded: feeDemanded,
        amount: feeDemanded ? demandedAmount.trim() || "Advance Deposit" : undefined,
        reason: feeDemanded ? demandedReason.trim() : undefined,
        upiOrAccount: feeDemanded ? upiOrAccount.trim() : undefined,
      },
      screenshotBase64,
      screenshotFileName: screenshotName,
      trustScore: feeDemanded ? 15 : 35,
      trustStatus: "HIGH_RISK_SCAM",
      flaggedReasons,
      notes: notes.trim() || undefined,
      evidenceSource: "manual_entry",
    };

    onSave(newEntry);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 js-modal-backdrop overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl js-modal-panel rounded-2xl overflow-hidden flex flex-col max-h-[92vh] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 js-modal-header flex items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl js-badge-cyan shrink-0">
              <PlusCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold js-text-primary">
                Log New Evidence to Locker
              </h3>
              <p className="text-xs js-text-muted">
                Organize screenshots, phone numbers, emails, and payment demands for official reporting
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 js-btn-ghost rounded-lg"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl js-alert-danger js-text-danger flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Row 1: Company & Job Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold js-text-secondary mb-1">
                Claimed Company Name *
              </label>
              <input
                type="text"
                required
                value={claimedCompany}
                onChange={(e) => setClaimedCompany(e.target.value)}
                placeholder="e.g. Infosys, TCS, Amazon, Microsoft"
                className="w-full js-input rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold js-text-secondary mb-1">
                Offered Job Title / Role *
              </label>
              <input
                type="text"
                required
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. Software Engineer Trainee, Data Entry Associate"
                className="w-full js-input rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Row 2: Recruiter Phone, Email & Channel */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="font-semibold js-text-secondary mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 js-text-cyan" />
                <span>Recruiter Phone / WhatsApp</span>
              </label>
              <input
                type="text"
                value={recruiterPhone}
                onChange={(e) => setRecruiterPhone(e.target.value)}
                placeholder="e.g. +91 98450 12891"
                className="w-full js-input rounded-xl px-3 py-2"
              />
            </div>

            <div>
              <label className="font-semibold js-text-secondary mb-1 flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 js-text-cyan" />
                <span>Recruiter Email</span>
              </label>
              <input
                type="email"
                value={recruiterEmail}
                onChange={(e) => setRecruiterEmail(e.target.value)}
                placeholder="e.g. recruiter.desk@gmail.com"
                className="w-full js-input rounded-xl px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-semibold js-text-secondary mb-1">
                Communication Channel
              </label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as EvidenceLockerEntry["channel"])}
                className="w-full js-select rounded-xl px-3 py-2"
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Telegram">Telegram</option>
                <option value="Email">Email</option>
                <option value="SMS">SMS / Text</option>
                <option value="LinkedIn">LinkedIn</option>
                <option value="Instagram">Instagram</option>
                <option value="Job Portal">Job Portal (Naukri/Indeed)</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* Row 3: Website URL */}
          <div>
            <label className="font-semibold js-text-secondary mb-1 flex items-center gap-1">
              <Globe className="w-3.5 h-3.5 js-text-cyan" />
              <span>Suspicious Website / Portal URL (if any)</span>
            </label>
            <input
              type="text"
              value={recruiterWebsite}
              onChange={(e) => setRecruiterWebsite(e.target.value)}
              placeholder="e.g. https://infosys-careers-candidate.in"
              className="w-full js-input rounded-xl px-3 py-2"
            />
          </div>

          {/* Payment Demand Section */}
          <div className="js-surface-inset p-4 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <label className="font-bold js-text-primary flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={feeDemanded}
                  onChange={(e) => setFeeDemanded(e.target.checked)}
                  className="w-4 h-4 rounded accent-[var(--danger-color)]"
                />
                <span className="js-text-danger font-semibold">
                  Did the recruiter demand money / advance fee?
                </span>
              </label>
            </div>

            {feeDemanded && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div>
                  <label className="block js-text-muted mb-1">Amount Demanded</label>
                  <input
                    type="text"
                    value={demandedAmount}
                    onChange={(e) => setDemandedAmount(e.target.value)}
                    placeholder="e.g. ₹2,500 or $50"
                    className="w-full js-input rounded-lg px-3 py-1.5 font-mono"
                  />
                </div>

                <div>
                  <label className="block js-text-muted mb-1">Fee Purpose / Pretext</label>
                  <input
                    type="text"
                    value={demandedReason}
                    onChange={(e) => setDemandedReason(e.target.value)}
                    placeholder="e.g. Laptop Insurance, Gate Pass"
                    className="w-full js-input rounded-lg px-3 py-1.5"
                  />
                </div>

                <div>
                  <label className="block js-text-muted mb-1">UPI ID or Bank Account Handle</label>
                  <input
                    type="text"
                    value={upiOrAccount}
                    onChange={(e) => setUpiOrAccount(e.target.value)}
                    placeholder="e.g. hr.desk@oksbi"
                    className="w-full js-input rounded-lg px-3 py-1.5 font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Offer Letter / Communication Text */}
          <div>
            <label className="block font-semibold js-text-secondary mb-1">
              Offer Letter / Message Content
            </label>
            <textarea
              rows={3}
              value={offerLetterText}
              onChange={(e) => setOfferLetterText(e.target.value)}
              placeholder="Paste the suspicious WhatsApp chat text, email message, or offer letter contents..."
              className="w-full js-textarea rounded-xl p-3 font-mono"
            />
          </div>

          {/* Screenshot Upload */}
          <div>
            <label className="font-semibold js-text-secondary mb-1 flex items-center gap-1">
              <ImageIcon className="w-3.5 h-3.5 js-text-cyan" />
              <span>Attach Screenshot (WhatsApp chat, email header, or offer letter photo)</span>
            </label>
            <div className="flex items-center space-x-3 js-surface-inset p-3 rounded-xl">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                id="evidence-file-input"
                className="hidden"
              />
              <label
                htmlFor="evidence-file-input"
                className="px-3.5 py-1.5 js-btn-neutral rounded-lg cursor-pointer flex items-center space-x-1.5 font-medium shrink-0"
              >
                <Upload className="w-3.5 h-3.5 js-text-cyan" />
                <span>Choose Image File</span>
              </label>
              <span className="js-text-muted truncate">
                {screenshotName || "No screenshot chosen yet"}
              </span>
            </div>
          </div>

          {/* Incident Notes */}
          <div>
            <label className="block font-semibold js-text-secondary mb-1">
              Personal Notes / Incident Details
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Reached out on Sunday morning, threatened deadline by evening"
              className="w-full js-input rounded-xl px-3 py-2"
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t js-divider">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 js-btn-neutral font-medium rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 js-btn-primary font-bold rounded-xl shadow-sm flex items-center space-x-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save Evidence to Locker</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
