import React, { useState } from "react";
import { Check, ArrowRight, Building2, GraduationCap, UserCheck, Sparkles } from "lucide-react";
import { JobShieldLogo } from "./JobShieldLogo";
import type { AppTab } from "./Header";

interface PricingPlansViewProps {
  onNavigateToTab: (tab: AppTab) => void;
  onOpenAuthModal: (defaultRole: "candidate" | "employer" | "college") => void;
}

type SegmentFilter = "all" | "consumer" | "employers" | "colleges";

export const PricingPlansView: React.FC<PricingPlansViewProps> = ({
  onNavigateToTab,
  onOpenAuthModal,
}) => {
  const [segment, setSegment] = useState<SegmentFilter>("all");
  const [selectedNotice, setSelectedNotice] = useState<string | null>(null);

  const handleSelectPlan = (
    planLabel: string,
    actionType: "consumer" | "employer" | "college_pilot" | "college"
  ) => {
    if (actionType === "consumer") {
      setSelectedNotice(`Selected "${planLabel}" — launching Job Verification Studio.`);
      return;
    }
    if (actionType === "employer") {
      setSelectedNotice(`Selected Employer Plan: "${planLabel}". Register or sign in as an Employer to verify your domain.`);
      return;
    }
    if (actionType === "college_pilot") {
      setSelectedNotice(
        "Free 1-Semester Campus Pilot selected. Sign in with a College Placement Cell account to open the Campus Firewall."
      );
      return;
    }
    setSelectedNotice(`Selected "${planLabel}". Opening Campus Placement Cell workspace.`);
  };

  return (
    <div id="pricing-plans-view" className="max-w-6xl mx-auto space-y-10 pb-20">
      {/* Header & Minimal Logo Lockup */}
      <div className="text-center max-w-3xl mx-auto space-y-4 pt-2">
        <div className="flex items-center justify-center gap-3">
          <JobShieldLogo size={42} />
          <span className="text-sm font-mono font-bold tracking-wider js-text-accent">
            JOBSHIELD PLANS &amp; ECOSYSTEM PRICING
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold js-text-primary tracking-tight">
          Transparent Protection for Job Seekers, Employers &amp; Colleges
        </h1>
        <p className="text-sm js-text-muted leading-relaxed max-w-2xl mx-auto">
          Built to stop recruitment scams for individual candidates while giving companies and college placement cells verifiable trust infrastructure.
        </p>

        {/* Segment Filter */}
        <div className="js-card inline-flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-xl">
          {(
            [
              { id: "all", label: "All Plans" },
              { id: "consumer", label: "Consumer (Job Seekers)" },
              { id: "employers", label: "Employers (Annual)" },
              { id: "colleges", label: "Colleges (Annual)" },
            ] as Array<{ id: SegmentFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSegment(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                segment === tab.id ? "js-nav-item-active" : "js-nav-item"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Confirmation Notice Banner */}
      {selectedNotice && (
        <div className="js-alert-success p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <span className="js-text-primary font-medium">{selectedNotice}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateToTab("seeker")}
              className="js-btn-success px-3 py-1.5 rounded-lg font-bold"
            >
              Go to Verify
            </button>
            <button
              type="button"
              onClick={() => onNavigateToTab("directory")}
              className="js-btn-neutral px-3 py-1.5 rounded-lg font-semibold"
            >
              Employers Directory
            </button>
            <button
              type="button"
              onClick={() => onNavigateToTab("campus")}
              className="js-btn-primary px-3 py-1.5 rounded-lg font-bold"
            >
              Campus Portal
            </button>
          </div>
        </div>
      )}

      {/* SECTION 1: CONSUMER PLANS */}
      {(segment === "all" || segment === "consumer") && (
        <section id="consumer-pricing-section" className="space-y-5">
          <div className="flex items-center justify-between border-b js-divider pb-3">
            <div className="flex items-center gap-2.5">
              <UserCheck className="w-5 h-5 js-text-accent" />
              <div>
                <h2 className="text-xl font-bold js-text-primary">Consumer</h2>
                <p className="text-xs js-text-muted">
                  Instant scam screening and deep recruiter verification for individual job seekers
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Consumer Free */}
            <div className="js-card p-6 rounded-2xl flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold js-text-primary">Free</h3>
                  <div className="text-3xl font-extrabold js-text-primary font-mono tabular-nums mt-2">
                    ₹0 <span className="text-xs font-normal js-text-muted">/ month</span>
                  </div>
                </div>
                <ul className="space-y-2.5 text-xs js-text-secondary border-t js-divider pt-4">
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 js-text-success shrink-0 mt-0.5" />
                    <span>3 checks/month</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 js-text-success shrink-0 mt-0.5" />
                    <span>Basic risk assessment</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleSelectPlan("Consumer Free (3 checks/month)", "consumer");
                  onNavigateToTab("seeker");
                }}
                className="js-btn-neutral w-full py-2.5 px-4 rounded-xl text-xs font-bold"
              >
                Start Free Checks
              </button>
            </div>

            {/* Consumer ₹49 Single Deep Verification */}
            <div className="js-card p-6 rounded-2xl flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold js-text-primary">Single Deep Verification</h3>
                  <div className="text-3xl font-extrabold js-text-accent font-mono tabular-nums mt-2">
                    ₹49 <span className="text-xs font-normal js-text-muted">/ single check</span>
                  </div>
                </div>
                <ul className="space-y-2.5 text-xs js-text-secondary border-t js-divider pt-4">
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 js-text-success shrink-0 mt-0.5" />
                    <span>Full Recruitment Trust Report</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 js-text-success shrink-0 mt-0.5" />
                    <span>4-Factor Score &amp; 6-Point Proof Path</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleSelectPlan("₹49 Single Deep Verification", "consumer");
                  onNavigateToTab("seeker");
                }}
                className="js-btn-success w-full py-2.5 px-4 rounded-xl text-xs font-bold"
              >
                Run Deep Verification
              </button>
            </div>

            {/* Consumer ₹99/month */}
            <div
              className="js-card p-6 rounded-2xl flex flex-col justify-between space-y-6"
              style={{ borderColor: "var(--accent-color)", borderWidth: "2px" }}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold js-text-primary">Pro Guard</h3>
                  <span className="text-[11px] font-semibold js-text-accent">Best Value</span>
                </div>
                <div className="text-3xl font-extrabold js-text-primary font-mono tabular-nums">
                  ₹99 <span className="text-xs font-normal js-text-muted">/ month</span>
                </div>
                <ul className="space-y-2.5 text-xs js-text-secondary border-t js-divider pt-4">
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 js-text-success shrink-0 mt-0.5" />
                    <span>Unlimited checks</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 js-text-success shrink-0 mt-0.5" />
                    <span>Offer-letter analysis</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 js-text-success shrink-0 mt-0.5" />
                    <span>Recruiter verification</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 js-text-success shrink-0 mt-0.5" />
                    <span>History &amp; Evidence Locker</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleSelectPlan("₹99/month Pro Guard", "consumer");
                  onOpenAuthModal("candidate");
                }}
                className="js-btn-success w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <span>Choose ₹99/month</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: EMPLOYERS (ANNUAL) */}
      {(segment === "all" || segment === "employers") && (
        <section id="employers-pricing-section" className="space-y-5">
          <div className="flex items-center justify-between border-b js-divider pb-3">
            <div className="flex items-center gap-2.5">
              <Building2 className="w-5 h-5 js-text-brand" />
              <div>
                <h2 className="text-xl font-bold js-text-primary">Employers (Annual)</h2>
                <p className="text-xs js-text-muted">
                  Protect your hiring brand, publish authorized recruiter emails, and block impersonators
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Employer Basic */}
            <div className="js-card p-6 rounded-2xl flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold js-text-primary">Basic</h3>
                  <div className="text-3xl font-extrabold js-text-primary font-mono tabular-nums mt-2">
                    Free <span className="text-xs font-normal js-text-muted">/ year</span>
                  </div>
                </div>
                <p className="text-xs js-text-secondary leading-relaxed border-t js-divider pt-4">
                  Domain verification, listing of authorized recruiter emails
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleSelectPlan("Employer Basic (Free)", "employer");
                  onNavigateToTab("directory");
                }}
                className="js-btn-neutral w-full py-2.5 px-4 rounded-xl text-xs font-bold"
              >
                Verify Domain Free
              </button>
            </div>

            {/* Employer Verified */}
            <div
              className="js-card p-6 rounded-2xl flex flex-col justify-between space-y-6"
              style={{ borderColor: "var(--primary-color)", borderWidth: "2px" }}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold js-text-primary">Verified</h3>
                  <span className="text-[11px] font-semibold js-text-brand">Recommended</span>
                </div>
                <div className="text-3xl font-extrabold js-text-primary font-mono tabular-nums">
                  ₹25,000 <span className="text-xs font-normal js-text-muted">/ year</span>
                </div>
                <p className="text-xs js-text-secondary leading-relaxed border-t js-divider pt-4">
                  Badge, recruiter roster, verified job listings, impersonation alerts
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleSelectPlan("Employer Verified (₹25,000/yr)", "employer");
                  onOpenAuthModal("employer");
                }}
                className="js-btn-primary w-full py-2.5 px-4 rounded-xl text-xs font-bold"
              >
                Upgrade to Verified
              </button>
            </div>

            {/* Employer Enterprise */}
            <div className="js-card p-6 rounded-2xl flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold js-text-primary">Enterprise</h3>
                  <div className="text-3xl font-extrabold js-text-cyan font-mono tabular-nums mt-2">
                    ₹1,50,000 <span className="text-xs font-normal js-text-muted">/ year</span>
                  </div>
                </div>
                <p className="text-xs js-text-secondary leading-relaxed border-t js-divider pt-4">
                  Everything above, API access, impersonation dashboard, priority takedown reports
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleSelectPlan("Employer Enterprise (₹1,50,000/yr)", "employer");
                  onOpenAuthModal("employer");
                }}
                className="js-btn-neutral w-full py-2.5 px-4 rounded-xl text-xs font-bold"
              >
                Request Enterprise Access
              </button>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: COLLEGES (ANNUAL) */}
      {(segment === "all" || segment === "colleges") && (
        <section id="colleges-pricing-section" className="space-y-5">
          <div className="flex items-center justify-between border-b js-divider pb-3">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-5 h-5 js-text-cyan" />
              <div>
                <h2 className="text-xl font-bold js-text-primary">Colleges (Annual)</h2>
                <p className="text-xs js-text-muted">
                  Sized for every campus — ₹99,000 top university tier with accessible plans for smaller colleges
                </p>
              </div>
            </div>
          </div>

          {/* Free One-Semester Pilot Banner */}
          <div className="js-alert-cyan p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 js-text-cyan shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold js-text-primary">
                  Free One-Semester Campus Pilot for Early Partner Colleges
                </h3>
                <p className="text-xs js-text-secondary">
                  Start protecting your placement ecosystem with zero upfront commitment for one full semester before selecting an annual campus plan.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                handleSelectPlan("Free 1-Semester Campus Pilot", "college_pilot");
                onNavigateToTab("campus");
              }}
              className="js-btn-primary px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0"
            >
              Start Free 1-Semester Pilot
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Campus Starter */}
            <div className="js-card p-6 rounded-2xl flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <h3 className="text-base font-bold js-text-primary">Campus Starter</h3>
                <div className="text-xs font-medium js-text-cyan font-mono">
                  Up to 1,000 students
                </div>
                <div className="text-3xl font-extrabold js-text-primary font-mono tabular-nums">
                  ₹30,000 <span className="text-xs font-normal js-text-muted">/ year</span>
                </div>
                <p className="text-xs js-text-muted border-t js-divider pt-3">
                  Inbound company screening, recruiter domain check, and official student approval queue.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleSelectPlan("Campus Starter (₹30,000/yr)", "college");
                  onOpenAuthModal("college");
                }}
                className="js-btn-neutral w-full py-2.5 px-4 rounded-xl text-xs font-bold"
              >
                Select Campus Starter
              </button>
            </div>

            {/* Campus Standard */}
            <div
              className="js-card p-6 rounded-2xl flex flex-col justify-between space-y-6"
              style={{ borderColor: "var(--cyan-color)", borderWidth: "2px" }}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold js-text-primary">Campus Standard</h3>
                  <span className="text-[11px] font-semibold js-text-cyan">Most Colleges</span>
                </div>
                <div className="text-xs font-medium js-text-cyan font-mono">
                  1,000 to 3,000 students
                </div>
                <div className="text-3xl font-extrabold js-text-primary font-mono tabular-nums">
                  ₹60,000 <span className="text-xs font-normal js-text-muted">/ year</span>
                </div>
                <p className="text-xs js-text-muted border-t js-divider pt-3">
                  Full TPO Trust Reports, WhatsApp fraud broadcast alerts, and verified noticeboard feed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleSelectPlan("Campus Standard (₹60,000/yr)", "college");
                  onOpenAuthModal("college");
                }}
                className="js-btn-primary w-full py-2.5 px-4 rounded-xl text-xs font-bold"
              >
                Select Campus Standard
              </button>
            </div>

            {/* Campus Enterprise / University */}
            <div className="js-card p-6 rounded-2xl flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <h3 className="text-base font-bold js-text-primary">Campus Enterprise / University</h3>
                <div className="text-xs font-medium js-text-cyan font-mono">
                  3,000+ students
                </div>
                <div className="text-3xl font-extrabold js-text-primary font-mono tabular-nums">
                  ₹99,000 <span className="text-xs font-normal js-text-muted">/ year</span>
                </div>
                <p className="text-xs js-text-muted border-t js-divider pt-3">
                  Multi-department TPO seats, audit-ready NAAC/NIRF placement dossiers &amp; custom portal sync.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleSelectPlan("Campus Enterprise / University (₹99,000/yr)", "college");
                  onOpenAuthModal("college");
                }}
                className="js-btn-neutral w-full py-2.5 px-4 rounded-xl text-xs font-bold"
              >
                Select Enterprise / University
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
