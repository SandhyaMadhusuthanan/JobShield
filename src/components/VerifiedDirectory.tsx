import React, { useState, useEffect } from "react";
import { VerifiedCompanyProfile } from "../types";
import { useLanguage } from "../context/LanguageContext";
import { CreateEmployerProfileModal } from "./CreateEmployerProfileModal";
import { CompanyDetailModal } from "./CompanyDetailModal";
import { DisputeAppealModal } from "./DisputeAppealModal";
import { loadFirestoreEmployers } from "../services/firestoreService";
import {
  Building2,
  CheckCircle2,
  ShieldCheck,
  ExternalLink,
  Mail,
  Search,
  Briefcase,
  Users,
  Plus,
  Filter,
  Scale,
} from "lucide-react";

interface VerifiedDirectoryProps {
  onOpenAuthModal?: () => void;
}

export const VerifiedDirectory: React.FC<VerifiedDirectoryProps> = ({ onOpenAuthModal }) => {
  const { renderText } = useLanguage();
  const [companies, setCompanies] = useState<VerifiedCompanyProfile[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIndustry, setSelectedIndustry] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedCompanyDetail, setSelectedCompanyDetail] = useState<VerifiedCompanyProfile | null>(null);
  const [showDisputeModal, setShowDisputeModal] = useState(false);

  const fetchCompanies = async () => {
    try {
      const [apiRes, firestoreEmployers] = await Promise.all([
        fetch("/api/companies/verified").then((r) => r.json()).catch(() => ({ success: false, companies: [] })),
        loadFirestoreEmployers().catch(() => []),
      ]);

      const baseline: VerifiedCompanyProfile[] = apiRes?.success && Array.isArray(apiRes.companies) ? apiRes.companies : [];
      const fromFirestore: VerifiedCompanyProfile[] = (firestoreEmployers || []).map((emp) => {
        const cleanDomain = (emp.officialDomain || "company.com").toLowerCase();
        return {
          id: emp.id,
          name: emp.companyName,
          logoText: emp.companyName.slice(0, 3).toUpperCase(),
          industry: emp.industry || "Verified Enterprise",
          headquarters: emp.headquarters || "India",
          officialWebsite: emp.officialWebsite || `https://${cleanDomain}`,
          officialCareersUrl: emp.careersUrl || `https://${cleanDomain}/careers`,
          officialDomain: cleanDomain,
          authorizedEmailDomains: [`@${cleanDomain}`],
          authorizedChannels: ["Official Careers Portal", emp.verificationMethod || "DNS TXT Check"],
          approvedJobListings: [],
          authorizedPartners: [],
          officialAntiFraudStatement:
            emp.antiFraudStatement ||
            "Zero-fee merit hiring policy. Candidates are never charged deposits or training fees.",
          neverAsksForFees: true,
          officialRecruitmentContact: emp.officialRecruitmentContact || `careers@${cleanDomain}`,
          officialGrievanceEmail: `fraud.alert@${cleanDomain}`,
          verifiedSince: new Date().toISOString().split("T")[0],
          trustBadgeId: `JS-DNS-${emp.id.slice(-6).toUpperCase()}`,
        };
      });

      const seenDomains = new Set<string>();
      const merged: VerifiedCompanyProfile[] = [];
      for (const item of [...fromFirestore, ...baseline]) {
        const key = (item.officialDomain || item.name).toLowerCase();
        if (!seenDomains.has(key)) {
          seenDomains.add(key);
          merged.push(item);
        }
      }
      setCompanies(merged);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const handleProfileCreated = (newCompany: VerifiedCompanyProfile) => {
    setCompanies((prev) => [newCompany, ...prev.filter((c) => c.id !== newCompany.id)]);
    setShowCreateModal(false);
    setSelectedCompanyDetail(newCompany);
  };

  const handleCompanyUpdated = (updated: VerifiedCompanyProfile) => {
    setCompanies((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setSelectedCompanyDetail(updated);
  };

  const filtered = companies.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.officialDomain.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.authorizedEmailDomains.some((d) => d.toLowerCase().includes(searchTerm.toLowerCase())) ||
      c.approvedJobListings?.some((j) => j.title.toLowerCase().includes(searchTerm.toLowerCase()) || j.reqId.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesIndustry = selectedIndustry === "ALL" || c.industry?.toLowerCase().includes(selectedIndustry.toLowerCase());

    return matchesSearch && matchesIndustry;
  });

  const totalRequisitions = companies.reduce((acc, c) => acc + (c.approvedJobListings?.length || 0), 0);
  const totalAgencies = companies.reduce((acc, c) => acc + (c.authorizedPartners?.length || 0), 0);

  return (
    <div id="verified-directory-container" className="space-y-8 max-w-7xl mx-auto pb-20 animate-fadeIn">
      {/* TWO-SIDED BUSINESS MODEL BANNER */}
      <div className="js-card p-6 sm:p-8 rounded-3xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="js-badge-primary px-3 py-1 rounded-lg text-xs font-mono font-bold uppercase tracking-wider flex items-center space-x-1.5">
                <Building2 className="w-3.5 h-3.5" />
                <span>Job Seekers ← JobShield → Verified Employers</span>
              </span>
              <span className="js-badge-success px-2.5 py-1 rounded-lg text-xs font-semibold">
                Two-Sided Trust Network
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold js-text-primary tracking-tight leading-tight">
              {renderText(
                "Verified Enterprise Recruitment Directory & Recruiter Registry",
                "प्रमाणित नियोक्ता भर्ती निर्देशिका और भर्तीकर्ता रजिस्ट्री"
              )}
            </h1>

            <p className="text-xs sm:text-sm js-text-secondary leading-relaxed">
              Legitimate enterprises register their official careers pages, authorized email domains, approved job requisitions, and certified staffing partners. When an impostor reaches out from unverified contacts, JobShield alerts candidates instantly:
              <span className="font-semibold js-text-danger block mt-1">
                "⚠️ This recruiter is not listed as an authorized recruitment contact."
              </span>
            </p>
          </div>

          {/* Employer CTA Box */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
            <button
              onClick={() => setShowCreateModal(true)}
              className="js-btn-primary px-6 py-3.5 font-extrabold rounded-2xl text-xs sm:text-sm shadow-sm flex items-center justify-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>Create Verified Employer Profile</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDisputeModal(true)}
              className="js-btn-secondary px-4 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Flagged by Mistake? Submit Dispute</span>
            </button>

            <div className="js-surface-inset p-3 rounded-xl text-[11px] js-text-muted flex items-center justify-between gap-4">
              <div>
                <span className="js-text-primary font-bold block tabular-nums">{companies.length} Enterprises</span>
                <span>Verified Brands</span>
              </div>
              <div className="h-6 w-px js-divider border-l" />
              <div>
                <span className="js-text-cyan font-bold block tabular-nums">{totalRequisitions}+ Openings</span>
                <span>Approved Requisitions</span>
              </div>
              <div className="h-6 w-px js-divider border-l" />
              <div>
                <span className="js-text-success font-bold block tabular-nums">{totalAgencies} Agencies</span>
                <span>Staffing Partners</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH CONTROLS */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 js-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search enterprise name, domain, req ID (e.g. TCS, google.com)..."
            className="js-input w-full pl-10 pr-4 py-2.5 rounded-xl text-xs sm:text-sm"
          />
        </div>

        {/* Industry Filter Buttons */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs">
          <span className="js-text-muted flex items-center gap-1 shrink-0">
            <Filter className="w-3.5 h-3.5" /> Industry:
          </span>
          <button
            onClick={() => setSelectedIndustry("ALL")}
            className={`px-3 py-1.5 rounded-lg font-medium shrink-0 ${
              selectedIndustry === "ALL" ? "js-nav-item-active" : "js-btn-neutral"
            }`}
          >
            All Sectors ({companies.length})
          </button>
          <button
            onClick={() => setSelectedIndustry("IT")}
            className={`px-3 py-1.5 rounded-lg font-medium shrink-0 ${
              selectedIndustry === "IT" ? "js-nav-item-active" : "js-btn-neutral"
            }`}
          >
            IT & Software
          </button>
          <button
            onClick={() => setSelectedIndustry("Banking")}
            className={`px-3 py-1.5 rounded-lg font-medium shrink-0 ${
              selectedIndustry === "Banking" ? "js-nav-item-active" : "js-btn-neutral"
            }`}
          >
            Banking & BFSI
          </button>
        </div>
      </div>

      {/* DIRECTORY CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((company) => (
          <div
            key={company.id}
            id={`company-card-${company.id}`}
            className="js-card group rounded-2xl p-6 transition-all flex flex-col justify-between"
          >
            <div className="space-y-4">
              {/* Card Top: Logo, Name & Verified Badge */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b js-divider">
                <div className="flex items-center space-x-3">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center font-black font-mono text-base shrink-0"
                    style={{
                      backgroundColor: "var(--primary-color)",
                      color: "var(--button-text)",
                    }}
                  >
                    {company.logoText}
                  </div>
                  <div>
                    <h3 className="text-base font-bold js-text-primary transition-colors">
                      {company.name}
                    </h3>
                    <span className="text-[11px] js-text-muted block truncate max-w-[170px]">
                      {company.industry}
                    </span>
                  </div>
                </div>

                <span className="js-badge-success inline-flex items-center text-[10px] font-extrabold px-2.5 py-1 rounded-lg shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Verified
                </span>
              </div>

              {/* Authorized Email Domains */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold js-text-muted uppercase tracking-wider flex items-center gap-1 font-mono">
                  <Mail className="w-3.5 h-3.5 js-text-brand" /> Authorized Email Domains
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {company.authorizedEmailDomains.map((domain, idx) => (
                    <span
                      key={idx}
                      className="js-badge-success text-xs font-mono font-bold px-2 py-0.5 rounded-md"
                    >
                      {domain}
                    </span>
                  ))}
                </div>
              </div>

              {/* Key Stats Chips */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="js-surface-inset p-2.5 rounded-xl flex items-center space-x-2">
                  <Briefcase className="w-4 h-4 js-text-cyan shrink-0" />
                  <div>
                    <span className="text-xs font-bold js-text-primary block leading-tight tabular-nums">
                      {company.approvedJobListings?.length || 0} Requisitions
                    </span>
                    <span className="text-[10px] js-text-muted">Approved Jobs</span>
                  </div>
                </div>

                <div className="js-surface-inset p-2.5 rounded-xl flex items-center space-x-2">
                  <Users className="w-4 h-4 js-text-success shrink-0" />
                  <div>
                    <span className="text-xs font-bold js-text-primary block leading-tight tabular-nums">
                      {company.authorizedPartners?.length || 0} Agencies
                    </span>
                    <span className="text-[10px] js-text-muted">Staffing Partners</span>
                  </div>
                </div>
              </div>

              {/* Zero Fee Guarantee Policy */}
              {company.neverAsksForFees && (
                <div className="js-alert-success p-2 rounded-lg text-[11px] js-text-success flex items-center space-x-2">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="font-semibold">₹0 Candidate Fee Guarantee Active</span>
                </div>
              )}

              {/* Official Policy Snippet */}
              <div className="js-surface-inset p-2.5 rounded-xl text-[11px] js-text-muted leading-relaxed line-clamp-2">
                "{company.officialAntiFraudStatement}"
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="mt-5 pt-3 border-t js-divider flex items-center justify-between gap-2">
              <button
                onClick={() => setSelectedCompanyDetail(company)}
                className="js-btn-secondary flex-1 px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Verify Recruiter / Jobs</span>
              </button>

              <a
                href={company.officialCareersUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="js-btn-neutral p-2 rounded-xl shrink-0"
                title="Open Official Careers Page"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && !loading && (
        <div className="js-card p-12 text-center rounded-2xl space-y-3">
          <Building2 className="w-8 h-8 js-text-muted mx-auto" />
          <h3 className="text-base font-bold js-text-primary">No Verified Employers Match Query</h3>
          <p className="text-xs js-text-muted max-w-sm mx-auto">
            Try searching for another corporate name or create a new verified recruitment profile.
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="js-btn-primary px-4 py-2 rounded-xl text-xs font-bold"
          >
            Create Verified Profile
          </button>
        </div>
      )}

      {/* EMPLOYERS ANNUAL PLANS */}
      <div className="js-card p-6 sm:p-8 rounded-3xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b js-divider pb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold js-text-primary">Employers (Annual) Plans</h2>
            <p className="text-xs js-text-muted">
              Authenticate your corporate recruitment domain, publish authorized recruiters, and neutralize fake offer letters.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="js-surface-inset p-5 rounded-2xl flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="font-bold js-text-primary text-sm">Basic</div>
              <div className="text-2xl font-black js-text-primary font-mono tabular-nums">
                Free <span className="text-xs js-text-muted font-normal">/ year</span>
              </div>
              <p className="js-text-secondary leading-relaxed">
                Domain verification, listing of authorized recruiter emails
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="js-btn-neutral w-full py-2 rounded-xl font-bold"
            >
              Get Started Free
            </button>
          </div>

          <div
            className="js-surface-inset p-5 rounded-2xl flex flex-col justify-between space-y-4"
            style={{ borderColor: "var(--primary-color)", borderWidth: "2px" }}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold js-text-primary text-sm">Verified</span>
                <span className="text-[11px] font-semibold js-text-brand">Recommended</span>
              </div>
              <div className="text-2xl font-black js-text-primary font-mono tabular-nums">
                ₹25,000 <span className="text-xs js-text-muted font-normal">/ year</span>
              </div>
              <p className="js-text-secondary leading-relaxed">
                Badge, recruiter roster, verified job listings, impersonation alerts
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="js-btn-primary w-full py-2 rounded-xl font-bold"
            >
              Verify Organization
            </button>
          </div>

          <div className="js-surface-inset p-5 rounded-2xl flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="font-bold js-text-primary text-sm">Enterprise</div>
              <div className="text-2xl font-black js-text-cyan font-mono tabular-nums">
                ₹1,50,000 <span className="text-xs js-text-muted font-normal">/ year</span>
              </div>
              <p className="js-text-secondary leading-relaxed">
                Everything above, API access, impersonation dashboard, priority takedown reports
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="js-btn-neutral w-full py-2 rounded-xl font-bold"
            >
              Request Enterprise Setup
            </button>
          </div>
        </div>
      </div>

      {/* CREATE EMPLOYER PROFILE MODAL */}
      {showCreateModal && (
        <CreateEmployerProfileModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={handleProfileCreated}
          onOpenAuthModal={onOpenAuthModal}
        />
      )}

      {/* VIEW & VERIFY RECRUITER DETAIL MODAL */}
      {selectedCompanyDetail && (
        <CompanyDetailModal
          company={selectedCompanyDetail}
          onClose={() => setSelectedCompanyDetail(null)}
          onUpdateCompany={handleCompanyUpdated}
          onOpenAuthModal={onOpenAuthModal}
        />
      )}

      {/* DISPUTE / APPEAL MISTAKEN FLAG MODAL */}
      <DisputeAppealModal
        isOpen={showDisputeModal}
        onClose={() => setShowDisputeModal(false)}
        onRequireAuth={onOpenAuthModal}
      />
    </div>
  );
};
