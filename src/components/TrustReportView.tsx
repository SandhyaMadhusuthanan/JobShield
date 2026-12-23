import React, { useRef, useState, useEffect } from "react";
import { RecruitmentTrustReport } from "../types";
import { RecruitmentFingerprintGraph } from "./RecruitmentFingerprintGraph";
import { EvidenceMatrixSection } from "./EvidenceMatrixSection";
import { VerificationPathSection } from "./VerificationPathSection";
import { DossierComplaintModal } from "./DossierComplaintModal";
import { RecruitmentTrustScoreCard } from "./RecruitmentTrustScoreCard";
import { ProofOfVerificationCard } from "./ProofOfVerificationCard";
import { SuggestedVerifiedCompaniesSection } from "./SuggestedVerifiedCompaniesSection";
import { PressureUrgencyDetector } from "./PressureUrgencyDetector";
import { DisputeAppealModal } from "./DisputeAppealModal";
import { useLanguage, SUPPORTED_LANGUAGES } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { saveEvidenceCaseToFirestore } from "../services/firestoreService";
import {
  createEvidenceFromReport,
  openEvidencePDFDossier,
} from "../utils/evidenceLocker";
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Building,
  UserX,
  UserCheck,
  Printer,
  Share2,
  AlertOctagon,
  Lock,
  IndianRupee,
  RefreshCw,
  FileText,
  Languages,
  FolderArchive,
  Check,
  PhoneCall,
} from "lucide-react";

interface Props {
  report: RecruitmentTrustReport;
  rawInputData?: {
    text?: string;
    imageBase64?: string;
    recruiterPhone?: string;
    recruiterEmail?: string;
    recruiterWebsite?: string;
    companyName?: string;
    roleTitle?: string;
    channelType?: string;
  };
  onReset: () => void;
  onNavigateToLocker?: () => void;
  onOpenResumeVault?: () => void;
  onOpenCompanyDetail?: (company: any) => void;
  onOpenRecoveryGuide?: (prefill?: { upiOrAccount?: string; claimedCompany?: string; amountPaid?: string }) => void;
  onOpenAuthModal?: () => void;
}

export const TrustReportView: React.FC<Props> = ({
  report,
  rawInputData,
  onReset,
  onOpenResumeVault,
  onOpenCompanyDetail,
  onOpenRecoveryGuide,
  onOpenAuthModal,
}) => {
  const reportContainerRef = useRef<HTMLDivElement>(null);
  const { user, getIdToken } = useAuth();
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const { currentLanguage, displayMode } = useLanguage();
  const [translatedData, setTranslatedData] = useState<any>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isSavedInLocker, setIsSavedInLocker] = useState(false);
  const [savedCaseId, setSavedCaseId] = useState<string | null>(null);
  const [savedCaseRef, setSavedCaseRef] = useState<string | null>(null);
  const [lockerAuthPrompt, setLockerAuthPrompt] = useState(false);

  const activeLang = SUPPORTED_LANGUAGES.find((l) => l.code === currentLanguage) || SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    let cancelled = false;
    async function autoArchive() {
      if (report.trustScore > 50) return;
      if (!user) {
        setLockerAuthPrompt(true);
        return;
      }
      setLockerAuthPrompt(false);
      try {
        const newEvidence = createEvidenceFromReport(report, rawInputData);
        const saved = await saveEvidenceCaseToFirestore(user.uid, newEvidence);
        if (!cancelled) {
          setIsSavedInLocker(true);
          setSavedCaseId(saved.entry.id);
          setSavedCaseRef(saved.entry.caseNumber);
        }
      } catch (e) {
        console.error("Failed to auto-archive evidence case to Firestore:", e);
      }
    }
    autoArchive();
    return () => {
      cancelled = true;
    };
  }, [report.id, user?.uid]);

  const handleManualSaveToLocker = async () => {
    if (!user) {
      if (onOpenAuthModal) onOpenAuthModal();
      setLockerAuthPrompt(true);
      return;
    }
    try {
      const newEvidence = createEvidenceFromReport(report, rawInputData);
      const saved = await saveEvidenceCaseToFirestore(user.uid, newEvidence);
      setIsSavedInLocker(true);
      setSavedCaseId(saved.entry.id);
      setSavedCaseRef(saved.entry.caseNumber);
      setLockerAuthPrompt(false);
    } catch (e) {
      console.error(e);
    }
  };

  const handleGeneratePDF = async () => {
    if (user && savedCaseId) {
      const token = await getIdToken();
      if (token) {
        try {
          const res = await fetch(`/api/evidence/${encodeURIComponent(savedCaseId)}/pdf`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const html = await res.text();
            const blob = new Blob([html], { type: "text/html;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `JobShield_Dossier_${savedCaseRef || savedCaseId}.html`;
            a.click();
            URL.revokeObjectURL(url);
            return;
          }
        } catch (err) {
          console.warn("Server dossier fallback:", err);
        }
      }
    }
    const evidenceEntry = createEvidenceFromReport(report, rawInputData);
    if (savedCaseRef) {
      evidenceEntry.caseNumber = savedCaseRef;
    }
    openEvidencePDFDossier(evidenceEntry);
  };

  useEffect(() => {
    if (currentLanguage === "en") {
      setTranslatedData(null);
      return;
    }

    const fetchTranslation = async () => {
      setIsTranslating(true);
      try {
        const res = await fetch("/api/translate/report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            report,
            targetLangName: activeLang.name,
            targetLangCode: currentLanguage,
          }),
        });
        const data = await res.json();
        if (data.success && data.translated) {
          setTranslatedData(data.translated);
        }
      } catch (err) {
        console.error("Translation failed:", err);
      } finally {
        setIsTranslating(false);
      }
    };

    fetchTranslation();
  }, [currentLanguage, report.id]);

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: `JobShield Trust Report: ${report.claimedCompany} - ${report.targetRole}`,
          text: `Verification status: ${report.trustStatus} (Trust Score: ${report.trustScore}/100). Check verified recruitment details on JobShield.`,
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(
        `JobShield Trust Report for ${report.claimedCompany} (${report.targetRole}): ${report.trustStatus} [Score: ${report.trustScore}/100]. ${report.summary}`
      );
    }
  };

  const getStatusVisuals = () => {
    switch (report.trustStatus) {
      case "VERIFIED_SAFE":
        return {
          bannerClass: "js-alert-success",
          textColor: "js-text-success",
          badgeClass: "js-badge-success",
          icon: <ShieldCheck className="w-10 h-10 js-text-success shrink-0" />,
        };
      case "VERIFY_BEFORE_PROCEEDING":
        return {
          bannerClass: "js-alert-warning",
          textColor: "js-text-warning",
          badgeClass: "js-badge-warning",
          icon: <AlertTriangle className="w-10 h-10 js-text-warning shrink-0" />,
        };
      case "HIGH_RISK_SCAM":
      default:
        return {
          bannerClass: "js-alert-danger",
          textColor: "js-text-danger",
          badgeClass: "js-badge-danger",
          icon: <ShieldAlert className="w-10 h-10 js-text-danger shrink-0" />,
        };
    }
  };

  const visuals = getStatusVisuals();

  return (
    <div ref={reportContainerRef} className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Action Bar */}
      <div className="js-card flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl">
        <div className="flex items-center space-x-2 text-xs font-mono js-text-muted">
          <span className="font-semibold js-text-primary">REPORT ID:</span>
          <span>{report.id}</span>
          <span>|</span>
          <span>{new Date(report.timestamp).toLocaleString()}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentLanguage !== "en" && (
            <div className="js-badge-primary px-2.5 py-1 rounded-lg text-xs flex items-center space-x-1.5 font-medium">
              <Languages className="w-3.5 h-3.5 js-text-cyan" />
              <span>
                {isTranslating ? "Translating..." : `${activeLang.flag} ${activeLang.nativeName} + English`}
              </span>
            </div>
          )}

          {isSavedInLocker ? (
            <div className="js-badge-purple px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5">
              <Check className="w-3.5 h-3.5 js-text-purple" />
              <span>Saved in Evidence Locker ({savedCaseRef || "Archived"})</span>
            </div>
          ) : (
            <button
              id="save-evidence-btn"
              onClick={handleManualSaveToLocker}
              className="js-btn-secondary px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5"
              title="Save all screenshot, recruiter phone, email, website, and fee details to Evidence Locker"
            >
              <FolderArchive className="w-3.5 h-3.5" />
              <span>Save Evidence</span>
            </button>
          )}

          <button
            id="generate-pdf-report-btn"
            onClick={handleGeneratePDF}
            className="js-btn-success px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow-sm"
            title="Generate full evidence report PDF with communication trail and flagged reasons"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Generate Report → PDF</span>
          </button>

          <button
            onClick={() => setShowComplaintModal(true)}
            className="js-badge-danger px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>1930 / Police FIR Draft</span>
          </button>

          {onOpenRecoveryGuide && (report.financialRiskDetected || report.trustScore <= 60) && (
            <button
              id="report-open-recovery-btn"
              type="button"
              onClick={() =>
                onOpenRecoveryGuide({
                  upiOrAccount: report.extractedPaymentIds?.[0] || "",
                  claimedCompany: report.claimedCompany,
                  amountPaid: report.demandedAmount || "",
                })
              }
              className="js-btn-danger px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow-sm whitespace-nowrap"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Already Paid? 1930 Recovery Guide</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowDisputeModal(true)}
            className="js-badge-warning px-3 py-1.5 rounded-lg text-xs font-medium flex items-center space-x-1.5 hover:opacity-90 transition-opacity whitespace-nowrap"
            title="Submit compliance dispute if an authentic company was flagged by mistake"
          >
            <span>Appeal / Dispute Flag</span>
          </button>

          <button
            onClick={handleShare}
            className="js-btn-neutral px-3 py-1.5 rounded-lg text-xs font-medium flex items-center space-x-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </button>

          <button
            onClick={onReset}
            className="js-btn-neutral px-3 py-1.5 rounded-lg text-xs font-medium flex items-center space-x-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>New Scan</span>
          </button>
        </div>
      </div>

      {/* Sign-In Notice for Cloud Evidence Sync + Redaction Notice */}
      {(lockerAuthPrompt || (report.redactionNotice && report.redactionNotice.redactedCount > 0)) && (
        <div className="js-alert-primary flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl text-xs">
          <div className="space-y-0.5 js-text-secondary">
            {report.redactionNotice && report.redactionNotice.redactedCount > 0 && (
              <div className="font-semibold js-text-success">
                Privacy Guard: Automatically redacted {report.redactionNotice.redactedCount} sensitive item(s) ({report.redactionNotice.redactedTypes.join(", ")}) before analysis &amp; persistence.
              </div>
            )}
            {lockerAuthPrompt && (
              <div>
                Sign in with your JobShield account to archive this Evidence Case securely in your encrypted Firestore locker.
              </div>
            )}
          </div>
          {lockerAuthPrompt && onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="js-btn-primary px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap shrink-0"
            >
              Sign In to Archive
            </button>
          )}
        </div>
      )}

      {/* Main Trust Banner */}
      <div
        id="trust-status-banner"
        className={`rounded-2xl p-6 sm:p-8 border-2 ${visuals.bannerClass} relative overflow-hidden`}
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center space-x-3">
              {visuals.icon}
              <div>
                <span className={`text-xs font-mono font-bold tracking-wider uppercase px-2.5 py-0.5 rounded ${visuals.badgeClass}`}>
                  {report.trustStatus.replace(/_/g, " ")}
                </span>
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold js-text-primary tracking-tight mt-1">
                  {report.claimedCompany} — {report.targetRole}
                </h1>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-sm sm:text-base js-text-primary font-medium leading-relaxed">
                {translatedData?.summary || report.summary}
              </p>
              {currentLanguage !== "en" && displayMode === "bilingual" && translatedData?.summary && translatedData.summary !== report.summary && (
                <p className="js-surface-inset text-xs js-text-secondary leading-relaxed rounded-lg px-3 py-2">
                  <span className="font-mono text-[10px] js-text-muted uppercase">English Original: </span>
                  {report.summary}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {report.financialRiskDetected && (
                <span className="js-badge-danger inline-flex items-center text-xs font-bold px-3 py-1 rounded-md">
                  <IndianRupee className="w-3.5 h-3.5 mr-1" />
                  Payment Extortion: {report.demandedAmount || "Fee Requested"} ({report.demandedReason || "Registration/Deposit"})
                </span>
              )}

              {report.piiRiskDetected && (
                <span className="js-badge-warning inline-flex items-center text-xs font-bold px-3 py-1 rounded-md">
                  <Lock className="w-3.5 h-3.5 mr-1" />
                  Sensitive KYC Harvesting: {report.piiDemanded?.join(", ") || "Aadhaar / PAN"}
                </span>
              )}
            </div>
          </div>

          <div className="js-card flex sm:flex-row lg:flex-col items-center justify-around lg:justify-center p-4 sm:p-6 rounded-xl min-w-[200px] text-center">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider js-text-muted">
                Recruitment Trust Index
              </div>
              <div className={`text-4xl sm:text-5xl font-black ${visuals.textColor} font-mono mt-1 tabular-nums`}>
                {report.trustScore}
                <span className="text-xl js-text-muted font-normal">/100</span>
              </div>
            </div>

            <div className="mt-2 sm:mt-0 lg:mt-3 pt-2 lg:border-t js-divider flex items-center justify-center space-x-2 text-xs js-text-muted">
              <span>Confidence:</span>
              <span className="font-bold js-text-primary">{report.confidenceScore}%</span>
            </div>
          </div>
        </div>
      </div>

      <RecruitmentTrustScoreCard report={report} />

      {(report.rdapResult || report.careersCheckResult || report.mcaRecord || (report.entityIntelligence && report.entityIntelligence.length > 0)) && (
        <div className="js-card p-5 rounded-2xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b js-divider">
            <h3 className="text-sm font-bold js-text-primary">Live Verification Sources &amp; Aggregate Intelligence</h3>
            <span className="text-[11px] font-mono js-text-muted">Real-Time RDAP • Live Careers Check • Hashed Entity Lookup</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {report.rdapResult && (
              <div className="js-surface-inset p-3.5 rounded-xl space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold js-text-primary">RDAP Domain Age</span>
                  <span className={`font-mono font-bold text-[11px] ${report.rdapResult.riskFlag === "high_risk_brand_new" ? "js-text-danger" : report.rdapResult.riskFlag === "safe_established" ? "js-text-success" : "js-text-warning"}`}>
                    {typeof report.rdapResult.domainAgeDays === "number" ? `${report.rdapResult.domainAgeDays} days` : report.rdapResult.domain}
                  </span>
                </div>
                <p className="js-text-secondary leading-relaxed">{report.rdapResult.summary}</p>
              </div>
            )}

            {report.careersCheckResult && (
              <div className="js-surface-inset p-3.5 rounded-xl space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold js-text-primary">Careers Portal Check</span>
                  <span className={`font-mono font-bold text-[11px] ${report.careersCheckResult.roleKeywordMatched ? "js-text-success" : report.careersCheckResult.reachable ? "js-text-cyan" : "js-text-warning"}`}>
                    {report.careersCheckResult.reachable ? `HTTP ${report.careersCheckResult.httpStatus || 200}` : "Unreachable"}
                  </span>
                </div>
                <p className="js-text-secondary leading-relaxed">{report.careersCheckResult.summary}</p>
              </div>
            )}

            {report.mcaRecord && (
              <div className="js-surface-inset p-3.5 rounded-xl space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold js-text-primary">MCA Corporate Registry</span>
                  <span className="font-mono font-bold text-[11px] js-text-success">{report.mcaRecord.status}</span>
                </div>
                <div className="font-mono text-[11px] js-text-primary">CIN: {report.mcaRecord.cin} ({report.mcaRecord.roc})</div>
                <p className="text-[11px] js-text-secondary leading-relaxed">{report.mcaRecord.transparencyNote}</p>
              </div>
            )}
          </div>

          {report.entityIntelligence && report.entityIntelligence.some((e) => e.reportCount > 0) && (
            <div className="js-alert-danger p-3 rounded-xl flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold js-text-danger">Aggregate Threat Network Hits:</span>
              {report.entityIntelligence
                .filter((e) => e.reportCount > 0)
                .map((ent) => (
                  <span
                    key={ent.entityId}
                    className="js-badge-danger px-2.5 py-1 rounded-md font-mono tabular-nums font-semibold"
                  >
                    {ent.type.toUpperCase()} ({ent.maskedPreview}): reported {ent.reportCount} time{ent.reportCount === 1 ? "" : "s"}
                  </span>
                ))}
            </div>
          )}
        </div>
      )}

      <ProofOfVerificationCard report={report} />

      {(report.extractedPaymentIds?.length || report.financialRiskDetected) && (
        <div className="js-alert-danger p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-bold js-text-danger flex items-center gap-2">
              <IndianRupee className="w-4 h-4 shrink-0" />
              <span>Payment / UPI Risk Detected</span>
            </div>
            <p className="text-xs js-text-secondary">
              {report.extractedPaymentIds && report.extractedPaymentIds.length > 0
                ? `Detected payment identifier(s): ${report.extractedPaymentIds.join(", ")}. Never send advance deposits or refundable fees to a recruiter UPI ID.`
                : `Fee request flagged (${report.demandedAmount || "Advance fee"}). Verified employers never collect upfront deposits from job candidates.`}
            </p>
          </div>
          {onOpenRecoveryGuide && (
            <button
              type="button"
              onClick={() =>
                onOpenRecoveryGuide({
                  upiOrAccount: report.extractedPaymentIds?.[0] || "",
                  claimedCompany: report.claimedCompany,
                  amountPaid: report.demandedAmount || "",
                })
              }
              className="js-btn-danger px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Already Paid? Open 1930 Recovery</span>
            </button>
          )}
        </div>
      )}

      <PressureUrgencyDetector
        pressureAnalysis={report.pressureAnalysis}
        rawText={rawInputData?.text}
      />

      {/* Impersonation Breakdown: Company Legitimacy VS Recruiter Legitimacy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="js-card p-5 rounded-xl">
          <div className="flex items-center justify-between pb-3 border-b js-divider gap-2">
            <div className="flex items-center space-x-2">
              <Building className="w-5 h-5 js-text-success" />
              <span className="text-xs font-semibold js-text-muted uppercase tracking-wider">
                1. Company Identity Legitimacy
              </span>
            </div>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded ${
                report.companyLegitimacy === "genuine"
                  ? "js-badge-success"
                  : "js-badge-warning"
              }`}
            >
              {report.companyLegitimacy === "genuine"
                ? "🟢 Genuine Registered Enterprise"
                : "🟠 Unverified Entity / Shell"}
            </span>
          </div>

          <div className="mt-3 text-sm js-text-secondary">
            <span className="font-bold js-text-primary">{report.claimedCompany}</span> exists as a legitimate corporate entity with official business registrations and verifiable public standing.
          </div>
        </div>

        <div className="js-card p-5 rounded-xl">
          <div className="flex items-center justify-between pb-3 border-b js-divider gap-2">
            <div className="flex items-center space-x-2">
              {report.recruiterLegitimacy === "verified_official" ? (
                <UserCheck className="w-5 h-5 js-text-success" />
              ) : (
                <UserX className="w-5 h-5 js-text-danger" />
              )}
              <span className="text-xs font-semibold js-text-muted uppercase tracking-wider">
                2. Recruiter Connection Authenticity
              </span>
            </div>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded ${
                report.recruiterLegitimacy === "verified_official"
                  ? "js-badge-success"
                  : "js-badge-danger"
              }`}
            >
              {report.recruiterLegitimacy === "verified_official"
                ? "🟢 Authorized Company Recruiter"
                : "🔴 Impersonator / Unverified Agent"}
            </span>
          </div>

          <div className="mt-3 text-sm js-text-secondary">
            {report.recruiterLegitimacy === "verified_official"
              ? "The recruiter's domain and identity correlate with the enterprise's authorized HR channels."
              : "WARNING: This recruiter cannot be confirmed as an authorized representative of the company. Free webmail, third-party messaging, or payment demands suggest impersonation."}
          </div>
        </div>
      </div>

      <RecruitmentFingerprintGraph
        fingerprint={report.fingerprint}
        claimedCompany={report.claimedCompany}
      />

      <EvidenceMatrixSection evidenceList={report.evidenceMatrix} />

      <VerificationPathSection
        steps={report.verificationPath}
        safeResponseScript={report.safeResponseScript}
        claimedCompany={report.claimedCompany}
        targetRole={report.targetRole}
      />

      <SuggestedVerifiedCompaniesSection
        suggestions={report.suggestedVerifiedCompanies}
        detectedIndustry={report.detectedIndustry}
        claimedCompany={report.claimedCompany}
        onOpenResumeVault={onOpenResumeVault}
        onOpenCompanyDetail={onOpenCompanyDetail}
        onOpenAuthModal={onOpenAuthModal}
      />

      {/* Safety Advisory Bottom Card */}
      <div className="js-card p-5 rounded-xl text-xs js-text-secondary leading-relaxed flex items-start space-x-3">
        <AlertOctagon className="w-5 h-5 js-text-success shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold js-text-primary">JobShield Golden Rule of Employment Safety: </span>
          Authentic, legitimate employers NEVER demand money from job seekers for registration, laptops, uniforms, interview slots, or background clearance. In India, report employment cyber fraud to the National Cyber Crime Reporting Portal (cybercrime.gov.in) or dial 1930.
        </div>
      </div>

      {showComplaintModal && (
        <DossierComplaintModal
          report={report}
          onClose={() => setShowComplaintModal(false)}
        />
      )}

      <DisputeAppealModal
        isOpen={showDisputeModal}
        onClose={() => setShowDisputeModal(false)}
        defaultCompanyName={report.claimedCompany}
        defaultDomainOrEntity={rawInputData?.recruiterEmail || rawInputData?.recruiterWebsite || report.rdapResult?.domain || ""}
        onRequireAuth={onOpenAuthModal}
      />
    </div>
  );
};
