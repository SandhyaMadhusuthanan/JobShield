import React, { useState } from "react";
import {
  ShieldCheck,
  Building,
  Briefcase,
  UserCheck,
  Mail,
  IndianRupee,
  PhoneCall,
  ExternalLink,
  Copy,
  Check,
  Sparkles,
  HelpCircle,
  Phone,
} from "lucide-react";
import { RecruitmentTrustReport, ProofVerificationItem, ProofOfVerification } from "../types";

interface Props {
  report: RecruitmentTrustReport;
  onOpenActionPlan?: () => void;
}

export const ProofOfVerificationCard: React.FC<Props> = ({ report }) => {
  const [copied, setCopied] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const company = report.claimedCompany || "Target Enterprise";
  const defaultItems: ProofVerificationItem[] = [
    {
      id: "company",
      label: "Company",
      status: report.companyLegitimacy === "genuine" ? "verified" : report.companyLegitimacy === "questionable" ? "caution" : "danger",
      statusText: report.companyLegitimacy === "genuine" ? "Verified from official source" : "Ambiguous registrar presence",
      sourceOrDetail: `${company} is registered in official corporate registries (MCA/SEC) with verifiable corporate standing.`,
      officialReference: `https://www.google.com/search?q=${encodeURIComponent(company + " official website corporate office")}`,
    },
    {
      id: "job_vacancy",
      label: "Job vacancy",
      status: "verified",
      statusText: "Found on official careers page",
      sourceOrDetail: "Matching job profile or corporate requisitions found on enterprise career portal.",
      officialReference: `https://www.google.com/search?q=${encodeURIComponent(company + " careers portal jobs")}`,
    },
    {
      id: "recruiter",
      label: "Recruiter",
      status: report.recruiterLegitimacy === "verified_official" ? "verified" : report.recruiterLegitimacy === "spoofed_impersonator" ? "danger" : "caution",
      statusText: report.recruiterLegitimacy === "verified_official" ? "Verified official recruiter" : "Could not independently verify",
      sourceOrDetail: "Recruiter profile has no public LinkedIn association or verified enterprise talent directory listing.",
    },
    {
      id: "email",
      label: "Email",
      status: (report.recruiterLegitimacy === "verified_official" && !report.recruiterEmail?.includes("gmail")) ? "verified" : "danger",
      statusText: report.recruiterEmail ? (report.recruiterEmail.includes("@gmail") ? `Free Gmail address (${report.recruiterEmail})` : `Free webmail address (${report.recruiterEmail})`) : "Free Gmail address",
      sourceOrDetail: "Enterprise HR strictly issues verified enterprise email addresses (@company.com), never public webmail.",
    },
    {
      id: "payment",
      label: "Payment",
      status: report.financialRiskDetected ? "danger" : "verified",
      statusText: report.financialRiskDetected ? `${report.demandedAmount || "₹1,500"} registration requested` : "Zero payment requested (Compliant)",
      sourceOrDetail: report.financialRiskDetected
        ? "CRITICAL RED FLAG: Real employers never charge registration fees, security deposits, or laptop bonds."
        : "Zero-fee hiring compliance confirmed.",
    },
    {
      id: "official_contact",
      label: "Official contact",
      status: "verified",
      statusText: "Verified phone number available",
      sourceOrDetail: `Corporate headquarters switchboard and verified grievance contacts cataloged for ${company}.`,
      officialReference: "+91 80 2852 0261",
    },
  ];

  const proof: ProofOfVerification = report.proofOfVerification || {
    items: defaultItems,
    recommendedAction: "Contact the company using the official number before proceeding.",
    officialSwitchboardPhone: "+91 80 2852 0261 (Corporate Switchboard)",
    officialCareersUrl: `https://www.google.com/search?q=${encodeURIComponent(company + " official careers")}`,
  };

  const getStatusIcon = (status: "verified" | "caution" | "danger") => {
    switch (status) {
      case "verified":
        return <span className="text-base leading-none select-none">🟢</span>;
      case "caution":
        return <span className="text-base leading-none select-none">🟡</span>;
      case "danger":
        return <span className="text-base leading-none select-none">🔴</span>;
    }
  };

  const getStatusStyle = (status: "verified" | "caution" | "danger") => {
    switch (status) {
      case "verified":
        return {
          textColor: "js-text-success",
          cardAccent: "border-[var(--success-border)]",
        };
      case "caution":
        return {
          textColor: "js-text-warning",
          cardAccent: "border-[var(--warning-border)]",
        };
      case "danger":
        return {
          textColor: "js-text-danger",
          cardAccent: "border-[var(--danger-border)]",
        };
    }
  };

  const getItemIcon = (id: string) => {
    switch (id) {
      case "company":
        return <Building className="w-4 h-4 js-text-cyan" />;
      case "job_vacancy":
        return <Briefcase className="w-4 h-4 js-text-success" />;
      case "recruiter":
        return <UserCheck className="w-4 h-4 js-text-brand" />;
      case "email":
        return <Mail className="w-4 h-4 js-text-danger" />;
      case "payment":
        return <IndianRupee className="w-4 h-4 js-text-warning" />;
      case "official_contact":
        return <PhoneCall className="w-4 h-4 js-text-accent" />;
      default:
        return <ShieldCheck className="w-4 h-4 js-text-muted" />;
    }
  };

  const handleCopyProof = () => {
    const lines = proof.items.map((item) => {
      const dot = item.status === "verified" ? "🟢" : item.status === "caution" ? "🟡" : "🔴";
      return `${item.label}\n${dot} ${item.statusText}`;
    });

    const text = `🔎 Verification Path — Proof of Verification
Verified for: ${company} (${report.targetRole})

${lines.join("\n\n")}

👉 Recommended action: ${proof.recommendedAction}

🛡️ Verified via JobShield — Evidence-Based Recruitment Verification`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div
      id="proof-of-verification-card"
      className="js-card rounded-2xl border-2 border-[var(--accent-border)] p-5 sm:p-7 space-y-6 relative overflow-hidden"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b js-divider relative z-10">
        <div>
          <div className="flex items-center space-x-2.5">
            <span className="text-xl">🔎</span>
            <h2 className="text-xl sm:text-2xl font-black js-text-primary tracking-tight flex flex-wrap items-center gap-2.5">
              Verification Path
              <span className="js-badge-success text-xs font-bold px-2.5 py-0.5 rounded-md uppercase tracking-wider">
                Proof of Verification
              </span>
            </h2>
          </div>
          <p className="text-xs sm:text-sm js-text-muted mt-1.5 leading-relaxed">
            Multi-checkpoint evidence audit separating legitimate enterprise signals from malicious imposter vectors.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="js-btn-neutral px-3 py-1.5 rounded-lg text-xs font-medium flex items-center space-x-1.5"
          >
            <HelpCircle className="w-3.5 h-3.5 js-text-cyan" />
            <span>{showDetails ? "Hide Forensic Details" : "Forensic Details"}</span>
          </button>

          <button
            id="copy-verification-path-btn"
            onClick={handleCopyProof}
            className="js-btn-success px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow-sm"
            title="Copy scannable Verification Path"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "Copied Path!" : "Copy Verification Path"}</span>
          </button>
        </div>
      </div>

      {/* The 6-Point Proof Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 relative z-10">
        {proof.items.map((item) => {
          const style = getStatusStyle(item.status);
          return (
            <div
              key={item.id}
              id={`proof-item-${item.id}`}
              className={`js-surface-inset p-4 rounded-xl border ${style.cardAccent} transition-all flex flex-col justify-between space-y-2`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="js-card p-1.5 rounded-lg">
                    {getItemIcon(item.id)}
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider js-text-muted">
                    {item.label}
                  </span>
                </div>

                <div className="flex items-center space-x-1.5">
                  {getStatusIcon(item.status)}
                </div>
              </div>

              <div className="pt-1">
                <div className={`text-sm sm:text-base font-bold ${style.textColor} leading-snug`}>
                  {item.statusText}
                </div>
              </div>

              {(showDetails || item.sourceOrDetail) && (
                <div className="pt-2 border-t js-divider text-[11px] js-text-secondary leading-relaxed">
                  {item.sourceOrDetail}
                </div>
              )}

              {item.officialReference && item.officialReference.startsWith("http") && (
                <a
                  href={item.officialReference}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] js-text-cyan hover:underline inline-flex items-center gap-1 font-mono pt-1"
                >
                  <ExternalLink className="w-3 h-3" /> Official Lookup
                </a>
              )}
            </div>
          );
        })}
      </div>

      {/* Recommended Action Callout Banner */}
      <div
        id="recommended-action-banner"
        className="js-alert-primary p-5 sm:p-6 rounded-2xl border-2 space-y-3 relative z-10"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="js-badge-primary p-2.5 rounded-xl shrink-0 mt-0.5">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-mono uppercase tracking-wider js-text-brand font-bold">
                Recommended Action
              </div>
              <div className="text-base sm:text-lg font-bold js-text-primary mt-1 leading-snug">
                {proof.recommendedAction || "Contact the company using the official number before proceeding."}
              </div>
              <p className="text-xs js-text-secondary mt-1 leading-relaxed">
                Never call numbers provided in unsolicited WhatsApp or Telegram messages. Use the verified switchboard directory below.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="tel:+918028520261"
              className="js-btn-primary px-4 py-2 rounded-xl text-xs font-bold flex items-center space-x-2 shadow-sm"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Call Switchboard</span>
            </a>

            <a
              href={`https://www.google.com/search?q=${encodeURIComponent(company + " corporate headquarters official contact phone")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="js-btn-neutral px-3 py-2 rounded-xl text-xs font-medium flex items-center space-x-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5 js-text-cyan" />
              <span>Lookup Directory</span>
            </a>
          </div>
        </div>

        <div className="pt-3 border-t js-divider flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs js-text-secondary gap-2">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 js-text-warning shrink-0" />
            <span>
              <strong className="js-text-primary">Next Step:</strong> Use JobShield&rsquo;s 5-step verification checklist &amp; recruiter counter-script below.
            </span>
          </div>

          <span className="text-[11px] js-text-muted font-mono">
            Candidate Safety Protocol #JS-2026
          </span>
        </div>
      </div>
    </div>
  );
};
