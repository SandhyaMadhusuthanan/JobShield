import React, { useState, useEffect, useRef } from "react";
import {
  FileText,
  Upload,
  CheckCircle2,
  Trash2,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  Mail,
  Phone,
  Briefcase,
  Award,
  Clock,
  FileCheck,
  Lock,
  X,
} from "lucide-react";
import { CandidateResume, JobApplicationSubmission } from "../types";
import {
  loadResumeFromFirestore,
  saveResumeToFirestore,
  deleteResumeFromFirestore,
  loadUserApplicationsFromFirestore,
} from "../services/firestoreService";
import { useAuth } from "../context/AuthContext";

interface ResumeVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCompanyToApply?: (companyId: string) => void;
  onOpenAuthModal?: () => void;
}

export const ResumeVaultModal: React.FC<ResumeVaultModalProps> = ({
  isOpen,
  onClose,
  onOpenAuthModal,
}) => {
  const { user, userProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<"resume" | "history">("resume");
  const [resume, setResume] = useState<CandidateResume | null>(null);
  const [applications, setApplications] = useState<JobApplicationSubmission[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [consentDirectApply, setConsentDirectApply] = useState(true);
  const [consentShareVerifiedOnly, setConsentShareVerifiedOnly] = useState(true);

  // Form states
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [titleOrDomain, setTitleOrDomain] = useState("");
  const [experienceYears, setExperienceYears] = useState("");
  const [skillsInput, setSkillsInput] = useState("");
  const [summary, setSummary] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && user) {
      refreshData();
    } else if (isOpen && !user) {
      setResume(null);
      setApplications([]);
    }
  }, [isOpen, user?.uid]);

  const refreshData = async () => {
    if (!user) return;
    try {
      const [vaultRecord, loadedApps] = await Promise.all([
        loadResumeFromFirestore(user.uid),
        loadUserApplicationsFromFirestore(user.uid),
      ]);
      setApplications(loadedApps);

      if (vaultRecord) {
        const loadedResume = vaultRecord.resume;
        setResume(loadedResume);
        setConsentDirectApply(vaultRecord.consentDirectApply);
        setConsentShareVerifiedOnly(vaultRecord.consentShareVerifiedOnly);
        setFullName(loadedResume.fullName);
        setEmail(loadedResume.email);
        setPhone(loadedResume.phone);
        setTitleOrDomain(loadedResume.titleOrDomain);
        setExperienceYears(loadedResume.experienceYears || "");
        setSkillsInput(loadedResume.skills?.join(", ") || "");
        setSummary(loadedResume.summary || "");
        setLinkedinUrl(loadedResume.linkedinUrl || "");
        setPortfolioUrl(loadedResume.portfolioUrl || "");
      } else {
        setResume(null);
        setFullName(userProfile?.name || user.displayName || "");
        setEmail(userProfile?.email || user.email || "");
      }
    } catch (err) {
      console.error("Failed to load Resume Vault from Firestore:", err);
    }
  };

  if (!isOpen) return null;

  const handleFileUpload = async (file: File) => {
    if (!file) return;
    if (!user) {
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }

    const fileSizeFormatted = `${Math.round(file.size / 1024)} KB`;
    const newResume: CandidateResume = {
      id: user.uid,
      fullName: fullName || userProfile?.name || user.displayName || "Candidate Name",
      email: email || userProfile?.email || user.email || "candidate@example.com",
      phone: phone || "+91 98000 00000",
      titleOrDomain: titleOrDomain || "Software Engineer / Professional",
      experienceYears: experienceYears || "2 Years",
      skills: skillsInput ? skillsInput.split(",").map((s) => s.trim()).filter(Boolean) : ["React", "TypeScript", "Python"],
      fileName: file.name,
      fileSize: fileSizeFormatted,
      fileType: file.type || "application/pdf",
      uploadedAt: new Date().toISOString(),
      summary: summary || "Pre-uploaded candidate resume for instant 1-click verification & direct application dispatch.",
      linkedinUrl,
      portfolioUrl,
    };

    await saveResumeToFirestore(user.uid, newResume, consentDirectApply, consentShareVerifiedOnly);
    setResume(newResume);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    if (!fullName.trim() || !email.trim()) return;

    const skills = skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const updated: CandidateResume = {
      id: user.uid,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      titleOrDomain: titleOrDomain.trim() || "Technology Professional",
      experienceYears: experienceYears.trim(),
      skills: skills.length ? skills : ["Problem Solving", "Communication"],
      fileName: resume?.fileName || `${fullName.replace(/\s+/g, "_")}_Resume.pdf`,
      fileSize: resume?.fileSize || "142 KB",
      fileType: resume?.fileType || "application/pdf",
      uploadedAt: resume?.uploadedAt || new Date().toISOString(),
      summary: summary.trim(),
      linkedinUrl: linkedinUrl.trim(),
      portfolioUrl: portfolioUrl.trim(),
    };

    await saveResumeToFirestore(user.uid, updated, consentDirectApply, consentShareVerifiedOnly);
    setResume(updated);
    setIsEditing(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleToggleConsent = async (field: "direct" | "verifiedOnly", val: boolean) => {
    const nextDirect = field === "direct" ? val : consentDirectApply;
    const nextVerifiedOnly = field === "verifiedOnly" ? val : consentShareVerifiedOnly;
    setConsentDirectApply(nextDirect);
    setConsentShareVerifiedOnly(nextVerifiedOnly);
    if (user && resume) {
      await saveResumeToFirestore(user.uid, resume, nextDirect, nextVerifiedOnly);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    }
  };

  const handleDeleteResume = async () => {
    if (!user) return;
    await deleteResumeFromFirestore(user.uid);
    setResume(null);
  };

  return (
    <div
      id="resume-vault-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center js-modal-backdrop p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="resume-vault-modal-container"
        className="w-full max-w-3xl rounded-2xl js-modal-panel overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-5 js-modal-header flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl shadow-sm shrink-0"
              style={{
                background: "linear-gradient(135deg, var(--primary-color), var(--accent-color))",
                color: "var(--button-text)",
              }}
            >
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold tracking-tight js-text-primary">
                  Candidate Resume Vault
                </h2>
                <span className="inline-flex items-center gap-1 rounded-md js-badge-success px-2.5 py-0.5 text-xs font-semibold">
                  <ShieldCheck className="h-3.5 w-3.5" /> 100% Anti-Fraud Safe
                </span>
              </div>
              <p className="text-xs js-text-muted mt-0.5">
                Pre-upload your resume once. 1-Click apply directly to verified HR mailboxes with zero intermediary fee risk.
              </p>
            </div>
          </div>
          <button
            id="close-resume-vault-btn"
            onClick={onClose}
            className="rounded-lg p-2 js-btn-ghost shrink-0"
            aria-label="Close resume vault"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b js-divider js-card-secondary px-6 py-2 gap-2">
          <button
            id="tab-my-resume-btn"
            onClick={() => setActiveTab("resume")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold ${
              activeTab === "resume" ? "js-nav-item-active" : "js-nav-item"
            }`}
          >
            <FileCheck className="h-4 w-4" />
            <span>My Pre-Uploaded Resume</span>
            {resume && (
              <span className="ml-1 rounded-md js-badge-success px-2 py-0.5 text-[11px] font-bold">
                Active
              </span>
            )}
          </button>
          <button
            id="tab-applications-history-btn"
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold ${
              activeTab === "history" ? "js-nav-item-active" : "js-nav-item"
            }`}
          >
            <Send className="h-4 w-4" />
            <span>Dispatched Applications</span>
            <span className="ml-1 rounded-md js-badge-neutral px-2 py-0.5 text-[11px] font-bold font-mono tabular-nums">
              {applications.length}
            </span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {!user && (
            <div className="rounded-xl js-alert-primary p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs js-text-primary">
                <Lock className="h-4 w-4 js-text-brand shrink-0" />
                <span>Sign in with your Candidate account to store your resume &amp; consent preferences securely in Firestore.</span>
              </div>
              {onOpenAuthModal && (
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="px-3.5 py-1.5 rounded-lg js-btn-primary text-xs font-bold shrink-0"
                >
                  Sign In Now
                </button>
              )}
            </div>
          )}

          {saveSuccess && (
            <div className="flex items-center gap-2 rounded-xl js-alert-success px-4 py-3 text-sm js-text-success font-medium">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>Candidate profile, consent flags &amp; resume metadata saved to Firestore!</span>
            </div>
          )}

          {activeTab === "resume" ? (
            <div className="space-y-6">
              {/* Active Stored Resume Card */}
              {resume ? (
                <div className="rounded-xl js-alert-success p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b js-divider">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl js-btn-success shadow-sm shrink-0">
                        <FileText className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold js-text-primary">{resume.fileName}</h3>
                          <span className="rounded-md js-badge-success text-[11px] font-bold px-2 py-0.5 font-mono">
                            {resume.fileSize}
                          </span>
                        </div>
                        <p className="text-xs js-text-muted flex items-center gap-1.5 mt-0.5">
                          <Clock className="h-3.5 w-3.5" />
                          <span>
                            Pre-uploaded on {new Date(resume.uploadedAt).toLocaleDateString()} • Direct Verified Recruiter Dispatch Ready
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        id="replace-resume-file-btn"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg js-btn-neutral px-3 py-1.5 text-xs font-semibold"
                      >
                        <Upload className="h-3.5 w-3.5" /> Replace File
                      </button>
                      <button
                        id="delete-resume-btn"
                        onClick={handleDeleteResume}
                        className="inline-flex items-center gap-1.5 rounded-lg js-badge-danger px-3 py-1.5 text-xs font-semibold hover:opacity-90"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>

                  {/* Summary & Candidate Profile Snapshot */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1">
                      <div className="js-text-muted font-medium flex items-center gap-1">
                        <User className="h-3.5 w-3.5" /> Candidate Name
                      </div>
                      <div className="font-semibold js-text-primary text-sm">{resume.fullName}</div>
                    </div>
                    <div className="space-y-1">
                      <div className="js-text-muted font-medium flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5" /> Candidate Email
                      </div>
                      <div className="font-semibold js-text-primary">{resume.email}</div>
                    </div>
                    <div className="space-y-1">
                      <div className="js-text-muted font-medium flex items-center gap-1">
                        <Briefcase className="h-3.5 w-3.5" /> Primary Role &amp; Experience
                      </div>
                      <div className="font-semibold js-text-primary">
                        {resume.titleOrDomain} {resume.experienceYears ? `(${resume.experienceYears})` : ""}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="js-text-muted font-medium flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5" /> Contact Phone
                      </div>
                      <div className="font-semibold js-text-primary">{resume.phone || "Not specified"}</div>
                    </div>
                  </div>

                  {resume.skills && resume.skills.length > 0 && (
                    <div className="pt-2">
                      <div className="text-xs js-text-muted font-medium mb-1.5 flex items-center gap-1">
                        <Award className="h-3.5 w-3.5" /> Tagged Competencies &amp; Skills:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {resume.skills.map((skill, idx) => (
                          <span
                            key={idx}
                            className="rounded-md js-card px-2.5 py-0.5 text-xs font-medium js-text-success"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {resume.summary && (
                    <p className="text-xs js-text-secondary js-card rounded-lg p-3 leading-relaxed italic">
                      &ldquo;{resume.summary}&rdquo;
                    </p>
                  )}
                </div>
              ) : (
                /* Drag & Drop Upload State */
                <div
                  id="resume-dropzone-area"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleFileDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-all ${
                    isDragging ? "js-alert-success scale-[0.99]" : "js-surface-inset js-divider hover:opacity-95"
                  }`}
                >
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl js-badge-success mb-3">
                    <Upload className="h-7 w-7" />
                  </div>
                  <h3 className="text-base font-bold js-text-primary mb-1">
                    Upload Your Resume in Advance
                  </h3>
                  <p className="text-xs js-text-muted max-w-md mx-auto mb-4">
                    Drag and drop your PDF or Word document here, or browse files. Pre-uploading lets you dispatch applications with 1 click to any 100% verified employer.
                  </p>
                  <span className="inline-flex items-center gap-1.5 rounded-lg js-btn-success px-4 py-2 text-xs font-semibold shadow-sm">
                    <Upload className="h-3.5 w-3.5" /> Select Resume File (PDF, DOCX)
                  </span>
                </div>
              )}

              {/* Hidden File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.doc,.txt"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileUpload(e.target.files[0]);
                  }
                }}
              />

              {/* Edit / Fill Candidate Profile Details */}
              <div className="rounded-xl js-card p-5 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b js-divider">
                  <h3 className="text-sm font-bold js-text-primary flex items-center gap-2">
                    <Sparkles className="h-4 w-4 js-text-success" />
                    <span>Applicant Verification Information</span>
                  </h3>
                  <button
                    id="toggle-edit-profile-btn"
                    onClick={() => setIsEditing(!isEditing)}
                    className="text-xs font-semibold js-text-brand hover:underline"
                  >
                    {isEditing ? "Cancel" : "Edit Profile Info"}
                  </button>
                </div>

                {isEditing ? (
                  <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold js-text-secondary mb-1">Full Legal Name *</label>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Rahul Sharma"
                          required
                          className="w-full rounded-lg js-input px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold js-text-secondary mb-1">Direct Email Address *</label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="e.g. rahul.sharma@example.com"
                          required
                          className="w-full rounded-lg js-input px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold js-text-secondary mb-1">Phone Number (WhatsApp / Calls)</label>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g. +91 98450 12345"
                          className="w-full rounded-lg js-input px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold js-text-secondary mb-1">Target Role / Domain</label>
                        <input
                          type="text"
                          value={titleOrDomain}
                          onChange={(e) => setTitleOrDomain(e.target.value)}
                          placeholder="e.g. Full Stack Developer / Fresher"
                          className="w-full rounded-lg js-input px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold js-text-secondary mb-1">Experience Level</label>
                        <input
                          type="text"
                          value={experienceYears}
                          onChange={(e) => setExperienceYears(e.target.value)}
                          placeholder="e.g. Fresher / 2 Years"
                          className="w-full rounded-lg js-input px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold js-text-secondary mb-1">Key Skills (comma separated)</label>
                        <input
                          type="text"
                          value={skillsInput}
                          onChange={(e) => setSkillsInput(e.target.value)}
                          placeholder="React, TypeScript, Node.js, SQL"
                          className="w-full rounded-lg js-input px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold js-text-secondary mb-1">Short Bio / Elevator Pitch</label>
                      <textarea
                        value={summary}
                        onChange={(e) => setSummary(e.target.value)}
                        rows={2}
                        placeholder="Brief summary of your background and achievements..."
                        className="w-full rounded-lg js-textarea px-3 py-2 text-xs"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="rounded-lg js-btn-neutral px-3 py-1.5 font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="rounded-lg js-btn-success px-4 py-1.5 font-semibold shadow-sm"
                      >
                        Save Profile Details
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-xs js-text-muted">
                    When you click <strong>&ldquo;Apply with Pre-Uploaded Resume&rdquo;</strong> on any verified company requisition, JobShield checks your explicit consent below before routing directly to the verified employer.
                  </p>
                )}

                {/* Consent Settings Toggles (Saved to Firestore resumes/{uid}) */}
                <div className="pt-3 border-t js-divider space-y-2 text-xs">
                  <div className="font-bold js-text-primary">Privacy &amp; Consent Settings</div>
                  <label className="flex items-center justify-between gap-3 p-2.5 rounded-lg js-surface-inset cursor-pointer">
                    <span className="js-text-secondary">
                      Allow Direct 1-Click Resume Dispatch (requires per-job confirmation)
                    </span>
                    <input
                      type="checkbox"
                      checked={consentDirectApply}
                      onChange={(e) => handleToggleConsent("direct", e.target.checked)}
                      className="h-4 w-4 accent-[var(--success-color)]"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-3 p-2.5 rounded-lg js-surface-inset cursor-pointer">
                    <span className="js-text-secondary">
                      Share resume strictly with Verified Official Corporate Domains only
                    </span>
                    <input
                      type="checkbox"
                      checked={consentShareVerifiedOnly}
                      onChange={(e) => handleToggleConsent("verifiedOnly", e.target.checked)}
                      className="h-4 w-4 accent-[var(--success-color)]"
                    />
                  </label>
                </div>
              </div>
            </div>
          ) : (
            /* Applications History Tab */
            <div className="space-y-4">
              {applications.length === 0 ? (
                <div className="rounded-xl border border-dashed js-divider js-surface-inset p-8 text-center">
                  <Send className="mx-auto h-8 w-8 js-text-muted mb-2" />
                  <h4 className="text-sm font-bold js-text-primary">No applications dispatched yet</h4>
                  <p className="text-xs js-text-muted max-w-sm mx-auto mt-1">
                    When you verify companies or explore the Verified Directory, use the 1-Click Apply button to send your resume directly to verified HR departments.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="rounded-xl js-card p-4 space-y-2"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold js-text-primary text-sm">{app.jobTitle}</span>
                            <span className="rounded-md js-badge-success text-[10px] font-bold px-2 py-0.5">
                              {app.companyName}
                            </span>
                          </div>
                          <p className="text-xs js-text-muted mt-0.5">
                            Destination HR:{" "}
                            <code className="js-text-success js-surface-inset px-1.5 py-0.5 rounded font-mono">
                              {app.destinationRecruiter}
                            </code>
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-md js-badge-success px-2.5 py-1 text-xs font-semibold">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Dispatched
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t js-divider text-[11px] js-text-muted">
                        <div className="flex flex-wrap items-center gap-3">
                          <span>
                            Tracking #: <strong className="js-text-primary font-mono">{app.trackingNumber}</strong>
                          </span>
                          <span>Attached: {app.resumeFileName}</span>
                        </div>
                        <span className="font-mono">{new Date(app.appliedAt).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="js-modal-footer px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs js-text-muted">
            <ShieldCheck className="h-4 w-4 js-text-success shrink-0" />
            <span>Zero-Fee Anti-Fraud Guarantee active for all direct submissions.</span>
          </div>
          <button
            id="done-resume-vault-btn"
            onClick={onClose}
            className="rounded-lg js-btn-primary px-5 py-2 text-xs font-semibold shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
