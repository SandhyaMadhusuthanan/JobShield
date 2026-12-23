import React, { useState } from "react";
import {
  Building2,
  UserCheck,
  Briefcase,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Info,
  ChevronDown,
  ChevronUp,
  Sparkles,
  HelpCircle,
  Copy,
  Check,
} from "lucide-react";
import { RecruitmentTrustReport, TrustScoreFactors } from "../types";

interface Props {
  report: RecruitmentTrustReport;
}

export const RecruitmentTrustScoreCard: React.FC<Props> = ({ report }) => {
  const [showExplanation, setShowExplanation] = useState(false);
  const [activeFactorDetail, setActiveFactorDetail] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const factors: TrustScoreFactors = report.trustScoreFactors || {
    companyAuthenticity: report.companyLegitimacy === "genuine" ? 92 : report.companyLegitimacy === "questionable" ? 55 : 20,
    recruiterAuthenticity: report.recruiterLegitimacy === "verified_official" ? 96 : report.recruiterLegitimacy === "unverified_personal" ? 41 : 22,
    jobAuthenticity: report.trustStatus === "VERIFIED_SAFE" ? 94 : report.financialRiskDetected ? 84 : 45,
    processSafety: report.financialRiskDetected ? 25 : report.piiRiskDetected ? 35 : report.trustStatus === "VERIFIED_SAFE" ? 96 : 65,
    companyReasoning: `${report.claimedCompany} is a recognized enterprise brand in good standing.`,
    recruiterReasoning: "Recruiter is contacting via unverified personal webmail or unauthorized external channel.",
    jobReasoning: "Job profile title conforms to market standards but requires requisition confirmation.",
    processReasoning: report.financialRiskDetected
      ? `Process violation: Advance monetary demand (${report.demandedAmount || "fee"}) requested from candidate.`
      : "Standard recruitment hygiene required.",
  };

  const getScoreBadge = (score: number) => {
    if (score >= 75) {
      return {
        text: "AUTHENTIC / SAFE",
        color: "js-text-success",
        badgeClass: "js-badge-success",
        barColor: "var(--success-color)",
        pill: "🟢",
      };
    }
    if (score >= 40) {
      return {
        text: "CAUTION / UNVERIFIED",
        color: "js-text-warning",
        badgeClass: "js-badge-warning",
        barColor: "var(--warning-color)",
        pill: "🟡",
      };
    }
    return {
      text: "HIGH RISK / CRITICAL",
      color: "js-text-danger",
      badgeClass: "js-badge-danger",
      barColor: "var(--danger-color)",
      pill: "🔴",
    };
  };

  const getOverallRiskLabel = (score: number, status: string) => {
    if (status === "HIGH_RISK_SCAM" || score <= 39) {
      return {
        label: "HIGH RISK",
        color: "js-text-danger",
        alertClass: "js-alert-danger",
        icon: <ShieldAlert className="w-5 h-5 js-text-danger" />,
        dot: "🔴",
      };
    }
    if (status === "VERIFY_BEFORE_PROCEEDING" || score <= 74) {
      return {
        label: "MODERATE RISK — VERIFY BEFORE PROCEEDING",
        color: "js-text-warning",
        alertClass: "js-alert-warning",
        icon: <AlertTriangle className="w-5 h-5 js-text-warning" />,
        dot: "🟡",
      };
    }
    return {
      label: "LOW RISK — VERIFIED SAFE",
      color: "js-text-success",
      alertClass: "js-alert-success",
      icon: <ShieldCheck className="w-5 h-5 js-text-success" />,
      dot: "🟢",
    };
  };

  const overall = getOverallRiskLabel(report.trustScore, report.trustStatus);

  const factorItems = [
    {
      id: "company",
      icon: <Building2 className="w-4 h-4 js-text-cyan" />,
      emoji: "🏢",
      title: "Company Authenticity",
      score: factors.companyAuthenticity,
      description: "Validates corporate registrar (MCA/SEC), trademark presence, official domain ownership, and established brand reputation.",
      reasoning: factors.companyReasoning || `${report.claimedCompany} corporate entity validity assessment.`,
      badge: getScoreBadge(factors.companyAuthenticity),
    },
    {
      id: "recruiter",
      icon: <UserCheck className="w-4 h-4 js-text-brand" />,
      emoji: "👤",
      title: "Recruiter Authenticity",
      score: factors.recruiterAuthenticity,
      description: "Validates recruiter email domain against official enterprise records (@company.com vs free @gmail/lookalike), authorized HR roster, and official messaging channels.",
      reasoning: factors.recruiterReasoning || "Authorization and domain matching of recruiter communication channel.",
      badge: getScoreBadge(factors.recruiterAuthenticity),
    },
    {
      id: "job",
      icon: <Briefcase className="w-4 h-4 js-text-warning" />,
      emoji: "💼",
      title: "Job Authenticity",
      score: factors.jobAuthenticity,
      description: "Validates job description realistic expectations, salary-to-skill parity, and presence of an active Requisition ID on the employer careers gateway.",
      reasoning: factors.jobReasoning || "Market compensation alignment and job requisition legitimacy.",
      badge: getScoreBadge(factors.jobAuthenticity),
    },
    {
      id: "process",
      icon: <ShieldAlert className="w-4 h-4 js-text-danger" />,
      emoji: "🔐",
      title: "Process Safety",
      score: factors.processSafety,
      description: "Evaluates zero-fee compliance (freedom from registration/laptop deposits/gate passes), sensitive KYC data protection, and absence of high-pressure urgency coercion.",
      reasoning: factors.processReasoning || "Candidate financial safety and privacy protection standards.",
      badge: getScoreBadge(factors.processSafety),
    },
  ];

  const handleCopyScoreTable = () => {
    const text = `⭐ JobShield Recruitment Trust Score Breakdown:
🏢 Company Authenticity: ${factors.companyAuthenticity}/100
👤 Recruiter Authenticity: ${factors.recruiterAuthenticity}/100
💼 Job Authenticity: ${factors.jobAuthenticity}/100
🔐 Process Safety: ${factors.processSafety}/100
${overall.dot} Overall Trust Score: ${report.trustScore}/100 — ${overall.label}

Key Differentiator:
"JobShield doesn’t claim 100% certainty — it provides an evidence-based risk assessment."
Verified for: ${report.claimedCompany} (${report.targetRole})`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div
      id="recruitment-trust-score-card"
      className="js-card rounded-2xl p-5 sm:p-6 space-y-5"
    >
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b js-divider">
        <div>
          <div className="flex items-center space-x-2">
            <span className="js-text-warning text-lg">⭐</span>
            <h2 className="text-lg sm:text-xl font-bold js-text-primary tracking-tight flex flex-wrap items-center gap-2">
              Recruitment Trust Score
              <span className="js-badge-primary text-xs font-semibold px-2.5 py-0.5 rounded-md">
                4-Factor Evidence Model
              </span>
            </h2>
          </div>
          <p className="text-xs sm:text-sm js-text-muted mt-1">
            Beyond &ldquo;SAFE / SCAM&rdquo; — JobShield provides an evidence-based risk score.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowExplanation(!showExplanation)}
            className="js-btn-neutral px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center space-x-1.5"
            title="Learn how JobShield assesses multi-factor risk"
          >
            <HelpCircle className="w-3.5 h-3.5 js-text-cyan" />
            <span>How It Works</span>
            {showExplanation ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          <button
            onClick={handleCopyScoreTable}
            className="js-btn-neutral px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center space-x-1.5"
            title="Copy score breakdown"
          >
            {copied ? <Check className="w-3.5 h-3.5 js-text-success" /> : <Copy className="w-3.5 h-3.5 js-text-muted" />}
            <span>{copied ? "Copied!" : "Copy Scores"}</span>
          </button>
        </div>
      </div>

      {/* Key Differentiator Banner */}
      <div className="js-alert-primary p-3.5 rounded-xl flex items-start space-x-3">
        <Sparkles className="w-4 h-4 js-text-cyan mt-0.5 shrink-0" />
        <div className="text-xs sm:text-sm leading-relaxed js-text-secondary">
          <span className="font-semibold js-text-brand">Key Differentiator: </span>
          <span className="italic js-text-primary font-medium">
            &ldquo;JobShield doesn&rsquo;t claim 100% certainty — it provides an evidence-based risk assessment.&rdquo;
          </span>
        </div>
      </div>

      {/* Explanatory Dropdown */}
      {showExplanation && (
        <div className="js-surface-inset p-4 rounded-xl text-xs js-text-secondary space-y-2 animate-fadeIn">
          <div className="flex items-center space-x-2 font-bold js-text-primary">
            <Info className="w-4 h-4 js-text-cyan" />
            <span>Why Multi-Factor Scoring Matters</span>
          </div>
          <p className="leading-relaxed">
            Standard anti-virus or spam filters look for simple keywords. In contrast, <strong className="js-text-primary">JobShield isolates 4 distinct recruitment vectors</strong>.
            A victim may fall for a scam because the target company (e.g. TCS, Infosys, Amazon) is 100% authentic (92/100), without realizing the recruiter is a spoofed identity (41/100) executing a fraudulent payment process (25/100).
          </p>
        </div>
      )}

      {/* Factor Breakdown Table / Meter Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {factorItems.map((factor) => {
          const isActive = activeFactorDetail === factor.id;
          return (
            <div
              key={factor.id}
              onClick={() => setActiveFactorDetail(isActive ? null : factor.id)}
              className={`p-4 rounded-xl border transition-all cursor-pointer ${
                isActive ? "js-card-elevated" : "js-surface-inset"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <span className="text-base">{factor.emoji}</span>
                  <span className="text-sm font-bold js-text-primary">{factor.title}</span>
                </div>
                <span className={`text-base font-black font-mono tabular-nums ${factor.badge.color}`}>
                  {factor.score}
                  <span className="text-xs js-text-muted font-normal">/100</span>
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full h-2 rounded-full overflow-hidden mt-3 mb-2 bg-[var(--border-color)]">
                <div
                  className="h-full transition-all duration-500 rounded-full"
                  style={{
                    width: `${Math.max(5, factor.score)}%`,
                    backgroundColor: factor.badge.barColor,
                  }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] js-text-secondary gap-2">
                <span className="truncate">{factor.reasoning}</span>
                <span className={`shrink-0 font-semibold px-2 py-0.5 rounded text-[10px] ${factor.badge.badgeClass}`}>
                  {factor.badge.text}
                </span>
              </div>

              {isActive && (
                <div className="mt-3 pt-3 border-t js-divider text-xs js-text-secondary space-y-1.5">
                  <p className="leading-relaxed">{factor.description}</p>
                  <div className="js-card p-2.5 rounded-lg text-[11px] js-text-secondary">
                    <span className="font-semibold js-text-primary">Evidence Finding: </span>
                    {factor.reasoning}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Overall Trust Score Summary Banner */}
      <div
        className={`p-4 rounded-xl border-2 ${overall.alertClass} flex flex-col sm:flex-row items-center justify-between gap-4`}
      >
        <div className="flex items-center space-x-3 text-center sm:text-left">
          <span className="text-2xl">{overall.dot}</span>
          <div>
            <div className="text-xs font-mono uppercase tracking-wider js-text-muted">
              Composite Trust Evaluation
            </div>
            <div className="text-base sm:text-lg font-black js-text-primary flex flex-wrap items-center gap-2 mt-0.5">
              <span>Overall Trust Score:</span>
              <span className={`text-xl font-mono tabular-nums ${overall.color}`}>{report.trustScore}/100</span>
              <span className="js-text-muted font-normal text-sm">—</span>
              <span className={overall.color}>{overall.label}</span>
            </div>
          </div>
        </div>

        <div className="text-center sm:text-right shrink-0">
          <span className="text-[11px] js-text-secondary block font-mono">
            Confidence: <span className="font-bold js-text-primary">{report.confidenceScore}%</span>
          </span>
          <span className="text-[10px] js-text-muted block">
            {report.evidenceMatrix.length} verification checks executed
          </span>
        </div>
      </div>
    </div>
  );
};
