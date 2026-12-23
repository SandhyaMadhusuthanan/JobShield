import React, { useState } from "react";
import { VerifiedCompanyProfile, ApprovedJobListing, AuthorizedPartner } from "../types";
import { useAuth } from "../context/AuthContext";
import {
  Building2,
  CheckCircle2,
  ShieldCheck,
  Plus,
  Trash2,
  X,
  Sparkles,
  Award,
  Users,
  Briefcase,
  AlertTriangle,
  Lock,
  Copy,
  Check,
  RefreshCw,
} from "lucide-react";

interface Props {
  onClose: () => void;
  onSuccess: (newCompany: VerifiedCompanyProfile) => void;
  onOpenAuthModal?: () => void;
}

export const CreateEmployerProfileModal: React.FC<Props> = ({
  onClose,
  onSuccess,
  onOpenAuthModal,
}) => {
  const { user, userProfile, isAdmin, getIdToken } = useAuth();
  const isEmployerAuthorized = Boolean(
    user && (userProfile?.role === "employer" || isAdmin)
  );
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdChallenge, setCreatedChallenge] = useState<{
    employerId: string;
    verificationToken: string;
    dnsHost: string;
    dnsRecordValue: string;
    company: VerifiedCompanyProfile;
    verifiedStatus: string;
    statusMessage?: string;
  } | null>(null);
  const [isCheckingDns, setIsCheckingDns] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  // Form State
  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("Information Technology & Services");
  const [headquarters, setHeadquarters] = useState("Bengaluru, Karnataka, India");
  const [officialWebsite, setOfficialWebsite] = useState("");
  const [officialCareersUrl, setOfficialCareersUrl] = useState("");
  const [officialDomain, setOfficialDomain] = useState("");

  const [emailDomainsInput, setEmailDomainsInput] = useState("");
  const [channelsInput, setChannelsInput] = useState("Official Careers Portal, LinkedIn Verified Page");
  const [officialRecruitmentContact, setOfficialRecruitmentContact] = useState("");
  const [officialGrievanceEmail, setOfficialGrievanceEmail] = useState("");
  const [neverAsksForFees, setNeverAsksForFees] = useState(true);
  const [antiFraudStatement, setAntiFraudStatement] = useState(
    "Our company follows a merit-based hiring policy and NEVER demands payment for registration, interviews, laptops, or training materials."
  );

  // Requisitions
  const [jobListings, setJobListings] = useState<ApprovedJobListing[]>([
    {
      id: "temp-1",
      reqId: "REQ-2026-001",
      title: "Graduate Software Engineer",
      department: "Engineering",
      location: "Bengaluru / Hybrid",
      experienceLevel: "Fresher / 0-2 Years",
      verifiedApplicationUrl: "",
      postedDate: new Date().toISOString().split("T")[0],
      status: "ACTIVE_REQUISITION",
    },
  ]);

  // Partners
  const [partners, setPartners] = useState<AuthorizedPartner[]>([]);
  const [partnerName, setPartnerName] = useState("");
  const [partnerDomain, setPartnerDomain] = useState("");
  const [partnerType, setPartnerType] = useState<"STAFFING_AGENCY" | "CAMPUS_PARTNER" | "EXECUTIVE_SEARCH">("STAFFING_AGENCY");

  const handleDomainAutoFill = (domain: string) => {
    const cleanDomain = domain.replace(/^https?:\/\//, "").replace(/\/.*$/, "").toLowerCase();
    setOfficialDomain(cleanDomain);
    if (!officialWebsite) setOfficialWebsite(`https://${cleanDomain}`);
    if (!officialCareersUrl) setOfficialCareersUrl(`https://${cleanDomain}/careers`);
    if (!emailDomainsInput) setEmailDomainsInput(`@${cleanDomain}`);
    if (!officialRecruitmentContact) setOfficialRecruitmentContact(`careers@${cleanDomain}`);
    if (!officialGrievanceEmail) setOfficialGrievanceEmail(`fraud.alert@${cleanDomain}`);
  };

  const handleAddPartner = () => {
    if (!partnerName.trim() || !partnerDomain.trim()) return;
    const cleanDomain = partnerDomain.startsWith("@") ? partnerDomain : `@${partnerDomain.toLowerCase()}`;
    const newPartner: AuthorizedPartner = {
      id: `part-${Date.now()}`,
      name: partnerName.trim(),
      type: partnerType,
      authorizedEmailDomain: cleanDomain,
      validUntil: "2027-12-31",
      verificationBadge: true,
    };
    setPartners([...partners, newPartner]);
    setPartnerName("");
    setPartnerDomain("");
  };

  const handleRemovePartner = (id: string) => {
    setPartners(partners.filter((p) => p.id !== id));
  };

  const handleAddJob = () => {
    const newJob: ApprovedJobListing = {
      id: `temp-${Date.now()}`,
      reqId: `REQ-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      title: "",
      department: "Technology",
      location: "India / Remote",
      experienceLevel: "1-3 Years",
      verifiedApplicationUrl: officialCareersUrl || "",
      postedDate: new Date().toISOString().split("T")[0],
      status: "ACTIVE_REQUISITION",
    };
    setJobListings([...jobListings, newJob]);
  };

  const handleUpdateJob = (idx: number, field: keyof ApprovedJobListing, value: string) => {
    const updated = [...jobListings];
    updated[idx] = { ...updated[idx], [field]: value };
    setJobListings(updated);
  };

  const handleRemoveJob = (idx: number) => {
    setJobListings(jobListings.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    if (!isEmployerAuthorized) {
      setError("Please sign in with an Employer account to register a verified corporate profile.");
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    if (!name.trim()) {
      setError("Please enter the company name.");
      setStep(1);
      return;
    }
    if (!officialDomain.trim()) {
      setError("Please enter the official corporate domain.");
      setStep(1);
      return;
    }
    if (!neverAsksForFees) {
      setError("Employers on JobShield must uphold the Zero-Fee Candidate Guarantee.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const token = await getIdToken();
    if (!token) {
      setError("Authentication session expired. Please sign in again.");
      setIsSubmitting(false);
      return;
    }

    const emailDomains = emailDomainsInput
      .split(",")
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => (d.startsWith("@") ? d.toLowerCase() : `@${d.toLowerCase()}`));

    const channels = channelsInput
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);

    const cleanDomain = officialDomain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];

    try {
      const res = await fetch("/api/employers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          companyName: name.trim(),
          officialWebsite: officialWebsite.trim() || `https://${cleanDomain}`,
          careersUrl: officialCareersUrl.trim() || `https://${cleanDomain}/careers`,
          industry,
          headquarters,
          authorizedDomains: emailDomains.length ? emailDomains.map((d) => d.replace(/^@/, "")) : [cleanDomain],
          officialRecruitmentContact: officialRecruitmentContact.trim() || `careers@${cleanDomain}`,
          antiFraudStatement: antiFraudStatement.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to register employer profile.");
        setIsSubmitting(false);
        return;
      }

      const newProfile: VerifiedCompanyProfile = {
        id: data.employerId,
        name: name.trim(),
        logoText: name.trim().slice(0, 3).toUpperCase(),
        industry,
        headquarters,
        officialWebsite: officialWebsite.trim() || `https://${cleanDomain}`,
        officialCareersUrl: officialCareersUrl.trim() || `https://${cleanDomain}/careers`,
        officialDomain: cleanDomain,
        authorizedEmailDomains: emailDomains.length ? emailDomains : [`@${cleanDomain}`],
        authorizedChannels: channels.length ? channels : ["Official Careers Portal"],
        approvedJobListings: jobListings.filter((j) => j.title.trim()),
        authorizedPartners: partners,
        officialAntiFraudStatement: antiFraudStatement.trim(),
        neverAsksForFees: true,
        officialRecruitmentContact: officialRecruitmentContact.trim() || `careers@${cleanDomain}`,
        officialGrievanceEmail: officialGrievanceEmail.trim() || `fraud.alert@${cleanDomain}`,
        verifiedSince: new Date().toISOString().split("T")[0],
        trustBadgeId: `JS-DNS-${data.employerId.slice(-6).toUpperCase()}`,
      };

      setCreatedChallenge({
        employerId: data.employerId,
        verificationToken: data.verificationToken,
        dnsHost: data.dnsHost || cleanDomain,
        dnsRecordValue: data.dnsRecordValue,
        company: newProfile,
        verifiedStatus: data.verifiedStatus || "pending_dns_verification",
        statusMessage: "Created in Firestore! Complete DNS TXT verification or fallback corporate check below.",
      });
    } catch (err: any) {
      setError(err?.message || "Network error submitting employer profile.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRunDnsVerification = async (fallbackManual = false) => {
    if (!createdChallenge) return;
    const token = await getIdToken();
    if (!token) {
      setError("Please sign in again to verify DNS ownership.");
      return;
    }

    setIsCheckingDns(true);
    setError(null);
    try {
      const res = await fetch(`/api/employers/${encodeURIComponent(createdChallenge.employerId)}/verify-dns`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fallbackManual }),
      });
      const data = await res.json();
      if (data.ok) {
        const updatedCompany: VerifiedCompanyProfile = {
          ...createdChallenge.company,
          trustBadgeId:
            data.verifiedStatus === "verified"
              ? `JS-DNS-VERIFIED-${createdChallenge.employerId.slice(-6).toUpperCase()}`
              : createdChallenge.company.trustBadgeId,
        };
        setCreatedChallenge({
          ...createdChallenge,
          company: updatedCompany,
          verifiedStatus: data.verifiedStatus,
          statusMessage: data.message,
        });
      } else {
        setError(data.error || "DNS check could not complete.");
      }
    } catch (err: any) {
      setError(err?.message || "Verification network error.");
    } finally {
      setIsCheckingDns(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 js-modal-backdrop animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl js-modal-panel rounded-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 js-modal-header flex items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div
              className="p-2.5 rounded-xl shrink-0"
              style={{
                background: "linear-gradient(135deg, var(--primary-color), var(--cyan-color))",
                color: "var(--button-text)",
              }}
            >
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold js-text-primary tracking-tight">
                  Create Verified Employer Recruitment Profile
                </h2>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold js-badge-primary">
                  B2B Trust Network
                </span>
              </div>
              <p className="text-xs js-text-muted mt-0.5">
                Protect your corporate brand from fraudulent recruiters, fake offer letters, and unauthorized impersonation.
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

        {/* Step Progress Bar */}
        {!createdChallenge && (
          <div className="px-6 py-3 js-card-secondary border-b js-divider flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              onClick={() => setStep(1)}
              className={`flex items-center space-x-2 px-2.5 py-1 rounded-lg ${
                step === 1 ? "js-nav-item-active" : "js-nav-item"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-mono font-bold ${
                  step === 1 ? "js-btn-primary" : "js-badge-neutral"
                }`}
              >
                1
              </span>
              <span>Corporate Identity &amp; Domains</span>
            </button>

            <span className="js-text-muted hidden sm:inline">→</span>

            <button
              onClick={() => setStep(2)}
              className={`flex items-center space-x-2 px-2.5 py-1 rounded-lg ${
                step === 2 ? "js-nav-item-active" : "js-nav-item"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-mono font-bold ${
                  step === 2 ? "js-btn-primary" : "js-badge-neutral"
                }`}
              >
                2
              </span>
              <span>Approved Jobs &amp; Partners</span>
            </button>

            <span className="js-text-muted hidden sm:inline">→</span>

            <button
              onClick={() => setStep(3)}
              className={`flex items-center space-x-2 px-2.5 py-1 rounded-lg ${
                step === 3 ? "js-nav-item-active" : "js-nav-item"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-mono font-bold ${
                  step === 3 ? "js-btn-primary" : "js-badge-neutral"
                }`}
              >
                3
              </span>
              <span>Zero-Fee Mandate &amp; Seal</span>
            </button>
          </div>
        )}

        {/* Auth Role Banner */}
        {!isEmployerAuthorized && (
          <div className="mx-6 mt-4 p-3.5 rounded-xl js-alert-warning text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 js-text-primary">
              <Lock className="w-4 h-4 js-text-warning shrink-0" />
              <span>
                Employer onboarding requires signing in with an <strong>Employer</strong> role account so domain DNS checks are tied to a verified representative.
              </span>
            </div>
            {onOpenAuthModal && (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="px-3 py-1.5 rounded-lg js-btn-warning font-bold shrink-0"
              >
                Sign In as Employer
              </button>
            )}
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="mx-6 mt-4 p-3 rounded-xl js-alert-danger js-text-danger text-xs flex items-center space-x-2 font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Post-Creation Live DNS TXT Verification Challenge View */}
        {createdChallenge ? (
          <div className="p-6 overflow-y-auto flex-1 space-y-5">
            <div className="p-5 rounded-2xl js-surface-inset space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider js-text-cyan font-bold">
                    Real Domain Ownership Verification
                  </span>
                  <h3 className="text-lg font-extrabold js-text-primary mt-0.5">
                    {createdChallenge.company.name} ({createdChallenge.dnsHost})
                  </h3>
                </div>
                <span
                  className={`px-3 py-1 rounded-md text-xs font-bold ${
                    createdChallenge.verifiedStatus === "verified" ? "js-badge-success" : "js-badge-warning"
                  }`}
                >
                  {createdChallenge.verifiedStatus === "verified"
                    ? "Verified Employer"
                    : createdChallenge.verifiedStatus === "manual_review"
                    ? "Queued for Manual Review"
                    : "Pending DNS TXT"}
                </span>
              </div>

              {createdChallenge.statusMessage && (
                <div className="p-3 rounded-xl js-card text-xs js-text-secondary">
                  {createdChallenge.statusMessage}
                </div>
              )}

              <div className="space-y-2 text-xs">
                <div className="font-semibold js-text-secondary">
                  Step 1: Add this DNS TXT record to <span className="font-mono js-text-cyan">{createdChallenge.dnsHost}</span> (or verify via corporate domain email / manual review fallback):
                </div>
                <div className="p-3 rounded-xl js-card flex items-center justify-between gap-2 font-mono js-text-success">
                  <span className="truncate">{createdChallenge.dnsRecordValue}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(createdChallenge.dnsRecordValue);
                      setCopiedToken(true);
                      setTimeout(() => setCopiedToken(false), 2000);
                    }}
                    className="px-2.5 py-1 rounded-lg js-btn-neutral text-[11px] flex items-center gap-1 shrink-0"
                  >
                    {copiedToken ? <Check className="w-3.5 h-3.5 js-text-success" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedToken ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={isCheckingDns}
                  onClick={() => handleRunDnsVerification(false)}
                  className="px-4 py-2 rounded-xl js-btn-primary text-xs font-bold flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCheckingDns ? "animate-spin" : ""}`} />
                  <span>{isCheckingDns ? "Checking DNS TXT..." : "Verify DNS TXT Record Now"}</span>
                </button>

                <button
                  type="button"
                  disabled={isCheckingDns}
                  onClick={() => handleRunDnsVerification(true)}
                  className="px-4 py-2 rounded-xl js-btn-neutral text-xs font-semibold"
                >
                  Request Manual Corporate Review Fallback
                </button>

                <button
                  type="button"
                  onClick={() => onSuccess(createdChallenge.company)}
                  className="ml-auto px-5 py-2 rounded-xl js-btn-success text-xs font-bold"
                >
                  Done &amp; View in Directory
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 overflow-y-auto flex-1 space-y-6">
            {/* STEP 1: Corporate Identity & Domains */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold js-text-secondary mb-1">
                      Company Legal Name *
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Tata Consultancy Services, Google LLC, Zomato"
                      className="w-full js-input rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold js-text-secondary mb-1">
                      Industry Domain *
                    </label>
                    <select
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="w-full js-select rounded-xl px-3.5 py-2.5 text-sm"
                    >
                      <option value="Information Technology & Services">Information Technology &amp; Services</option>
                      <option value="Banking & Financial Services (BFSI)">Banking &amp; Financial Services (BFSI)</option>
                      <option value="E-Commerce & Consumer Tech">E-Commerce &amp; Consumer Tech</option>
                      <option value="Healthcare & Pharmaceuticals">Healthcare &amp; Pharmaceuticals</option>
                      <option value="Manufacturing & Automotive">Manufacturing &amp; Automotive</option>
                      <option value="Aviation, Logistics & Supply Chain">Aviation, Logistics &amp; Supply Chain</option>
                      <option value="EdTech & Education">EdTech &amp; Education</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold js-text-secondary mb-1">
                      Official Corporate Domain *
                    </label>
                    <input
                      type="text"
                      value={officialDomain}
                      onChange={(e) => handleDomainAutoFill(e.target.value)}
                      placeholder="e.g. tcs.com, google.com, amazon.jobs"
                      className="w-full js-input rounded-xl px-3.5 py-2.5 text-sm font-mono"
                    />
                    <p className="text-[11px] js-text-muted mt-1">
                      Authentic domain used to flag spoofed lookalikes (e.g. tcs-careers.org).
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold js-text-secondary mb-1">
                      Headquarters Location
                    </label>
                    <input
                      type="text"
                      value={headquarters}
                      onChange={(e) => setHeadquarters(e.target.value)}
                      placeholder="e.g. Mumbai / Bengaluru, India"
                      className="w-full js-input rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold js-text-secondary mb-1">
                      Official Website URL
                    </label>
                    <input
                      type="url"
                      value={officialWebsite}
                      onChange={(e) => setOfficialWebsite(e.target.value)}
                      placeholder="https://www.company.com"
                      className="w-full js-input rounded-xl px-3.5 py-2.5 font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold js-text-secondary mb-1">
                      Official Careers Page URL *
                    </label>
                    <input
                      type="url"
                      value={officialCareersUrl}
                      onChange={(e) => setOfficialCareersUrl(e.target.value)}
                      placeholder="https://www.company.com/careers"
                      className="w-full js-input rounded-xl px-3.5 py-2.5 font-mono text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold js-text-secondary mb-1">
                    Authorized Recruitment Email Domains (Comma-separated) *
                  </label>
                  <input
                    type="text"
                    value={emailDomainsInput}
                    onChange={(e) => setEmailDomainsInput(e.target.value)}
                    placeholder="@tcs.com, @tataconsultancy.com"
                    className="w-full js-input rounded-xl px-3.5 py-2.5 text-sm font-mono"
                  />
                  <p className="text-[11px] js-text-success mt-1">
                    When a candidate checks an offer, any email NOT ending in these domains will trigger:{" "}
                    <span className="font-semibold js-text-danger">
                      &ldquo;This recruiter is not listed as an authorized recruitment contact.&rdquo;
                    </span>
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold js-text-secondary mb-1">
                    Official Recruitment Channels
                  </label>
                  <input
                    type="text"
                    value={channelsInput}
                    onChange={(e) => setChannelsInput(e.target.value)}
                    placeholder="Official Careers Portal, LinkedIn Verified Page, Campus Placement Cell"
                    className="w-full js-input rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            )}

            {/* STEP 2: Approved Jobs & Authorized Partners */}
            {step === 2 && (
              <div className="space-y-6">
                {/* Approved Job Listings */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold js-text-primary flex items-center gap-1.5">
                        <Briefcase className="w-4 h-4 js-text-cyan" />
                        <span>Approved Active Job Requisitions</span>
                      </h3>
                      <p className="text-xs js-text-muted">
                        Candidates can verify if an incoming offer&rsquo;s Job Requisition ID matches genuine corporate openings.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddJob}
                      className="px-3 py-1.5 js-btn-secondary rounded-lg text-xs font-semibold flex items-center space-x-1 shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Job Requisition</span>
                    </button>
                  </div>

                  <div className="space-y-2.5 max-h-48 overflow-y-auto">
                    {jobListings.map((job, idx) => (
                      <div key={job.id} className="p-3 js-surface-inset rounded-xl grid grid-cols-1 sm:grid-cols-4 gap-2 items-center text-xs">
                        <div>
                          <span className="text-[10px] js-text-muted uppercase font-mono block mb-0.5">Req ID</span>
                          <input
                            type="text"
                            value={job.reqId}
                            onChange={(e) => handleUpdateJob(idx, "reqId", e.target.value)}
                            placeholder="e.g. REQ-9041"
                            className="w-full js-input rounded-lg px-2 py-1 font-mono"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-[10px] js-text-muted uppercase block mb-0.5">Role Title</span>
                          <input
                            type="text"
                            value={job.title}
                            onChange={(e) => handleUpdateJob(idx, "title", e.target.value)}
                            placeholder="e.g. Full Stack Software Engineer"
                            className="w-full js-input rounded-lg px-2 py-1"
                          />
                        </div>
                        <div className="flex items-center space-x-2 pt-3 sm:pt-4">
                          <input
                            type="text"
                            value={job.location}
                            onChange={(e) => handleUpdateJob(idx, "location", e.target.value)}
                            placeholder="Location"
                            className="w-full js-input rounded-lg px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveJob(idx)}
                            className="js-text-muted hover:js-text-danger p-1"
                            aria-label="Remove job requisition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Authorized Recruitment Partners / Staffing Agencies */}
                <div className="space-y-3 pt-4 border-t js-divider">
                  <div>
                    <h3 className="text-sm font-bold js-text-primary flex items-center gap-1.5">
                      <Users className="w-4 h-4 js-text-success" />
                      <span>Authorized Recruitment Partners &amp; Staffing Agencies</span>
                    </h3>
                    <p className="text-xs js-text-muted">
                      If external agencies (e.g. Randstad, Michael Page) recruit on your behalf, list their authorized domains so candidates aren&rsquo;t false-alarmed.
                    </p>
                  </div>

                  {/* Add Partner Form */}
                  <div className="p-3 js-surface-inset rounded-xl flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={partnerName}
                      onChange={(e) => setPartnerName(e.target.value)}
                      placeholder="Agency Name (e.g. Randstad India)"
                      className="flex-1 min-w-[140px] js-input rounded-lg px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={partnerDomain}
                      onChange={(e) => setPartnerDomain(e.target.value)}
                      placeholder="@randstad.in"
                      className="w-32 js-input rounded-lg px-2.5 py-1.5 text-xs font-mono"
                    />
                    <select
                      value={partnerType}
                      onChange={(e) => setPartnerType(e.target.value as "STAFFING_AGENCY" | "CAMPUS_PARTNER" | "EXECUTIVE_SEARCH")}
                      className="js-select rounded-lg px-2 py-1.5 text-xs"
                    >
                      <option value="STAFFING_AGENCY">Staffing Agency</option>
                      <option value="CAMPUS_PARTNER">Campus Partner</option>
                      <option value="EXECUTIVE_SEARCH">Executive Search</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleAddPartner}
                      className="px-3 py-1.5 js-btn-success rounded-lg text-xs font-semibold"
                    >
                      Add Partner
                    </button>
                  </div>

                  {/* Partners List */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {partners.map((p) => (
                      <div
                        key={p.id}
                        className="px-3 py-1.5 rounded-lg js-badge-success text-xs flex items-center space-x-2 font-medium"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{p.name} ({p.authorizedEmailDomain})</span>
                        <button
                          type="button"
                          onClick={() => handleRemovePartner(p.id)}
                          className="js-text-muted hover:js-text-danger ml-1"
                          aria-label="Remove partner"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    {partners.length === 0 && (
                      <span className="text-xs js-text-muted italic">No external staffing agencies added yet.</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Zero-Fee Mandate & Anti-Fraud Pledge */}
            {step === 3 && (
              <div className="space-y-4">
                {/* Zero Fee Guarantee Box */}
                <div className="p-4 rounded-xl js-alert-success space-y-3">
                  <div className="flex items-start space-x-3">
                    <div className="p-2 rounded-lg js-btn-success shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold js-text-primary">
                        JobShield Zero-Fee Candidate Guarantee Pledge *
                      </h4>
                      <p className="text-xs js-text-secondary mt-0.5 leading-relaxed">
                        By registering a verified profile, your company certifies that you never require applicants to pay fees for registration, aptitude tests, equipment security deposits, gate passes, or uniforms.
                      </p>
                    </div>
                  </div>

                  <label className="flex items-center space-x-2 text-xs font-semibold js-text-success cursor-pointer pt-2 border-t js-divider">
                    <input
                      type="checkbox"
                      checked={neverAsksForFees}
                      onChange={(e) => setNeverAsksForFees(e.target.checked)}
                      className="rounded accent-[var(--success-color)]"
                    />
                    <span>I confirm our organization has a 100% Zero-Fee recruitment mandate for candidates.</span>
                  </label>
                </div>

                {/* Official Anti-Fraud Statement */}
                <div>
                  <label className="block text-xs font-semibold js-text-secondary mb-1">
                    Public Anti-Fraud Statement for Candidates
                  </label>
                  <textarea
                    rows={3}
                    value={antiFraudStatement}
                    onChange={(e) => setAntiFraudStatement(e.target.value)}
                    className="w-full js-textarea rounded-xl p-3 text-xs leading-relaxed"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold js-text-secondary mb-1">
                      Official Public Recruitment Inquiry Email
                    </label>
                    <input
                      type="email"
                      value={officialRecruitmentContact}
                      onChange={(e) => setOfficialRecruitmentContact(e.target.value)}
                      placeholder="careers@company.com"
                      className="w-full js-input rounded-xl px-3.5 py-2.5 text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold js-text-secondary mb-1">
                      Fraud Reporting / Impersonation Grievance Email
                    </label>
                    <input
                      type="email"
                      value={officialGrievanceEmail}
                      onChange={(e) => setOfficialGrievanceEmail(e.target.value)}
                      placeholder="fraud.alert@company.com"
                      className="w-full js-input rounded-xl px-3.5 py-2.5 text-xs font-mono"
                    />
                  </div>
                </div>

                {/* Two-Sided Network Value Note */}
                <div className="p-3 js-surface-inset rounded-xl text-xs js-text-secondary flex items-start space-x-2.5">
                  <Sparkles className="w-4 h-4 js-text-cyan shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold js-text-primary">Two-Sided Business Protection: </span>
                    When any scammer sends WhatsApp messages or fake offer letters with your company name, JobShield will automatically flag the discrepancy, protect job seekers, and alert your security team with inbound threat logs.
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Navigation */}
        {!createdChallenge && (
          <div className="p-4 sm:p-5 js-modal-footer flex items-center justify-between gap-3">
            <div>
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep((step - 1) as 1 | 2 | 3)}
                  className="px-4 py-2 js-btn-neutral font-semibold rounded-xl text-xs"
                >
                  Back
                </button>
              )}
            </div>

            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 js-btn-ghost text-xs font-semibold rounded-xl"
              >
                Cancel
              </button>

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep((step + 1) as 1 | 2 | 3)}
                  className="px-5 py-2 js-btn-primary font-bold rounded-xl text-xs shadow-sm"
                >
                  Continue to Step {step + 1}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="px-6 py-2.5 js-btn-success font-bold rounded-xl text-xs shadow-sm flex items-center space-x-2"
                >
                  <Award className="w-4 h-4" />
                  <span>{isSubmitting ? "Registering..." : "Register & Generate DNS Challenge"}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
