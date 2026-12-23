import React, { useState, useEffect } from "react";
import { EvidenceLockerEntry } from "../types";
import { useAuth } from "../context/AuthContext";
import {
  listUserEvidenceCases,
  saveEvidenceCaseToFirestore,
  deleteEvidenceCaseFromFirestore,
} from "../services/firestoreService";
import { openEvidencePDFDossier } from "../utils/evidenceLocker";
import { EvidenceDetailModal } from "./EvidenceDetailModal";
import { LogEvidenceModal } from "./LogEvidenceModal";
import {
  FolderArchive,
  Search,
  PlusCircle,
  Printer,
  ShieldAlert,
  IndianRupee,
  Calendar,
  Copy,
  Check,
  Filter,
  Eye,
  Info,
  PhoneCall,
  Lock,
  Loader2,
  Phone,
  Mail,
} from "lucide-react";

interface EvidenceLockerProps {
  onOpenRecoveryGuide?: (prefill?: { upiOrAccount?: string; claimedCompany?: string; amountPaid?: string }) => void;
  onOpenAuthModal?: () => void;
}

export const EvidenceLockerView: React.FC<EvidenceLockerProps> = ({
  onOpenRecoveryGuide,
  onOpenAuthModal,
}) => {
  const { user, getIdToken } = useAuth();
  const [entries, setEntries] = useState<EvidenceLockerEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [redactionBanner, setRedactionBanner] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedChannel, setSelectedChannel] = useState<string>("all");
  const [selectedRisk, setSelectedRisk] = useState<string>("all");
  const [selectedEntryForDetail, setSelectedEntryForDetail] = useState<EvidenceLockerEntry | null>(null);
  const [showLogModal, setShowLogModal] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Load private evidence cases from Firestore scoped by userId
  useEffect(() => {
    if (!user) {
      setEntries([]);
      return;
    }
    let cancelled = false;
    async function loadCases() {
      setLoading(true);
      try {
        const loaded = await listUserEvidenceCases(user!.uid);
        if (!cancelled) setEntries(loaded);
      } catch (err) {
        console.error("Failed loading evidence cases:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadCases();
    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  const handleSaveNewEntry = async (newEntry: EvidenceLockerEntry) => {
    if (!user) {
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    try {
      const saved = await saveEvidenceCaseToFirestore(user.uid, newEntry);
      setEntries((prev) => [saved.entry, ...prev]);
      if (saved.redactedCount > 0) {
        setRedactionBanner(
          `Privacy Protection: Automatically masked ${saved.redactedCount} sensitive item(s) (${saved.redactedTypes.join(", ")}) before saving to Firestore.`
        );
      }
    } catch (err) {
      console.error("Error saving evidence case:", err);
    }
  };

  const handleUpdateEntry = async (updatedEntry: EvidenceLockerEntry) => {
    if (!user) return;
    try {
      const saved = await saveEvidenceCaseToFirestore(user.uid, updatedEntry);
      setEntries((prev) => prev.map((e) => (e.id === saved.entry.id ? saved.entry : e)));
      setSelectedEntryForDetail(saved.entry);
    } catch (err) {
      console.error("Error updating evidence case:", err);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    if (!user) return;
    try {
      await deleteEvidenceCaseFromFirestore(id);
      setEntries((prev) => prev.filter((e) => e.id !== id));
    } catch (err) {
      console.error("Error deleting evidence case:", err);
    }
  };

  const handleExportPdf = async (entry: EvidenceLockerEntry) => {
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

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filter entries
  const filteredEntries = entries.filter((entry) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      entry.claimedCompany.toLowerCase().includes(query) ||
      entry.roleTitle.toLowerCase().includes(query) ||
      entry.caseNumber.toLowerCase().includes(query) ||
      (entry.recruiterPhone && entry.recruiterPhone.toLowerCase().includes(query)) ||
      (entry.recruiterEmail && entry.recruiterEmail.toLowerCase().includes(query)) ||
      (entry.paymentRequest?.upiOrAccount && entry.paymentRequest.upiOrAccount.toLowerCase().includes(query));

    const matchesChannel = selectedChannel === "all" || entry.channel === selectedChannel;
    const matchesRisk =
      selectedRisk === "all" ||
      (selectedRisk === "high" && entry.trustScore <= 35) ||
      (selectedRisk === "warning" && entry.trustScore > 35 && entry.trustScore <= 70);

    return matchesSearch && matchesChannel && matchesRisk;
  });

  // Calculate statistics
  const totalCases = entries.length;
  const highRiskCases = entries.filter((e) => e.trustScore <= 35).length;
  const feeDemandingCases = entries.filter((e) => e.paymentRequest?.demanded).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header Banner & Value Proposition */}
      <div className="js-card rounded-2xl p-6 sm:p-8 overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="js-badge-cyan inline-flex items-center space-x-2 px-3 py-1 rounded-lg text-xs font-semibold">
              <FolderArchive className="w-3.5 h-3.5" />
              <span>Evidence Locker & Cybercrime Dossier Hub</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold js-text-primary tracking-tight">
              Suspicious Offer Evidence Locker
            </h1>
            <p className="text-sm js-text-secondary leading-relaxed">
              When you encounter a suspicious offer, JobShield automatically organizes screenshots, recruiter phone numbers, email domains, lookalike websites, offer letters, and payment requests. If you ever need to report it to Cyber Crime (1930 / cybercrime.gov.in), your evidence is already structured.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {onOpenRecoveryGuide && (
              <button
                id="locker-recovery-guide-btn"
                type="button"
                onClick={() => onOpenRecoveryGuide()}
                className="js-btn-danger px-4 py-2.5 rounded-xl text-xs font-bold flex items-center space-x-2 shadow-sm whitespace-nowrap"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Already Paid? 1930 Recovery Guide</span>
              </button>
            )}
            <button
              id="log-new-evidence-btn"
              onClick={() => setShowLogModal(true)}
              className="js-btn-primary px-4 py-2.5 rounded-xl text-xs font-bold flex items-center space-x-2 shadow-sm whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Log Suspicious Offer</span>
            </button>
          </div>
        </div>

        {/* Disclaimer sub-bar */}
        <div className="mt-4 pt-3 border-t js-divider flex items-center space-x-2 text-[11px] js-text-muted">
          <Info className="w-3.5 h-3.5 js-text-warning shrink-0" />
          <span>
            <strong className="js-text-primary">Legal Note:</strong> JobShield is an evidence-organizing tool that compiles digital communication artifacts and heuristic risk flags. The generated report organizes evidence for reporting to cybercrime authorities and enterprise anti-fraud units; it does not claim to prove criminal conviction on its own.
          </span>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="js-card p-4 rounded-xl flex items-center space-x-3.5">
          <div className="js-badge-cyan p-3 rounded-xl">
            <FolderArchive className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-mono js-text-muted uppercase tracking-wider">
              Organized Case Files
            </div>
            <div className="text-xl font-extrabold js-text-primary font-mono tabular-nums mt-0.5">
              {totalCases} Cases Stored
            </div>
          </div>
        </div>

        <div className="js-card p-4 rounded-xl flex items-center space-x-3.5">
          <div className="js-badge-danger p-3 rounded-xl">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-mono js-text-muted uppercase tracking-wider">
              High Risk Scams Flagged
            </div>
            <div className="text-xl font-extrabold js-text-danger font-mono tabular-nums mt-0.5">
              {highRiskCases} Critical Threats
            </div>
          </div>
        </div>

        <div className="js-card p-4 rounded-xl flex items-center space-x-3.5">
          <div className="js-badge-warning p-3 rounded-xl">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-mono js-text-muted uppercase tracking-wider">
              Payment Extortions Tracked
            </div>
            <div className="text-xl font-extrabold js-text-warning font-mono tabular-nums mt-0.5">
              {feeDemandingCases} Fee Demands Logged
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="js-card p-4 rounded-xl flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 js-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search company, recruiter phone, email, UPI ID or case ID..."
            className="js-input w-full rounded-xl pl-9 pr-4 py-2 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="js-surface-inset flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs">
            <Filter className="w-3.5 h-3.5 js-text-muted" />
            <span className="js-text-muted">Channel:</span>
            <select
              value={selectedChannel}
              onChange={(e) => setSelectedChannel(e.target.value)}
              className="bg-transparent js-text-primary font-medium focus:outline-none text-xs"
            >
              <option value="all">All Channels</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Telegram">Telegram</option>
              <option value="Email">Email</option>
              <option value="SMS">SMS</option>
              <option value="LinkedIn">LinkedIn</option>
            </select>
          </div>

          <div className="js-surface-inset flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs">
            <span className="js-text-muted">Threat Level:</span>
            <select
              value={selectedRisk}
              onChange={(e) => setSelectedRisk(e.target.value)}
              className="bg-transparent js-text-primary font-medium focus:outline-none text-xs"
            >
              <option value="all">All Levels</option>
              <option value="high">High Risk (0-35)</option>
              <option value="warning">Warning (36-70)</option>
            </select>
          </div>
        </div>
      </div>

      {redactionBanner && (
        <div className="js-alert-success p-3.5 rounded-xl text-xs flex items-center justify-between gap-2">
          <span className="font-semibold js-text-success">{redactionBanner}</span>
          <button type="button" onClick={() => setRedactionBanner(null)} className="js-text-muted hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Auth Gate or Evidence Cards Grid */}
      {!user ? (
        <div className="js-card text-center py-12 rounded-2xl p-8 space-y-4">
          <Lock className="w-12 h-12 js-text-brand mx-auto" />
          <h3 className="text-lg font-bold js-text-primary">Sign In to Access Your Private Evidence Locker</h3>
          <p className="text-xs js-text-secondary max-w-md mx-auto leading-relaxed">
            Evidence cases are stored privately per user in Firebase Firestore with automatic Aadhaar, PAN, and bank number redaction. No other candidate can ever view your uploaded evidence.
          </p>
          {onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="js-btn-primary px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center space-x-2"
            >
              <Lock className="w-4 h-4" />
              <span>Sign In with Google</span>
            </button>
          )}
        </div>
      ) : loading ? (
        <div className="js-card text-center py-12 rounded-2xl p-8 space-y-3">
          <Loader2 className="w-8 h-8 js-text-brand animate-spin mx-auto" />
          <div className="text-xs js-text-muted">Loading your encrypted Evidence Cases from Firestore...</div>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="js-card text-center py-12 rounded-2xl p-8 space-y-4">
          <FolderArchive className="w-12 h-12 js-text-muted mx-auto" />
          <h3 className="text-base font-bold js-text-primary">No Evidence Cases Found</h3>
          <p className="text-xs js-text-muted max-w-md mx-auto">
            {searchQuery
              ? `No cases match "${searchQuery}". Try clearing search filters.`
              : "Whenever you verify a suspicious offer or screenshot on JobShield, click 'Save Evidence' or log it manually here."}
          </p>
          <button
            onClick={() => setShowLogModal(true)}
            className="js-btn-primary px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Log Your First Evidence Case</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredEntries.map((entry) => (
            <div
              key={entry.id}
              className="js-card rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-all"
            >
              {/* Card Top Row: Case Ref, Date, Risk Score */}
              <div className="flex items-start justify-between gap-2 pb-3 border-b js-divider">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="js-badge-cyan font-mono text-xs font-bold px-2 py-0.5 rounded-md">
                      {entry.caseNumber}
                    </span>
                    <span className="text-[11px] js-text-muted flex items-center gap-1 font-mono">
                      <Calendar className="w-3 h-3" />
                      {new Date(entry.timestamp).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>

                  <h3 className="text-base font-bold js-text-primary mt-1.5 flex items-center gap-1.5">
                    <span>{entry.claimedCompany}</span>
                  </h3>
                  <div className="text-xs js-text-secondary font-medium">
                    {entry.roleTitle}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold tabular-nums ${
                      entry.trustScore <= 35 ? "js-badge-danger" : "js-badge-warning"
                    }`}
                  >
                    Risk Score: {entry.trustScore}/100
                  </span>
                  <div className="text-[10px] js-text-muted mt-1 uppercase font-mono">
                    {entry.channel} Inbound
                  </div>
                </div>
              </div>

              {/* Accused Recruiter & Payment Identifiers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {/* Phone */}
                <div className="js-surface-inset p-2.5 rounded-lg flex items-center justify-between">
                  <div className="flex items-center space-x-1.5 truncate">
                    <Phone className="w-3.5 h-3.5 js-text-brand shrink-0" />
                    <span className="js-text-muted">Phone:</span>
                    <span className="font-mono js-text-primary font-semibold truncate">
                      {entry.recruiterPhone || "Not recorded"}
                    </span>
                  </div>
                  {entry.recruiterPhone && (
                    <button
                      onClick={() => handleCopyText(entry.recruiterPhone!, `phone-${entry.id}`)}
                      className="js-text-muted hover:js-text-brand p-0.5"
                      title="Copy phone"
                    >
                      {copiedId === `phone-${entry.id}` ? <Check className="w-3 h-3 js-text-success" /> : <Copy className="w-3 h-3" />}
                    </button>
                  )}
                </div>

                {/* Email */}
                <div className="js-surface-inset p-2.5 rounded-lg flex items-center justify-between">
                  <div className="flex items-center space-x-1.5 truncate">
                    <Mail className="w-3.5 h-3.5 js-text-brand shrink-0" />
                    <span className="js-text-muted">Email:</span>
                    <span className="font-mono js-text-primary font-semibold truncate">
                      {entry.recruiterEmail || "Not recorded"}
                    </span>
                  </div>
                  {entry.recruiterEmail && (
                    <button
                      onClick={() => handleCopyText(entry.recruiterEmail!, `email-${entry.id}`)}
                      className="js-text-muted hover:js-text-brand p-0.5"
                      title="Copy email"
                    >
                      {copiedId === `email-${entry.id}` ? <Check className="w-3 h-3 js-text-success" /> : <Copy className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>

              {/* Payment Demand Banner if Demanded */}
              {entry.paymentRequest?.demanded && (
                <div className="js-alert-danger p-2.5 rounded-xl text-xs flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <IndianRupee className="w-4 h-4 js-text-danger shrink-0" />
                    <div>
                      <span className="font-bold js-text-danger">
                        {entry.paymentRequest.amount || "Advance Fee"}
                      </span>
                      <span className="js-text-secondary ml-1.5">
                        ({entry.paymentRequest.reason || "Deposit"})
                      </span>
                    </div>
                  </div>
                  {entry.paymentRequest.upiOrAccount && (
                    <span className="js-badge-danger font-mono text-[11px] px-2 py-0.5 rounded-md truncate max-w-[140px]">
                      {entry.paymentRequest.upiOrAccount}
                    </span>
                  )}
                </div>
              )}

              {/* Flagged Reasons Summary */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold js-text-muted uppercase tracking-wider font-mono">
                  Why Flagged:
                </div>
                <div className="space-y-1">
                  {entry.flaggedReasons?.slice(0, 2).map((reason, idx) => (
                    <div
                      key={idx}
                      className="js-surface-inset text-xs js-text-secondary px-2.5 py-1 rounded-lg line-clamp-1"
                    >
                      ⚠️ {reason}
                    </div>
                  ))}
                  {entry.flaggedReasons && entry.flaggedReasons.length > 2 && (
                    <div className="text-[10px] js-text-muted pl-1 font-mono">
                      +{entry.flaggedReasons.length - 2} more forensic indicators
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-3 border-t js-divider gap-2">
                <button
                  onClick={() => setSelectedEntryForDetail(entry)}
                  className="js-btn-neutral px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5"
                >
                  <Eye className="w-3.5 h-3.5 js-text-brand" />
                  <span>View Evidence & Details</span>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {onOpenRecoveryGuide && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenRecoveryGuide({
                          upiOrAccount: entry.paymentRequest?.upiOrAccount || "",
                          claimedCompany: entry.claimedCompany,
                          amountPaid: entry.paymentRequest?.amount || "",
                        })
                      }
                      className="js-btn-danger px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 whitespace-nowrap"
                      title="Open 1930 Post-Scam Recovery Guide prefilled with this case"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>1930 Recovery</span>
                    </button>
                  )}

                  <button
                    onClick={() => handleExportPdf(entry)}
                    className="js-btn-success px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow-sm whitespace-nowrap"
                    title="Generate sanitized printable PDF report from server"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>PDF Dossier</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Evidence Detail Modal */}
      {selectedEntryForDetail && (
        <EvidenceDetailModal
          entry={selectedEntryForDetail}
          onClose={() => setSelectedEntryForDetail(null)}
          onUpdate={handleUpdateEntry}
          onDelete={handleDeleteEntry}
        />
      )}

      {/* Log Manual Evidence Modal */}
      {showLogModal && (
        <LogEvidenceModal
          onClose={() => setShowLogModal(false)}
          onSave={handleSaveNewEntry}
        />
      )}
    </div>
  );
};
