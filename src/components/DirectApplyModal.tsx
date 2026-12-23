import React, { useState, useEffect } from "react";
import {
  Send,
  Building2,
  CheckCircle2,
  FileText,
  ShieldCheck,
  ExternalLink,
  Lock,
  AlertCircle,
  Upload,
  X,
} from "lucide-react";
import {
  ApprovedJobListing,
  VerifiedCompanyProfile,
  CandidateResume,
  JobApplicationSubmission,
} from "../types";
import {
  loadResumeFromFirestore,
  saveResumeToFirestore,
} from "../services/firestoreService";
import { useAuth } from "../context/AuthContext";

interface DirectApplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  company: VerifiedCompanyProfile | null;
  job: ApprovedJobListing | null;
  onOpenResumeVault?: () => void;
  onOpenAuthModal?: () => void;
}

export const DirectApplyModal: React.FC<DirectApplyModalProps> = ({
  isOpen,
  onClose,
  company,
  job,
  onOpenResumeVault,
  onOpenAuthModal,
}) => {
  const { user, userProfile, getIdToken } = useAuth();
  const [candidateResume, setCandidateResume] = useState<CandidateResume | null>(null);
  const [coverNote, setCoverNote] = useState("");
  const [consentChecked, setConsentChecked] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] = useState<JobApplicationSubmission | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Inline upload / profile capture if no pre-uploaded resume
  const [candidateName, setCandidateName] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [candidatePhone, setCandidatePhone] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setSubmittedReceipt(null);
    setErrorMsg("");
    setCoverNote("");
    setConsentChecked(false);

    if (user) {
      loadResumeFromFirestore(user.uid)
        .then((rec) => {
          if (rec?.resume) {
            setCandidateResume(rec.resume);
            setCandidateName(rec.resume.fullName);
            setCandidateEmail(rec.resume.email);
            setCandidatePhone(rec.resume.phone);
          } else {
            setCandidateResume(null);
            setCandidateName(userProfile?.name || user.displayName || "");
            setCandidateEmail(userProfile?.email || user.email || "");
          }
        })
        .catch(() => setCandidateResume(null));
    } else {
      setCandidateResume(null);
    }
  }, [isOpen, user?.uid]);

  if (!isOpen || !company) return null;

  const targetJobTitle = job?.title || "Open Corporate Requisition (Direct Verification Pool)";
  const targetReqId = job?.reqId || `${company.logoText}-GENERAL-2026`;
  const destinationEmail =
    company.officialRecruitmentContact ||
    company.authorizedEmailDomains[0] ||
    `careers@${company.officialDomain}`;

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      if (onOpenAuthModal) onOpenAuthModal();
      setErrorMsg("Please sign in with your Candidate account before dispatching a resume.");
      return;
    }
    if (!consentChecked) {
      setErrorMsg("Explicit consent confirmation is required before JobShield sends your resume to this recruiter.");
      return;
    }
    if (!candidateName.trim() || !candidateEmail.trim()) {
      setErrorMsg("Candidate full name and email are required to dispatch application.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");

    try {
      let currentResume = candidateResume;
      if (!currentResume) {
        currentResume = {
          id: user.uid,
          fullName: candidateName.trim(),
          email: candidateEmail.trim(),
          phone: candidatePhone.trim(),
          titleOrDomain: targetJobTitle,
          skills: ["Problem Solving", "Communication", "Domain Knowledge"],
          fileName: `${candidateName.replace(/\s+/g, "_")}_Resume.pdf`,
          fileSize: "168 KB",
          fileType: "application/pdf",
          uploadedAt: new Date().toISOString(),
        };
        await saveResumeToFirestore(user.uid, currentResume, true, true);
        setCandidateResume(currentResume);
      }

      const token = await getIdToken();
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          jobId: targetReqId,
          jobTitle: targetJobTitle,
          employerId: company.id,
          companyName: company.name,
          consentFlag: true,
          candidateName: candidateName.trim(),
          candidateEmail: candidateEmail.trim(),
          candidatePhone: candidatePhone.trim(),
          resumeFileName: currentResume.fileName,
          coverNote: coverNote.trim(),
        }),
      });

      const data = await res.json();
      if (res.ok && data.success && data.submission) {
        setSubmittedReceipt(data.submission);
      } else {
        setErrorMsg(data.error || "Failed to dispatch application to recruiter.");
      }
    } catch (err: any) {
      console.error("Direct apply error:", err);
      setErrorMsg(err?.message || "Network error dispatching application.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      id="direct-apply-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center js-modal-backdrop p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="direct-apply-modal-container"
        className="w-full max-w-2xl rounded-2xl js-modal-panel overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-5 js-modal-header flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl font-bold text-sm shrink-0"
              style={{
                background: "linear-gradient(135deg, var(--primary-color), var(--accent-color))",
                color: "var(--button-text)",
              }}
            >
              {company.logoText || "CO"}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold tracking-tight js-text-primary">
                  Direct Verified Application
                </h2>
                <span className="inline-flex items-center gap-1 rounded-md js-badge-success px-2.5 py-0.5 text-[11px] font-semibold">
                  <ShieldCheck className="h-3.5 w-3.5" /> 100% Zero-Fee Guarantee
                </span>
              </div>
              <p className="text-xs js-text-muted mt-0.5">
                Direct route to {company.name}&rsquo;s talent acquisition team. No unauthorized agent fees or identity traps.
              </p>
            </div>
          </div>
          <button
            id="close-direct-apply-btn"
            onClick={onClose}
            className="rounded-lg p-2 js-btn-ghost shrink-0"
            aria-label="Close direct apply modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {submittedReceipt ? (
            /* Success Receipt View */
            <div className="text-center py-4 space-y-5 animate-in zoom-in-95 duration-200">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl js-badge-success shadow-sm">
                <CheckCircle2 className="h-9 w-9" />
              </div>

              <div className="space-y-1">
                <h3 className="text-lg font-bold js-text-primary">
                  Application Dispatched to Verified Recruiter!
                </h3>
                <p className="text-xs js-text-secondary max-w-md mx-auto">
                  Your resume has been securely sent directly to {company.name}&rsquo;s authorized talent acquisition queue with anti-fraud encryption.
                </p>
              </div>

              {/* Receipt Summary Card */}
              <div className="rounded-xl js-alert-success p-5 text-left text-xs space-y-3 max-w-lg mx-auto">
                <div className="flex items-center justify-between pb-2 border-b js-divider gap-2">
                  <span className="font-bold js-text-success">JobShield Verification Receipt</span>
                  <span className="font-mono js-text-primary font-bold js-card px-2 py-0.5 rounded-md border js-divider">
                    {submittedReceipt.trackingNumber}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 js-text-secondary">
                  <div>
                    <span className="js-text-muted block text-[11px]">Applied Position:</span>
                    <span className="font-semibold js-text-primary">{submittedReceipt.jobTitle}</span>
                  </div>
                  <div>
                    <span className="js-text-muted block text-[11px]">Target Employer:</span>
                    <span className="font-semibold js-text-primary">{company.name}</span>
                  </div>
                  <div>
                    <span className="js-text-muted block text-[11px]">Candidate:</span>
                    <span className="font-semibold js-text-primary">{submittedReceipt.candidateName}</span>
                  </div>
                  <div>
                    <span className="js-text-muted block text-[11px]">Attached Resume:</span>
                    <span className="font-semibold js-text-success flex items-center gap-1">
                      <FileText className="h-3 w-3 shrink-0" /> {submittedReceipt.resumeFileName}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t js-divider text-[11px] js-text-muted flex items-center justify-between gap-2">
                  <span>
                    Destination:{" "}
                    <code className="js-text-success font-medium font-mono">
                      {submittedReceipt.destinationRecruiter}
                    </code>
                  </span>
                  <span className="font-mono">{new Date(submittedReceipt.appliedAt).toLocaleTimeString()}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href={job?.verifiedApplicationUrl || company.officialCareersUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg js-btn-success px-4 py-2 text-xs font-semibold shadow-sm"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> View Official Careers Portal Requisition
                </a>
                <button
                  id="close-success-apply-modal-btn"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-lg js-btn-neutral px-4 py-2 text-xs font-semibold"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            /* Application Form */
            <form onSubmit={handleApply} className="space-y-4 text-xs">
              {errorMsg && (
                <div className="flex items-center gap-2 rounded-xl js-alert-danger px-4 py-3 js-text-danger text-xs font-medium">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Target Job Snapshot Card */}
              <div className="rounded-xl js-surface-inset p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold js-text-primary text-sm flex items-center gap-2">
                    <Building2 className="h-4 w-4 js-text-success shrink-0" />
                    <span>{targetJobTitle}</span>
                  </div>
                  <span className="rounded-md js-badge-success text-[10px] font-bold px-2 py-0.5 font-mono shrink-0">
                    Req #{targetReqId}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 js-text-secondary text-xs">
                  <span>
                    Employer: <strong className="js-text-primary">{company.name}</strong>
                  </span>
                  {job?.location && <span>• Location: {job.location}</span>}
                  {job?.experienceLevel && <span>• Experience: {job.experienceLevel}</span>}
                </div>

                <div className="pt-1 text-[11px] js-text-success flex flex-wrap items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>Direct Recruiter Queue:</span>
                  <code className="js-card px-1.5 py-0.5 rounded border js-divider font-mono js-text-primary">
                    {destinationEmail}
                  </code>
                </div>
              </div>

              {/* Attached Pre-Uploaded Resume Banner */}
              {candidateResume ? (
                <div className="rounded-xl js-alert-success p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg js-btn-success shrink-0">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold js-text-primary">{candidateResume.fileName}</span>
                        <span className="rounded-md js-badge-success text-[10px] font-bold px-1.5 py-0.5">
                          Pre-Uploaded
                        </span>
                      </div>
                      <p className="text-[11px] js-text-muted">
                        {candidateResume.fullName} • {candidateResume.email} • {candidateResume.fileSize}
                      </p>
                    </div>
                  </div>

                  {onOpenResumeVault && (
                    <button
                      type="button"
                      onClick={onOpenResumeVault}
                      className="text-xs font-semibold js-text-success hover:underline shrink-0"
                    >
                      Change Resume
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-xl js-alert-warning p-3.5 text-xs space-y-1">
                  <div className="font-semibold js-text-warning flex items-center gap-1.5">
                    <Upload className="h-4 w-4 shrink-0" />
                    <span>No Pre-Uploaded Resume Found</span>
                  </div>
                  <p className="text-[11px] js-text-secondary">
                    Fill in your details below and your application package will be auto-generated and safely submitted to {company.name}.
                  </p>
                </div>
              )}

              {/* Candidate Contact Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold js-text-secondary mb-1">Applicant Full Name *</label>
                  <input
                    type="text"
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    required
                    className="w-full rounded-lg js-input px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold js-text-secondary mb-1">Direct Email Address *</label>
                  <input
                    type="email"
                    value={candidateEmail}
                    onChange={(e) => setCandidateEmail(e.target.value)}
                    placeholder="e.g. rahul@example.com"
                    required
                    className="w-full rounded-lg js-input px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold js-text-secondary mb-1">Contact Phone</label>
                  <input
                    type="tel"
                    value={candidatePhone}
                    onChange={(e) => setCandidatePhone(e.target.value)}
                    placeholder="+91 98450 12345"
                    className="w-full rounded-lg js-input px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold js-text-secondary mb-1">Zero-Fee Verification Protection</label>
                  <div className="flex items-center gap-1.5 h-8 px-3 rounded-lg js-badge-success text-[11px] font-medium">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    <span>Guaranteed Free Official Submission</span>
                  </div>
                </div>
              </div>

              {/* Cover Note */}
              <div>
                <label className="block font-semibold js-text-secondary mb-1">
                  Optional Note to {company.name} Talent Acquisition Team
                </label>
                <textarea
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  rows={3}
                  placeholder="Hi TA Team, I am submitting my verified application for this opening. I am interested in contributing my expertise in software engineering and cloud systems..."
                  className="w-full rounded-lg js-textarea px-3 py-2 text-xs"
                />
              </div>

              {/* Explicit Candidate Consent Checkbox */}
              <label className="flex items-start gap-2.5 p-3.5 rounded-xl js-alert-success cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[var(--success-color)]"
                  required
                />
                <span className="text-xs js-text-primary leading-relaxed">
                  <strong>Consent Confirmation:</strong> I authorize JobShield to send my stored resume and contact details directly to <strong>{company.name}</strong>&rsquo;s verified talent acquisition team ({destinationEmail}) for <strong>{targetJobTitle}</strong>.
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t js-divider">
                <div className="text-[11px] js-text-muted flex items-center gap-1">
                  <Lock className="h-3 w-3 shrink-0" /> Sent over authenticated JobShield consent relay
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg js-btn-neutral px-4 py-2 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !consentChecked}
                    className="inline-flex items-center gap-1.5 rounded-lg js-btn-success px-5 py-2 font-semibold shadow-sm"
                  >
                    {isSubmitting ? (
                      <span>Dispatching...</span>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        <span>Send Resume Directly to Recruiter</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
