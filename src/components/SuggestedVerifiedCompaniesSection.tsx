import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Briefcase,
  Send,
  Sparkles,
  FileCheck,
} from "lucide-react";
import {
  SuggestedVerifiedCompany,
  ApprovedJobListing,
  VerifiedCompanyProfile,
  CandidateResume,
} from "../types";
import { useAuth } from "../context/AuthContext";
import { DirectApplyModal } from "./DirectApplyModal";
import { loadResumeFromFirestore } from "../services/firestoreService";

interface SuggestedVerifiedCompaniesSectionProps {
  suggestions?: SuggestedVerifiedCompany[];
  detectedIndustry?: string;
  claimedCompany?: string;
  onOpenResumeVault?: () => void;
  onOpenCompanyDetail?: (company: VerifiedCompanyProfile) => void;
  onOpenAuthModal?: () => void;
}

export const SuggestedVerifiedCompaniesSection: React.FC<SuggestedVerifiedCompaniesSectionProps> = ({
  suggestions = [],
  detectedIndustry,
  onOpenResumeVault,
  onOpenCompanyDetail,
  onOpenAuthModal,
}) => {
  const { user } = useAuth();
  const [selectedCompanyForApply, setSelectedCompanyForApply] = useState<VerifiedCompanyProfile | null>(null);
  const [selectedJobForApply, setSelectedJobForApply] = useState<ApprovedJobListing | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [candidateResume, setCandidateResume] = useState<CandidateResume | null>(null);

  useEffect(() => {
    if (!user?.uid) {
      setCandidateResume(null);
      return;
    }
    let cancelled = false;
    loadResumeFromFirestore(user.uid)
      .then((rec) => {
        if (!cancelled) setCandidateResume(rec?.resume || null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user?.uid, isApplyModalOpen]);

  if (!suggestions || suggestions.length === 0) return null;

  const handleApplyToJob = (company: VerifiedCompanyProfile, job: ApprovedJobListing) => {
    setSelectedCompanyForApply(company);
    setSelectedJobForApply(job);
    setIsApplyModalOpen(true);
  };

  const handleGeneralApplyToCompany = (company: VerifiedCompanyProfile) => {
    setSelectedCompanyForApply(company);
    setSelectedJobForApply(company.approvedJobListings?.[0] || null);
    setIsApplyModalOpen(true);
  };

  return (
    <div id="suggested-verified-companies-section" className="space-y-4">
      {/* Header Banner */}
      <div className="js-card rounded-2xl p-6 space-y-3 border-2 border-[var(--success-border)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="js-badge-success flex h-11 w-11 items-center justify-center rounded-xl shrink-0">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold tracking-tight js-text-primary">
                  Verified Genuine Employers in Same Industry
                </h3>
                <span className="js-badge-success inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[11px] font-semibold">
                  <ShieldCheck className="h-3.5 w-3.5" /> 100% Anti-Fraud Safe
                </span>
              </div>
              <p className="text-xs js-text-secondary mt-1">
                Instead of risking your personal data or finances with unverified recruiters, explore these authentic employers in{" "}
                <strong className="js-text-success">{detectedIndustry || "this sector"}</strong> that never charge applicant fees.
              </p>
            </div>
          </div>

          {onOpenResumeVault && (
            <button
              id="header-resume-vault-shortcut-btn"
              onClick={onOpenResumeVault}
              className="js-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold shrink-0"
            >
              <FileCheck className="h-4 w-4 js-text-success" />
              {candidateResume ? `Resume Ready (${candidateResume.fullName.split(" ")[0]})` : "Pre-Upload Resume"}
            </button>
          )}
        </div>
      </div>

      {/* Suggested Companies Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {suggestions.map((item, idx) => {
          const { company, matchScore, reason, matchingJobs } = item;

          return (
            <div
              key={company.id || idx}
              className="js-card rounded-2xl p-5 hover:border-[var(--accent-color)] transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="js-btn-primary flex h-12 w-12 items-center justify-center rounded-xl font-bold text-sm shrink-0">
                      {company.logoText || "ENT"}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold js-text-primary text-sm">{company.name}</h4>
                        <span className="js-badge-success rounded-md text-[10px] font-bold px-2 py-0.5 inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> {matchScore}% Match
                        </span>
                      </div>
                      <p className="text-xs js-text-muted">{company.industry} • {company.headquarters}</p>
                    </div>
                  </div>

                  <span className="js-badge-neutral inline-flex items-center rounded px-2 py-0.5 text-[11px] font-mono font-semibold shrink-0">
                    {company.officialDomain}
                  </span>
                </div>

                <div className="js-alert-success rounded-lg p-2.5 text-xs flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-medium text-[11px] js-text-success">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    Zero Fee Guarantee • Direct Recruiter Route
                  </span>
                  <span className="text-[11px] font-semibold js-text-success">
                    {matchingJobs.length} Active Openings
                  </span>
                </div>

                <p className="text-xs js-text-secondary leading-relaxed">
                  {reason}
                </p>

                {matchingJobs && matchingJobs.length > 0 && (
                  <div className="space-y-2 pt-2 border-t js-divider">
                    <div className="text-xs font-semibold js-text-primary flex items-center gap-1">
                      <Briefcase className="h-3.5 w-3.5 js-text-success" />
                      <span>Verified Active Openings:</span>
                    </div>

                    <div className="space-y-1.5">
                      {matchingJobs.slice(0, 2).map((job) => (
                        <div
                          key={job.id}
                          className="js-surface-inset rounded-lg p-2.5 text-xs flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold js-text-primary truncate text-[12px]">{job.title}</div>
                            <div className="text-[11px] js-text-muted truncate">
                              {job.location} • {job.experienceLevel} • Req #{job.reqId}
                            </div>
                          </div>

                          <button
                            id={`apply-job-btn-${job.id}`}
                            onClick={() => handleApplyToJob(company, job)}
                            className="js-btn-success inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-semibold shrink-0"
                          >
                            <Send className="h-3 w-3" />
                            <span>Apply</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t js-divider gap-2">
                <a
                  href={company.officialCareersUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold js-text-secondary hover:js-text-brand transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Official Careers Portal
                </a>

                <div className="flex items-center gap-2">
                  {onOpenCompanyDetail && (
                    <button
                      onClick={() => onOpenCompanyDetail(company)}
                      className="js-btn-neutral rounded-lg px-3 py-1.5 text-xs font-semibold"
                    >
                      View Profile
                    </button>
                  )}
                  <button
                    id={`apply-company-general-btn-${company.id}`}
                    onClick={() => handleGeneralApplyToCompany(company)}
                    className="js-btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
                  >
                    <Send className="h-3 w-3" />
                    <span>1-Click Apply</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <DirectApplyModal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        company={selectedCompanyForApply}
        job={selectedJobForApply}
        onOpenResumeVault={onOpenResumeVault}
        onOpenAuthModal={onOpenAuthModal}
      />
    </div>
  );
};
