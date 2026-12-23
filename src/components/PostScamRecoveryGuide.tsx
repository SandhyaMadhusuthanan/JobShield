import React, { useState } from "react";
import { openEvidencePDFDossier } from "../utils/evidenceLocker";
import { saveEvidenceCaseToFirestore } from "../services/firestoreService";
import { useAuth } from "../context/AuthContext";
import { EvidenceLockerEntry } from "../types";
import {
  PhoneCall,
  Globe,
  Landmark,
  FolderArchive,
  X,
  Copy,
  Check,
  Clock,
  ShieldAlert,
  Printer,
  ArrowRight,
  ExternalLink,
} from "lucide-react";

interface PrefillData {
  upiOrAccount?: string;
  claimedCompany?: string;
  amountPaid?: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  prefill?: PrefillData;
  onNavigateToLocker?: () => void;
  onOpenAuthModal?: () => void;
}

export const PostScamRecoveryGuide: React.FC<Props> = ({
  isOpen,
  onClose,
  prefill,
  onNavigateToLocker,
  onOpenAuthModal,
}) => {
  const { user, getIdToken } = useAuth();
  const [timeWindow, setTimeWindow] = useState<"under_2h" | "2_to_24h" | "over_24h">("under_2h");
  const [claimedCompany, setClaimedCompany] = useState(prefill?.claimedCompany || "Claimed Recruiter / Brand");
  const [amountPaid, setAmountPaid] = useState(prefill?.amountPaid || "₹2,500");
  const [upiOrAccount, setUpiOrAccount] = useState(prefill?.upiOrAccount || "tcs.recruit@okaxis");
  const [utrNumber, setUtrNumber] = useState("");
  const [victimBankApp, setVictimBankApp] = useState("Google Pay / SBI");
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedEntry, setSavedEntry] = useState<EvidenceLockerEntry | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleStep = (stepNum: number) => {
    setCompletedSteps((prev) =>
      prev.includes(stepNum) ? prev.filter((s) => s !== stepNum) : [...prev, stepNum]
    );
  };

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const callScript = `Hello, I am reporting an urgent financial job-scam fraud transfer of ${amountPaid || "[Amount]"} sent via ${victimBankApp} to UPI/Account "${upiOrAccount || "[Scammer UPI/Account]"}" (UTR/Ref: ${utrNumber || "[Enter 12-digit UTR]"}). The fraudster impersonated "${claimedCompany}" for a fake recruitment deposit. Please register an immediate cyber fraud lien/hold under Section 1930 NCRP golden-hour freeze protocol.`;

  const portalSummary = `Incident Category: Financial Cyber Fraud -> Online Job Fraud / Advance Fee Extortion
Claimed Employer / Impersonator: ${claimedCompany}
Fraudulent Payment Handle / Account: ${upiOrAccount}
Amount Lost: ${amountPaid}
Transaction Reference (UTR): ${utrNumber || "Pending from bank SMS/statement"}
Payment App / Bank Used: ${victimBankApp}
Summary: Received unsolicited job offer demanding refundable security/registration fee prior to onboarding. Requesting urgent beneficiary account lien and reversal under RBI/NPCI cyber fraud guidelines.`;

  const bankFreezeEmail = `Subject: URGENT CYBER FRAUD TRANSACTION HOLD — UTR ${utrNumber || "[UTR NUMBER]"} — ${amountPaid}

Dear Nodal Officer / Fraud Risk Team (${victimBankApp}),

I was deceived into transferring ${amountPaid} to beneficiary "${upiOrAccount}" under the pretext of an employment onboarding fee impersonating ${claimedCompany}.

Transaction Reference (UTR): ${utrNumber || "[INSERT 12-DIGIT UTR]"}
Beneficiary UPI / Account: ${upiOrAccount}
Time Elapsed: ${timeWindow === "under_2h" ? "Under 2 Hours (Golden Hour)" : timeWindow === "2_to_24h" ? "2 to 24 Hours" : "Over 24 Hours"}

I am registering the complaint on National Cybercrime Helpline 1930 / cybercrime.gov.in. Kindly mark an immediate lien/hold on the beneficiary funds per RBI Zero/Limited Liability and NPCI UPI dispute norms.

Regards,
[Your Full Name & Registered Mobile]`;

  const handlePreserveToEvidenceLocker = async () => {
    if (!user?.uid) {
      setSaveMessage("Sign in first so your encrypted Evidence Locker case can be stored privately to your account.");
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }

    setIsSaving(true);
    setSaveMessage(null);
    const caseNumber = `JS-REC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newEntry: EvidenceLockerEntry = {
      id: `ev-recovery-${Date.now()}`,
      caseNumber,
      timestamp: new Date().toISOString(),
      claimedCompany: claimedCompany || "Reported Job Scam Entity",
      roleTitle: "Post-Payment Fraud Recovery Case",
      channel: "WhatsApp",
      offerLetterText: portalSummary,
      paymentRequest: {
        demanded: true,
        amount: amountPaid,
        reason: `Paid via ${victimBankApp} | UTR: ${utrNumber || "To be attached"}`,
        upiOrAccount,
      },
      trustScore: 12,
      trustStatus: "HIGH_RISK_SCAM",
      flaggedReasons: [
        `Confirmed money transfer of ${amountPaid} to ${upiOrAccount}`,
        "Logged via JobShield 1930 Post-Scam Recovery Guide for bank lien & cybercrime submission",
      ],
      notes: `UTR Ref: ${utrNumber || "Pending"} | Recovery steps completed: ${completedSteps.length}/4.`,
      evidenceSource: "manual_entry",
    };

    try {
      const saved = await saveEvidenceCaseToFirestore(user.uid, newEntry);
      setSavedEntry(saved.entry);
      if (saved.redactedCount > 0) {
        setSaveMessage(`Saved securely (${saved.redactedCount} sensitive Aadhaar/PAN/bank numbers redacted).`);
      } else {
        setSaveMessage(`Saved to your Firestore Evidence Locker as ${caseNumber}.`);
      }
      if (!completedSteps.includes(4)) toggleStep(4);
    } catch (err) {
      console.error("Failed preserving recovery case:", err);
      setSaveMessage("Unable to save to cloud locker right now. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportDossier = async () => {
    if (!savedEntry) return;
    const token = await getIdToken();
    if (token && savedEntry.id) {
      try {
        const res = await fetch(`/api/evidence/${encodeURIComponent(savedEntry.id)}/pdf`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const html = await res.text();
          const blob = new Blob([html], { type: "text/html;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `JobShield_Dossier_${savedEntry.caseNumber}.html`;
          a.click();
          URL.revokeObjectURL(url);
          return;
        }
      } catch {
        // Fallback below
      }
    }
    openEvidencePDFDossier(savedEntry);
  };

  return (
    <div
      id="post-scam-recovery-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 js-modal-backdrop"
      onClick={onClose}
    >
      <div
        id="post-scam-recovery-modal"
        className="w-full max-w-4xl js-modal-panel rounded-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 js-alert-danger border-b js-divider flex items-center justify-between gap-4 rounded-none">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl js-badge-danger shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold js-text-primary tracking-tight">
                Post-Scam Emergency Recovery Guide (Already Paid?)
              </h2>
              <p className="text-xs js-text-danger font-medium">
                Act within the Golden Hour to freeze the scammer&rsquo;s receiving account before funds are withdrawn.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg js-btn-ghost shrink-0"
            aria-label="Close recovery guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {/* Quick Incident Triage Inputs */}
          <div className="p-4 rounded-xl js-surface-inset space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs font-bold js-text-primary flex items-center gap-1.5">
                <Clock className="w-4 h-4 js-text-warning" />
                <span>Transaction Details (Auto-fills your 1930 script &amp; bank dispute email)</span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setTimeWindow("under_2h")}
                  className={`px-2.5 py-1 rounded-lg font-bold ${
                    timeWindow === "under_2h" ? "js-btn-danger" : "js-btn-neutral"
                  }`}
                >
                  &lt; 2 hrs (Golden Hour)
                </button>
                <button
                  type="button"
                  onClick={() => setTimeWindow("2_to_24h")}
                  className={`px-2.5 py-1 rounded-lg font-bold ${
                    timeWindow === "2_to_24h" ? "js-btn-warning" : "js-btn-neutral"
                  }`}
                >
                  2–24 hrs
                </button>
                <button
                  type="button"
                  onClick={() => setTimeWindow("over_24h")}
                  className={`px-2.5 py-1 rounded-lg font-bold ${
                    timeWindow === "over_24h" ? "js-btn-primary" : "js-btn-neutral"
                  }`}
                >
                  &gt; 24 hrs
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <div>
                <label className="block js-text-muted font-medium mb-1">Amount Paid</label>
                <input
                  type="text"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg js-input font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block js-text-muted font-medium mb-1">Scammer UPI / A/C</label>
                <input
                  type="text"
                  value={upiOrAccount}
                  onChange={(e) => setUpiOrAccount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg js-input font-mono"
                />
              </div>
              <div>
                <label className="block js-text-muted font-medium mb-1">12-Digit UTR / Ref No.</label>
                <input
                  type="text"
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  placeholder="e.g. 432198765432"
                  className="w-full px-3 py-2 rounded-lg js-input font-mono"
                />
              </div>
              <div>
                <label className="block js-text-muted font-medium mb-1">Your Bank / UPI App</label>
                <input
                  type="text"
                  value={victimBankApp}
                  onChange={(e) => setVictimBankApp(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg js-input"
                />
              </div>
              <div>
                <label className="block js-text-muted font-medium mb-1">Claimed Company</label>
                <input
                  type="text"
                  value={claimedCompany}
                  onChange={(e) => setClaimedCompany(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg js-input"
                />
              </div>
            </div>
          </div>

          {/* 4 Actionable Recovery Steps */}
          <div className="space-y-4">
            {/* Step 1: Call 1930 */}
            <div className="p-4 sm:p-5 rounded-xl js-surface-inset space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg js-btn-danger font-mono font-bold text-xs flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold js-text-primary">
                      Call National Cybercrime Helpline 1930 Immediately
                    </h3>
                    <p className="text-xs js-text-muted">
                      1930 operators trigger a real-time Citizen Financial Cyber Fraud Reporting &amp; Management lock on the receiving account.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href="tel:1930"
                    className="px-3.5 py-2 rounded-lg js-btn-danger text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>Dial 1930 Now</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => toggleStep(1)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${
                      completedSteps.includes(1) ? "js-badge-success" : "js-btn-neutral"
                    }`}
                  >
                    {completedSteps.includes(1) ? "Done" : "Mark Called"}
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-lg js-card text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold js-text-danger">Read this script to the 1930 operator:</span>
                  <button
                    type="button"
                    onClick={() => copyText(callScript, "script")}
                    className="text-xs js-text-cyan hover:underline flex items-center gap-1"
                  >
                    {copiedKey === "script" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === "script" ? "Copied" : "Copy Script"}</span>
                  </button>
                </div>
                <p className="font-mono leading-relaxed js-text-secondary">{callScript}</p>
              </div>
            </div>

            {/* Step 2: Cybercrime.gov.in */}
            <div className="p-4 sm:p-5 rounded-xl js-surface-inset space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg js-btn-warning font-mono font-bold text-xs flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold js-text-primary">
                      File Official Complaint on cybercrime.gov.in
                    </h3>
                    <p className="text-xs js-text-muted">
                      Path: Report Other Cyber Crime → Cyber Financial Fraud → Online Job Fraud / UPI Transfer. Keep your Acknowledgement Number.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href="https://cybercrime.gov.in"
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 rounded-lg js-btn-warning text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Open Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => toggleStep(2)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${
                      completedSteps.includes(2) ? "js-badge-success" : "js-btn-neutral"
                    }`}
                  >
                    {completedSteps.includes(2) ? "Filed" : "Mark Filed"}
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-lg js-card text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold js-text-warning">Ready-to-paste complaint summary:</span>
                  <button
                    type="button"
                    onClick={() => copyText(portalSummary, "portal")}
                    className="text-xs js-text-cyan hover:underline flex items-center gap-1"
                  >
                    {copiedKey === "portal" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === "portal" ? "Copied" : "Copy Summary"}</span>
                  </button>
                </div>
                <pre className="font-mono whitespace-pre-wrap leading-relaxed js-text-secondary text-[11px]">
                  {portalSummary}
                </pre>
              </div>
            </div>

            {/* Step 3: Contact Bank / UPI App */}
            <div className="p-4 sm:p-5 rounded-xl js-surface-inset space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg js-btn-primary font-mono font-bold text-xs flex items-center justify-center shrink-0">
                    3
                  </span>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold js-text-primary">
                      Contact Your Bank &amp; Raise UPI Dispute Immediately
                    </h3>
                    <p className="text-xs js-text-muted">
                      Open {victimBankApp} → Transaction History → Raise Dispute (&ldquo;Fraud / Scam Payment&rdquo;) and email your bank&rsquo;s fraud desk with your UTR.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleStep(3)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-auto ${
                    completedSteps.includes(3) ? "js-badge-success" : "js-btn-neutral"
                  }`}
                >
                  {completedSteps.includes(3) ? "Reported to Bank" : "Mark Bank Contacted"}
                </button>
              </div>

              <div className="p-3 rounded-lg js-card text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold js-text-cyan flex items-center gap-1.5">
                    <Landmark className="w-3.5 h-3.5" />
                    <span>Bank Fraud Freeze Email Template:</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(bankFreezeEmail, "bank")}
                    className="text-xs js-text-cyan hover:underline flex items-center gap-1"
                  >
                    {copiedKey === "bank" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === "bank" ? "Copied" : "Copy Email"}</span>
                  </button>
                </div>
                <pre className="font-mono whitespace-pre-wrap leading-relaxed js-text-secondary text-[11px]">
                  {bankFreezeEmail}
                </pre>
              </div>
            </div>

            {/* Step 4: Preserve Evidence in Locker */}
            <div className="p-4 sm:p-5 rounded-xl js-surface-inset space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg js-btn-success font-mono font-bold text-xs flex items-center justify-center shrink-0">
                    4
                  </span>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold js-text-primary">
                      Preserve All Evidence &amp; Export Cybercrime PDF Dossier
                    </h3>
                    <p className="text-xs js-text-muted">
                      Do NOT delete WhatsApp chats or block the scammer before taking screenshots and archiving the case file into your Evidence Locker.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    id="recovery-save-locker-btn"
                    type="button"
                    onClick={handlePreserveToEvidenceLocker}
                    disabled={isSaving}
                    className="px-3.5 py-2 rounded-lg js-btn-success text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <FolderArchive className="w-3.5 h-3.5" />
                    <span>
                      {isSaving
                        ? "Saving..."
                        : savedEntry
                        ? `Saved (${savedEntry.caseNumber})`
                        : user
                        ? "Save Case to Evidence Locker"
                        : "Sign In & Save Case"}
                    </span>
                  </button>

                  {savedEntry && (
                    <button
                      type="button"
                      onClick={handleExportDossier}
                      className="px-3.5 py-2 rounded-lg js-btn-primary text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Export Dossier</span>
                    </button>
                  )}

                  {onNavigateToLocker && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigateToLocker();
                      }}
                      className="px-3 py-2 rounded-lg js-btn-neutral text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>Open Locker</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              {saveMessage && (
                <div className="p-2.5 rounded-lg js-alert-success text-xs js-text-success font-medium">
                  {saveMessage}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 js-modal-footer flex flex-col sm:flex-row items-center justify-between gap-2 text-xs js-text-muted">
          <span>Completed {completedSteps.length} of 4 emergency recovery actions</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl js-btn-neutral font-semibold"
          >
            Close Recovery Guide
          </button>
        </div>
      </div>
    </div>
  );
};
