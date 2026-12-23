import React, { useState } from "react";
import { VerifiedCompanyProfile, RecruiterCheckResult, ApprovedJobListing } from "../types";
import { DirectApplyModal } from "./DirectApplyModal";
import {
  Building2,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Briefcase,
  Users,
  X,
  Search,
  Plus,
  ShieldAlert,
  Send,
  Lock,
  ArrowRight,
} from "lucide-react";

interface Props {
  company: VerifiedCompanyProfile;
  onClose: () => void;
  onUpdateCompany?: (updated: VerifiedCompanyProfile) => void;
  onOpenAuthModal?: () => void;
}

export const CompanyDetailModal: React.FC<Props> = ({
  company,
  onClose,
  onUpdateCompany,
  onOpenAuthModal,
}) => {
  const [activeTab, setActiveTab] = useState<"checker" | "jobs" | "partners" | "alerts" | "about">("checker");
  const [selectedJobForApply, setSelectedJobForApply] = useState<ApprovedJobListing | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);

  // Recruiter Checker State
  const [recruiterInput, setRecruiterInput] = useState("");
  const [reqIdInput, setReqIdInput] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<RecruiterCheckResult | null>(null);

  // Add Job State
  const [showAddJob, setShowAddJob] = useState(false);
  const [newJobTitle, setNewJobTitle] = useState("");
  const [newJobReqId, setNewJobReqId] = useState("");
  const [newJobLocation, setNewJobLocation] = useState("India / Remote");
  const [newJobDept] = useState("Technology");
  const [newJobExp] = useState("1-4 Years");
  const [newJobUrl] = useState("");
  const [isSavingJob, setIsSavingJob] = useState(false);

  // Add Partner State
  const [showAddPartner, setShowAddPartner] = useState(false);
  const [newPartnerName, setNewPartnerName] = useState("");
  const [newPartnerDomain, setNewPartnerDomain] = useState("");
  const [newPartnerType, setNewPartnerType] = useState<"STAFFING_AGENCY" | "CAMPUS_PARTNER" | "EXECUTIVE_SEARCH">("STAFFING_AGENCY");
  const [isSavingPartner, setIsSavingPartner] = useState(false);

  const handleCheckRecruiter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recruiterInput.trim() && !reqIdInput.trim()) return;

    setIsChecking(true);
    setCheckResult(null);

    try {
      const res = await fetch("/api/companies/verify-recruiter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId: company.id,
          recruiterContact: recruiterInput.trim(),
          requisitionId: reqIdInput.trim(),
        }),
      });
      const data = await res.json();
      if (data.success && data.result) {
        setCheckResult(data.result);
      }
    } catch (err) {
      console.error("Error verifying recruiter:", err);
    } finally {
      setIsChecking(false);
    }
  };

  const handleQuickTestExample = (sampleEmail: string, sampleReq?: string) => {
    setRecruiterInput(sampleEmail);
    if (sampleReq) setReqIdInput(sampleReq);
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJobTitle.trim()) return;

    setIsSavingJob(true);
    try {
      const res = await fetch(`/api/companies/${company.id}/add-job`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newJobTitle.trim(),
          reqId: newJobReqId.trim() || `${company.logoText}-REQ-${Math.floor(1000 + Math.random() * 9000)}`,
          department: newJobDept.trim(),
          location: newJobLocation.trim(),
          experienceLevel: newJobExp.trim(),
          verifiedApplicationUrl: newJobUrl.trim() || company.officialCareersUrl,
        }),
      });
      const data = await res.json();
      if (data.success && data.company && onUpdateCompany) {
        onUpdateCompany(data.company);
        setShowAddJob(false);
        setNewJobTitle("");
        setNewJobReqId("");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingJob(false);
    }
  };

  const handleSavePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartnerName.trim() || !newPartnerDomain.trim()) return;

    setIsSavingPartner(true);
    try {
      const res = await fetch(`/api/companies/${company.id}/add-partner`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newPartnerName.trim(),
          type: newPartnerType,
          authorizedEmailDomain: newPartnerDomain.trim(),
          validUntil: "2027-12-31",
        }),
      });
      const data = await res.json();
      if (data.success && data.company && onUpdateCompany) {
        onUpdateCompany(data.company);
        setShowAddPartner(false);
        setNewPartnerName("");
        setNewPartnerDomain("");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingPartner(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 js-modal-backdrop animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl js-modal-panel rounded-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-5 js-modal-header flex items-start justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center font-extrabold text-lg shadow-sm shrink-0"
              style={{
                background: "linear-gradient(135deg, var(--primary-color), var(--secondary-color))",
                color: "var(--button-text)",
              }}
            >
              {company.logoText}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold js-text-primary tracking-tight">
                  {company.name}
                </h2>
                <span className="px-2.5 py-0.5 rounded-md js-badge-success text-xs font-semibold flex items-center space-x-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verified Recruitment Profile</span>
                </span>
                {company.trustBadgeId && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono js-badge-neutral">
                    Badge: {company.trustBadgeId}
                  </span>
                )}
              </div>
              <p className="text-xs js-text-muted mt-1 flex flex-wrap items-center gap-2.5">
                <span>{company.industry}</span>
                <span>•</span>
                <span>HQ: {company.headquarters}</span>
                <span>•</span>
                <span className="js-text-success font-semibold">₹0 Candidate Fee Guarantee</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 js-btn-ghost rounded-lg shrink-0"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-5 py-2 border-b js-divider js-card-secondary flex gap-1.5 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setActiveTab("checker")}
            className={`py-2 px-3 rounded-lg flex items-center space-x-1.5 whitespace-nowrap ${
              activeTab === "checker" ? "js-nav-item-active" : "js-nav-item"
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Verify Recruiter / Job ID</span>
          </button>

          <button
            onClick={() => setActiveTab("jobs")}
            className={`py-2 px-3 rounded-lg flex items-center space-x-1.5 whitespace-nowrap ${
              activeTab === "jobs" ? "js-nav-item-active" : "js-nav-item"
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Approved Requisitions ({company.approvedJobListings?.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab("partners")}
            className={`py-2 px-3 rounded-lg flex items-center space-x-1.5 whitespace-nowrap ${
              activeTab === "partners" ? "js-nav-item-active" : "js-nav-item"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Authorized Agencies ({company.authorizedPartners?.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab("alerts")}
            className={`py-2 px-3 rounded-lg flex items-center space-x-1.5 whitespace-nowrap ${
              activeTab === "alerts" ? "js-nav-item-active" : "js-nav-item"
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 js-text-warning" />
            <span>Fraud Alerts ({company.fraudAlertsIssued?.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab("about")}
            className={`py-2 px-3 rounded-lg flex items-center space-x-1.5 whitespace-nowrap ${
              activeTab === "about" ? "js-nav-item-active" : "js-nav-item"
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Anti-Fraud Mandate</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* TAB 1: RECRUITER & REQUISITION CHECKER */}
          {activeTab === "checker" && (
            <div className="space-y-6">
              {/* Context Banner */}
              <div className="p-4 rounded-xl js-alert-primary flex items-start space-x-3">
                <div className="p-2 rounded-lg js-btn-primary shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold js-text-primary">
                    Live Impersonation & Recruiter Cross-Check for {company.name}
                  </h4>
                  <p className="text-xs js-text-secondary mt-1 leading-relaxed">
                    Test any email address, WhatsApp number, or Job Requisition ID claiming to represent {company.name}.
                    Our system verifies directly against {company.name}&rsquo;s authorized domain registry and certified staffing partners.
                  </p>
                </div>
              </div>

              {/* Interactive Form */}
              <form onSubmit={handleCheckRecruiter} className="p-5 js-surface-inset rounded-2xl space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold js-text-secondary mb-1">
                      Recruiter Email or Contact *
                    </label>
                    <input
                      type="text"
                      value={recruiterInput}
                      onChange={(e) => setRecruiterInput(e.target.value)}
                      placeholder="e.g. hr-tcs-careers@gmail.com or ananya.sharma@tcs.com"
                      className="w-full js-input rounded-xl px-3.5 py-2.5 text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold js-text-secondary mb-1">
                      Job Requisition ID / Role (Optional)
                    </label>
                    <input
                      type="text"
                      value={reqIdInput}
                      onChange={(e) => setReqIdInput(e.target.value)}
                      placeholder="e.g. TCS-REQ-2026-8941"
                      className="w-full js-input rounded-xl px-3.5 py-2.5 text-xs font-mono"
                    />
                  </div>
                </div>

                {/* Quick Test Presets */}
                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] js-text-muted">
                  <span className="font-semibold js-text-secondary">Quick Test Examples:</span>
                  <button
                    type="button"
                    onClick={() => handleQuickTestExample("careers.tcs.desk@gmail.com", "FAKE-JOB-999")}
                    className="px-2.5 py-1 rounded-md js-badge-danger font-semibold transition-opacity hover:opacity-90"
                  >
                    Test Fake Gmail Impersonator
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickTestExample(`careers@${company.officialDomain}`, company.approvedJobListings?.[0]?.reqId)}
                    className="px-2.5 py-1 rounded-md js-badge-success font-semibold transition-opacity hover:opacity-90"
                  >
                    Test Official Company Email
                  </button>
                  {company.authorizedPartners?.[0] && (
                    <button
                      type="button"
                      onClick={() => handleQuickTestExample(`hiring${company.authorizedPartners[0].authorizedEmailDomain}`)}
                      className="px-2.5 py-1 rounded-md js-badge-cyan font-semibold transition-opacity hover:opacity-90"
                    >
                      Test Authorized Agency Partner
                    </button>
                  )}
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={isChecking || (!recruiterInput.trim() && !reqIdInput.trim())}
                    className="px-5 py-2.5 js-btn-primary font-bold rounded-xl text-xs shadow-sm flex items-center space-x-2"
                  >
                    <Search className="w-4 h-4" />
                    <span>{isChecking ? "Checking Official Rosters..." : "Verify Recruiter Authenticity"}</span>
                  </button>
                </div>
              </form>

              {/* Check Result Display */}
              {checkResult && (
                <div
                  className={`p-5 rounded-2xl transition-all animate-fadeIn ${
                    checkResult.isAuthorized ? "js-alert-success" : "js-alert-danger"
                  }`}
                >
                  <div className="flex items-start space-x-3.5">
                    <div
                      className={`p-2.5 rounded-xl shrink-0 ${
                        checkResult.isAuthorized ? "js-btn-success" : "js-btn-danger"
                      }`}
                    >
                      {checkResult.isAuthorized ? <CheckCircle2 className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
                    </div>

                    <div className="space-y-2.5 flex-1">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider font-mono ${
                              checkResult.isAuthorized ? "js-badge-success" : "js-badge-danger"
                            }`}
                          >
                            {checkResult.matchType}
                          </span>
                          <span className="text-xs js-text-muted font-mono">
                            Checked: {checkResult.checkedContact}
                          </span>
                        </div>
                        <h4 className="text-sm sm:text-base font-bold js-text-primary mt-1.5">
                          {checkResult.statusMessage}
                        </h4>
                      </div>

                      <p className="text-xs js-text-secondary leading-relaxed">
                        {checkResult.guidance}
                      </p>

                      {/* Authorized Domains Reference */}
                      <div className="p-3 js-card rounded-xl text-xs space-y-1.5">
                        <span className="font-semibold js-text-primary block">
                          {company.name} Authorized Email Domains:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {checkResult.authorizedEmailDomains.map((d) => (
                            <span key={d} className="px-2 py-0.5 rounded-md js-badge-cyan font-mono text-[11px] font-semibold">
                              {d}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Job Requisition Match */}
                      {checkResult.approvedRequisitionMatch ? (
                        <div className="p-3 js-alert-success rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <span className="font-bold js-text-primary block">
                              Active Requisition Matched: {checkResult.approvedRequisitionMatch.title}
                            </span>
                            <span className="text-[11px] js-text-success font-mono">
                              Req ID: {checkResult.approvedRequisitionMatch.reqId} • {checkResult.approvedRequisitionMatch.location}
                            </span>
                          </div>
                          <a
                            href={checkResult.approvedRequisitionMatch.verifiedApplicationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 js-btn-success rounded-lg text-xs font-semibold flex items-center space-x-1 shrink-0"
                          >
                            <span>View Requisition</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      ) : reqIdInput && (
                        <div className="p-3 js-alert-warning rounded-xl text-xs js-text-warning font-medium">
                          Job Requisition ID &ldquo;{reqIdInput}&rdquo; is not listed in {company.name}&rsquo;s active opening registry.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: APPROVED JOB LISTINGS */}
          {activeTab === "jobs" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold js-text-primary">
                    Approved Active Job Requisitions ({company.approvedJobListings?.length || 0})
                  </h3>
                  <p className="text-xs js-text-muted">
                    Directly verified career requisitions authenticated by {company.name}&rsquo;s Talent Acquisition team.
                  </p>
                </div>

                <button
                  onClick={() => setShowAddJob(!showAddJob)}
                  className="px-3 py-1.5 js-btn-secondary rounded-xl text-xs font-semibold flex items-center space-x-1.5 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Post Requisition</span>
                </button>
              </div>

              {/* Add Job Inline Form */}
              {showAddJob && (
                <form onSubmit={handleSaveJob} className="p-4 js-alert-primary rounded-2xl space-y-3">
                  <h4 className="text-xs font-bold js-text-brand uppercase tracking-wider">
                    Add Verified Job Requisition
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="js-text-secondary font-semibold block mb-1">Job Title *</label>
                      <input
                        type="text"
                        value={newJobTitle}
                        onChange={(e) => setNewJobTitle(e.target.value)}
                        placeholder="e.g. Lead React Developer"
                        className="w-full js-input rounded-lg p-2"
                        required
                      />
                    </div>
                    <div>
                      <label className="js-text-secondary font-semibold block mb-1">Requisition ID</label>
                      <input
                        type="text"
                        value={newJobReqId}
                        onChange={(e) => setNewJobReqId(e.target.value)}
                        placeholder="e.g. TCS-REQ-9901"
                        className="w-full js-input rounded-lg p-2 font-mono"
                      />
                    </div>
                    <div>
                      <label className="js-text-secondary font-semibold block mb-1">Location</label>
                      <input
                        type="text"
                        value={newJobLocation}
                        onChange={(e) => setNewJobLocation(e.target.value)}
                        placeholder="Bengaluru / Remote"
                        className="w-full js-input rounded-lg p-2"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end space-x-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddJob(false)}
                      className="px-3 py-1.5 js-btn-ghost rounded-lg text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingJob}
                      className="px-4 py-1.5 js-btn-primary font-bold rounded-lg text-xs"
                    >
                      {isSavingJob ? "Publishing..." : "Publish Requisition"}
                    </button>
                  </div>
                </form>
              )}

              {/* Jobs List */}
              <div className="space-y-3">
                {company.approvedJobListings?.map((job) => (
                  <div
                    key={job.id}
                    className="p-4 js-surface-inset rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold js-badge-primary">
                          {job.reqId}
                        </span>
                        <span className="text-[10px] js-text-success font-semibold uppercase">
                          • {job.status.replace("_", " ")}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold js-text-primary mt-1">
                        {job.title}
                      </h4>
                      <p className="text-xs js-text-muted mt-0.5">
                        {job.department} • {job.location} • Exp: {job.experienceLevel}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedJobForApply(job);
                          setIsApplyModalOpen(true);
                        }}
                        className="px-3.5 py-2 js-btn-success rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>1-Click Apply</span>
                      </button>

                      <a
                        href={job.verifiedApplicationUrl || company.officialCareersUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 js-btn-neutral rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 shrink-0"
                      >
                        <span>Official Portal</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}

                {(!company.approvedJobListings || company.approvedJobListings.length === 0) && (
                  <div className="p-8 text-center js-surface-inset rounded-2xl js-text-muted text-xs">
                    No active job requisitions listed yet.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: AUTHORIZED STAFFING PARTNERS */}
          {activeTab === "partners" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold js-text-primary">
                    Authorized Recruitment Partners ({company.authorizedPartners?.length || 0})
                  </h3>
                  <p className="text-xs js-text-muted">
                    Third-party executive search &amp; staffing firms authorized to scout candidates for {company.name}.
                  </p>
                </div>

                <button
                  onClick={() => setShowAddPartner(!showAddPartner)}
                  className="px-3 py-1.5 js-btn-secondary rounded-xl text-xs font-semibold flex items-center space-x-1.5 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Authorize Agency</span>
                </button>
              </div>

              {/* Add Partner Inline Form */}
              {showAddPartner && (
                <form onSubmit={handleSavePartner} className="p-4 js-alert-success rounded-2xl space-y-3">
                  <h4 className="text-xs font-bold js-text-success uppercase tracking-wider">
                    Add Authorized Staffing Partner
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="js-text-secondary font-semibold block mb-1">Agency Name *</label>
                      <input
                        type="text"
                        value={newPartnerName}
                        onChange={(e) => setNewPartnerName(e.target.value)}
                        placeholder="e.g. Randstad India"
                        className="w-full js-input rounded-lg p-2"
                        required
                      />
                    </div>
                    <div>
                      <label className="js-text-secondary font-semibold block mb-1">Authorized Email Domain *</label>
                      <input
                        type="text"
                        value={newPartnerDomain}
                        onChange={(e) => setNewPartnerDomain(e.target.value)}
                        placeholder="@randstad.in"
                        className="w-full js-input rounded-lg p-2 font-mono"
                        required
                      />
                    </div>
                    <div>
                      <label className="js-text-secondary font-semibold block mb-1">Partner Type</label>
                      <select
                        value={newPartnerType}
                        onChange={(e) => setNewPartnerType(e.target.value as "STAFFING_AGENCY" | "CAMPUS_PARTNER" | "EXECUTIVE_SEARCH")}
                        className="w-full js-select rounded-lg p-2"
                      >
                        <option value="STAFFING_AGENCY">Staffing Agency</option>
                        <option value="CAMPUS_PARTNER">Campus Partner</option>
                        <option value="EXECUTIVE_SEARCH">Executive Search</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddPartner(false)}
                      className="px-3 py-1.5 js-btn-ghost rounded-lg text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingPartner}
                      className="px-4 py-1.5 js-btn-success font-bold rounded-lg text-xs"
                    >
                      {isSavingPartner ? "Saving..." : "Authorize Agency"}
                    </button>
                  </div>
                </form>
              )}

              {/* Partners Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {company.authorizedPartners?.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 js-surface-inset rounded-xl space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <CheckCircle2 className="w-4 h-4 js-text-success" />
                          <h4 className="text-sm font-bold js-text-primary">{p.name}</h4>
                        </div>
                        <span className="text-[10px] js-text-muted uppercase font-mono">
                          {p.type.replace("_", " ")}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-md js-badge-success font-mono text-[10px] font-semibold">
                        {p.authorizedEmailDomain}
                      </span>
                    </div>
                    <p className="text-xs js-text-muted">
                      Authorized until: <span className="js-text-secondary font-medium font-mono">{p.validUntil}</span>
                    </p>
                  </div>
                ))}

                {(!company.authorizedPartners || company.authorizedPartners.length === 0) && (
                  <div className="col-span-2 p-8 text-center js-surface-inset rounded-2xl js-text-muted text-xs">
                    {company.name} conducts all recruitment internally and has no external staffing partners listed.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: FRAUD WARNINGS ISSUED BY COMPANY */}
          {activeTab === "alerts" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold js-text-primary flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 js-text-warning" />
                  <span>Official Fraud Advisories &amp; Impersonation Warnings</span>
                </h3>
                <p className="text-xs js-text-muted">
                  Known scam patterns currently targeting job seekers using {company.name}&rsquo;s brand identity.
                </p>
              </div>

              <div className="space-y-3">
                {company.fraudAlertsIssued?.map((alert) => (
                  <div
                    key={alert.id}
                    className="p-4 js-alert-warning rounded-xl space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-bold js-text-warning font-mono uppercase">
                        Advisory: {alert.impersonatorPattern}
                      </span>
                      <span className="text-[10px] js-text-muted font-mono">{alert.date}</span>
                    </div>
                    <p className="text-xs js-text-secondary leading-relaxed">
                      {alert.warningText}
                    </p>
                  </div>
                ))}

                {(!company.fraudAlertsIssued || company.fraudAlertsIssued.length === 0) && (
                  <div className="p-8 text-center js-surface-inset rounded-2xl js-text-muted text-xs">
                    No active threat advisories currently reported for {company.name}.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: ABOUT & ANTI-FRAUD MANDATE */}
          {activeTab === "about" && (
            <div className="space-y-5 text-xs js-text-secondary leading-relaxed">
              {/* Anti-fraud statement */}
              <div className="p-4 js-surface-inset rounded-xl space-y-2">
                <h4 className="text-xs font-bold js-text-brand uppercase tracking-wider">
                  Official Corporate Anti-Fraud Policy
                </h4>
                <p className="js-text-primary text-sm italic">
                  &ldquo;{company.officialAntiFraudStatement}&rdquo;
                </p>
              </div>

              {/* Official digital footprint */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 js-surface-inset rounded-xl space-y-1">
                  <span className="js-text-muted block text-[11px]">Official Corporate Website</span>
                  <a
                    href={company.officialWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="js-text-cyan hover:underline font-medium flex items-center space-x-1"
                  >
                    <span>{company.officialWebsite}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="p-3.5 js-surface-inset rounded-xl space-y-1">
                  <span className="js-text-muted block text-[11px]">Official Careers Portal</span>
                  <a
                    href={company.officialCareersUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="js-text-success hover:underline font-medium flex items-center space-x-1"
                  >
                    <span>{company.officialCareersUrl}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="p-3.5 js-surface-inset rounded-xl space-y-1">
                  <span className="js-text-muted block text-[11px]">General Recruitment Contact</span>
                  <span className="js-text-primary font-mono font-medium">{company.officialRecruitmentContact}</span>
                </div>

                <div className="p-3.5 js-surface-inset rounded-xl space-y-1">
                  <span className="js-text-muted block text-[11px]">Impersonation Grievance Cell</span>
                  <span className="js-text-danger font-mono font-medium">
                    {company.officialGrievanceEmail || `fraud.alert@${company.officialDomain}`}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 js-modal-footer flex items-center justify-between text-xs js-text-muted gap-3">
          <div className="flex items-center space-x-2">
            <Lock className="w-3.5 h-3.5 js-text-success" />
            <span>JobShield Dual-Sided Protection Active</span>
          </div>

          <a
            href={company.officialCareersUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 js-btn-primary font-bold rounded-xl flex items-center space-x-1.5 shrink-0"
          >
            <span>Visit {company.name} Careers</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Direct Apply Modal */}
      <DirectApplyModal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        company={company}
        job={selectedJobForApply}
        onOpenAuthModal={onOpenAuthModal}
      />
    </div>
  );
};
