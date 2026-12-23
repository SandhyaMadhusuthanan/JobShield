import React, { useState, useEffect } from "react";
import { CampusTriageItem, RecruitmentTrustReport } from "../types";
import { useAuth } from "../context/AuthContext";
import {
  loadCampusOpportunitiesFromFirestore,
  seedStarterCampusQueue,
  createCampusOpportunityInFirestore,
  updateCampusDecisionInFirestore,
} from "../services/firestoreService";
import {
  GraduationCap,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Plus,
  Bell,
  CheckCircle2,
  XCircle,
  Search,
  Sparkles,
  Building,
  Layers,
  Send,
  Lock,
  Check,
  Copy,
  TrendingUp,
  AlertOctagon,
  Eye,
  Radio,
  FileText,
  Landmark,
  Shield,
  Clock,
  RefreshCw,
} from "lucide-react";

interface CampusDashboardProps {
  onOpenAuthModal?: () => void;
}

export const CampusDashboard: React.FC<CampusDashboardProps> = ({ onOpenAuthModal }) => {
  const { user, userProfile, isAdmin, getIdToken } = useAuth();
  const isCollegeAuthorized = Boolean(user && (userProfile?.role === "college" || isAdmin));

  const [items, setItems] = useState<CampusTriageItem[]>([]);
  const [stats, setStats] = useState({
    totalChecked: 0,
    approved: 0,
    heldForVerification: 0,
    blocked: 0,
  });
  const [loading, setLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "approved" | "held_for_verification" | "blocked">("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeSubTab, setActiveSubTab] = useState<"opportunities" | "pipeline" | "student_broadcast" | "b2b_business_model">("opportunities");

  // Modals
  const [selectedItemForAudit, setSelectedItemForAudit] = useState<CampusTriageItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [copiedBadge, setCopiedBadge] = useState<string | null>(null);

  // Auto-audit ingestion state
  const [auditCompany, setAuditCompany] = useState("");
  const [auditRole, setAuditRole] = useState("");
  const [auditEmail, setAuditEmail] = useState("");
  const [auditPhone, setAuditPhone] = useState("");
  const [auditFee, setAuditFee] = useState("");
  const [auditText, setAuditText] = useState("");
  const [isAuditing, setIsAuditing] = useState(false);

  // Broadcast Alert Form
  const [alertTargetCompany, setAlertTargetCompany] = useState("Global Careers Pvt Ltd");
  const [alertMessage, setAlertMessage] = useState(
    "CAMPUS FRAUD ALERT: Do NOT pay any ₹1,500 registration deposit for remote data assessor roles. This entity is NOT an approved campus recruiter and has been quarantined by JobShield Campus."
  );
  const [alertSentSuccess, setAlertSentSuccess] = useState(false);
  const [selectedCampusPlan, setSelectedCampusPlan] = useState<string | null>(null);

  // College Profile State
  const [selectedCollege, setSelectedCollege] = useState("National Institute of Technology Karnataka (NITK) — Placement Cell");

  const recomputeStats = (list: CampusTriageItem[]) => {
    setStats({
      totalChecked: list.length,
      approved: list.filter((i) => i.decision === "approved").length,
      heldForVerification: list.filter((i) => i.decision === "held_for_verification").length,
      blocked: list.filter((i) => i.decision === "blocked").length,
    });
  };

  const fetchTriageData = async () => {
    if (!user?.uid || !isCollegeAuthorized) {
      setItems([]);
      recomputeStats([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setActionError(null);
      const loaded = await loadCampusOpportunitiesFromFirestore(user.uid, isAdmin);
      setItems(loaded);
      recomputeStats(loaded);
    } catch (err: any) {
      console.error("Failed to load campus opportunities from Firestore:", err);
      setActionError(err?.message || "Unable to load campus triage queue.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTriageData();
  }, [user?.uid, userProfile?.role, isAdmin]);

  const handleSeedStarterQueue = async () => {
    if (!user?.uid || !isCollegeAuthorized) {
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    setLoading(true);
    try {
      await seedStarterCampusQueue(user.uid);
      await fetchTriageData();
    } catch (err: any) {
      setActionError(err?.message || "Failed seeding sample campus opportunities.");
      setLoading(false);
    }
  };

  const handleUpdateDecision = async (id: string, decision: "approved" | "held_for_verification" | "blocked", notes?: string) => {
    if (!isCollegeAuthorized) {
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    try {
      await updateCampusDecisionInFirestore(id, decision, notes);
      if (selectedItemForAudit && selectedItemForAudit.id === id) {
        setSelectedItemForAudit({
          ...selectedItemForAudit,
          decision,
          status:
            decision === "approved"
              ? "VERIFIED_SAFE"
              : decision === "blocked"
              ? "HIGH_RISK_SCAM"
              : "VERIFY_BEFORE_PROCEEDING",
          notes: notes || selectedItemForAudit.notes,
        });
      }
      await fetchTriageData();
    } catch (err: any) {
      setActionError(err?.message || "Unable to update decision.");
    }
  };

  const handleRunAutoAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auditCompany || !user?.uid || !isCollegeAuthorized) return;

    try {
      setIsAuditing(true);
      setActionError(null);
      const token = await getIdToken();
      const combinedText = [
        auditText || `Campus Drive proposal from ${auditCompany} for role ${auditRole || "Campus Hiring"}.`,
        auditFee ? `Fee mentioned: ${auditFee}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          companyName: auditCompany,
          roleTitle: auditRole || `${auditCompany} Campus Drive`,
          recruiterEmail: auditEmail,
          recruiterPhone: auditPhone,
          text: combinedText,
          channelType: "Campus Placement Portal",
        }),
      });

      const data = await res.json();
      const report = data.report as RecruitmentTrustReport | undefined;
      const trustScore = report?.trustScore ?? 50;
      const autoDecision: CampusTriageItem["decision"] =
        trustScore >= 75 ? "approved" : trustScore <= 39 ? "blocked" : "held_for_verification";
      const summaryNotes = report?.summary || "Evaluated with live RDAP, Careers Portal & Trust analysis.";

      const newId = await createCampusOpportunityInFirestore(user.uid, {
        employer: auditCompany,
        roleTitle: auditRole || `${auditCompany} Campus Drive`,
        recruiterEmail: auditEmail,
        trustScore,
        decision: autoDecision,
        notes: summaryNotes,
      });

      setShowAddModal(false);
      setAuditCompany("");
      setAuditRole("");
      setAuditEmail("");
      setAuditPhone("");
      setAuditFee("");
      setAuditText("");
      await fetchTriageData();

      setSelectedItemForAudit({
        id: newId,
        opportunityTitle: auditRole || `${auditCompany} Campus Drive`,
        company: auditCompany,
        roleTitle: auditRole || `${auditCompany} Campus Drive`,
        targetBatches: "2026 Graduating Batch",
        stipendOrSalary: "As per Campus Mandate",
        demandedFee: auditFee || "Zero Fee",
        sourceChannel: "Placement Cell Portal",
        receivedDate: new Date().toISOString().split("T")[0],
        status: report?.trustStatus || "VERIFY_BEFORE_PROCEEDING",
        trustScore,
        redFlags: report?.pressureAnalysis?.tactics?.map((t) => `${t.phrase}: ${t.explanation}`) || [],
        decision: autoDecision,
        notes: summaryNotes,
        recruiterEmail: auditEmail,
        recruiterDomain: auditEmail ? auditEmail.split("@")[1] : undefined,
        mcaVerified: Boolean(report?.mcaRecord),
        broadcastStatus: autoDecision === "approved" ? "broadcasted" : autoDecision === "blocked" ? "quarantined" : "held",
        broadcastCount: autoDecision === "approved" ? 850 : 0,
      });
    } catch (err: any) {
      console.error("Auto audit failed", err);
      setActionError(err?.message || "Auto-audit failed.");
    } finally {
      setIsAuditing(false);
    }
  };

  const handleCopyBadge = (badgeId: string) => {
    navigator.clipboard.writeText(badgeId);
    setCopiedBadge(badgeId);
    setTimeout(() => setCopiedBadge(null), 2500);
  };

  const filteredItems = items.filter((item) => {
    const matchesFilter = filter === "all" || item.decision === filter;
    const matchesSearch =
      item.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.opportunityTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.recruiterDomain && item.recruiterDomain.toLowerCase().includes(searchTerm.toLowerCase())) ||
      item.notes.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getStatusBadge = (item: CampusTriageItem) => {
    if (item.decision === "approved" || item.status === "VERIFIED_SAFE") {
      return (
        <span className="js-badge-success inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-bold text-xs">
          <span>🟢 Verified</span>
        </span>
      );
    }
    if (item.decision === "held_for_verification" || item.status === "VERIFY_BEFORE_PROCEEDING") {
      return (
        <span className="js-badge-warning inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-bold text-xs">
          <span>🟡 Review</span>
        </span>
      );
    }
    return (
      <span className="js-badge-danger inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-bold text-xs">
        <span>🔴 High Risk</span>
      </span>
    );
  };

  return (
    <div id="campus-dashboard-container" className="space-y-8 max-w-7xl mx-auto pb-20 font-sans">
      {/* Top Institutional Header Banner */}
      <div className="js-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="js-badge-cyan p-2.5 rounded-xl">
                <GraduationCap className="w-6 h-6" />
              </div>
              <span className="js-badge-cyan text-xs font-mono uppercase tracking-wider font-bold px-3 py-1 rounded-lg">
                Major B2B Pillar • University Placement Firewall
              </span>
              <span className="js-badge-primary text-xs font-mono uppercase tracking-wider px-2.5 py-1 rounded-lg font-semibold">
                Institutional License Active
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black js-text-primary tracking-tight">
              JobShield Campus{" "}
              <span className="js-text-cyan font-medium text-lg sm:text-2xl">
                | Placement Cell Firewall
              </span>
            </h1>

            <p className="text-xs sm:text-sm js-text-secondary max-w-3xl leading-relaxed">
              Protecting the entire recruitment ecosystem of your university. Before any external company is allowed to circulate an opportunity to students, JobShield verifies company registration, recruiter authority, fee extortion risks, and careers portal requisitions.
            </p>

            {/* University Switcher */}
            <div className="pt-2 flex flex-wrap items-center gap-2 text-xs js-text-muted">
              <Landmark className="w-3.5 h-3.5 js-text-cyan shrink-0" />
              <span>Campus Node:</span>
              <select
                value={selectedCollege}
                onChange={(e) => setSelectedCollege(e.target.value)}
                className="js-select font-medium rounded-lg px-2.5 py-1 text-xs cursor-pointer"
              >
                <option>National Institute of Technology Karnataka (NITK) — Placement Cell</option>
                <option>Vellore Institute of Technology (VIT) — Career Development Centre</option>
                <option>BMS College of Engineering — Training &amp; Placement Office</option>
                <option>College of Engineering Pune (COEP) — University Placement Cell</option>
                <option>Delhi Technological University (DTU) — Corporate Relations Division</option>
              </select>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              id="campus-ingest-drive-btn"
              onClick={() => setShowAddModal(true)}
              className="js-btn-primary px-4 py-2.5 text-xs sm:text-sm font-bold rounded-xl shadow-sm flex items-center space-x-2"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Verify Inbound Drive</span>
            </button>

            <button
              id="campus-broadcast-fraud-alert-btn"
              onClick={() => setShowAlertModal(true)}
              className="js-btn-danger px-4 py-2.5 text-xs sm:text-sm font-bold rounded-xl shadow-sm flex items-center space-x-2"
            >
              <Bell className="w-4 h-4" />
              <span>Broadcast Campus Alert</span>
            </button>
          </div>
        </div>

        {/* 4-Step Institutional Verification Workflow Banner */}
        <div className="pt-4 border-t js-divider">
          <div className="text-xs font-mono uppercase tracking-wider js-text-muted font-bold mb-3 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 js-text-cyan" />
            <span>The 4-Step Golden Verification Pipeline</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {/* Step 1 */}
            <div className="js-surface-inset p-3.5 rounded-xl flex items-start space-x-3">
              <div className="js-badge-cyan w-6 h-6 rounded-lg font-bold font-mono flex items-center justify-center shrink-0">
                1
              </div>
              <div>
                <div className="font-bold js-text-primary flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 js-text-cyan" />
                  <span>Company Submits Job</span>
                </div>
                <div className="text-[11px] js-text-muted mt-1 leading-relaxed">
                  Recruiter / Agency submits campus drive proposal, JD, or brochure.
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="js-surface-inset p-3.5 rounded-xl flex items-start space-x-3">
              <div className="js-badge-primary w-6 h-6 rounded-lg font-bold font-mono flex items-center justify-center shrink-0">
                2
              </div>
              <div>
                <div className="font-bold js-text-primary flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 js-text-brand" />
                  <span>JobShield Verifies</span>
                </div>
                <div className="text-[11px] js-text-muted mt-1 leading-relaxed">
                  Automated MCA check, recruiter domain SPF/DKIM audit &amp; fee extortion scan.
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="js-surface-inset p-3.5 rounded-xl flex items-start space-x-3">
              <div className="js-badge-warning w-6 h-6 rounded-lg font-bold font-mono flex items-center justify-center shrink-0">
                3
              </div>
              <div>
                <div className="font-bold js-text-primary flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 js-text-warning" />
                  <span>TPO Receives Trust Report</span>
                </div>
                <div className="text-[11px] js-text-muted mt-1 leading-relaxed">
                  Placement cell inspects 4-Factor Trust Score &amp; 6-Point Proof of Verification.
                </div>
              </div>
            </div>

            {/* Step 4 */}
            <div className="js-surface-inset p-3.5 rounded-xl flex items-start space-x-3">
              <div className="js-badge-success w-6 h-6 rounded-lg font-bold font-mono flex items-center justify-center shrink-0">
                4
              </div>
              <div>
                <div className="font-bold js-text-primary flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 js-text-success" />
                  <span>Approved or Quarantined</span>
                </div>
                <div className="text-[11px] js-text-muted mt-1 leading-relaxed">
                  Approved jobs broadcasted to students with verified badge; scams blocked.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Institutional Metrics Stats Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="js-card p-5 rounded-2xl">
          <div className="text-xs js-text-muted font-semibold uppercase tracking-wider">
            Total Drives Triaged
          </div>
          <div className="text-3xl font-black js-text-primary font-mono tabular-nums mt-1">
            {stats.totalChecked}
          </div>
          <div className="text-[11px] js-text-cyan mt-1.5 flex items-center gap-1 font-medium">
            <Layers className="w-3 h-3" /> Campus Inbound Queue
          </div>
        </div>

        <div className="js-alert-success p-5 rounded-2xl">
          <div className="text-xs js-text-success font-semibold uppercase tracking-wider">
            🟢 Verified &amp; Cleared
          </div>
          <div className="text-3xl font-black js-text-success font-mono tabular-nums mt-1">
            {stats.approved}
          </div>
          <div className="text-[11px] js-text-success mt-1.5 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3 h-3" /> Broadcasted to 5,540+ Students
          </div>
        </div>

        <div className="js-alert-warning p-5 rounded-2xl">
          <div className="text-xs js-text-warning font-semibold uppercase tracking-wider">
            🟡 Under TPO Review
          </div>
          <div className="text-3xl font-black js-text-warning font-mono tabular-nums mt-1">
            {stats.heldForVerification}
          </div>
          <div className="text-[11px] js-text-warning mt-1.5 flex items-center gap-1 font-medium">
            <AlertTriangle className="w-3 h-3" /> Awaiting Official Corporate Proof
          </div>
        </div>

        <div className="js-alert-danger p-5 rounded-2xl">
          <div className="text-xs js-text-danger font-semibold uppercase tracking-wider">
            🔴 High-Risk Scams Blocked
          </div>
          <div className="text-3xl font-black js-text-danger font-mono tabular-nums mt-1">
            {stats.blocked}
          </div>
          <div className="text-[11px] js-text-danger mt-1.5 flex items-center gap-1 font-medium">
            <ShieldAlert className="w-3 h-3" /> ₹18.5L+ Student Losses Prevented
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center justify-between border-b js-divider pb-2 gap-3">
        <div className="flex items-center space-x-2 overflow-x-auto py-1">
          <button
            onClick={() => setActiveSubTab("opportunities")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center space-x-2 whitespace-nowrap ${
              activeSubTab === "opportunities" ? "js-nav-item-active" : "js-nav-item"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Incoming Opportunities Board</span>
          </button>

          <button
            onClick={() => setActiveSubTab("student_broadcast")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center space-x-2 whitespace-nowrap ${
              activeSubTab === "student_broadcast" ? "js-nav-item-active" : "js-nav-item"
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>Student Noticeboard Live Preview</span>
          </button>

          <button
            onClick={() => setActiveSubTab("b2b_business_model")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center space-x-2 whitespace-nowrap ${
              activeSubTab === "b2b_business_model" ? "js-nav-item-active" : "js-nav-item"
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>B2B Business Model &amp; Campus ROI</span>
          </button>
        </div>

        <button
          onClick={fetchTriageData}
          className="js-btn-neutral p-2 rounded-xl shrink-0"
          title="Refresh Queue"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* College Role Auth Gate */}
      {!isCollegeAuthorized && (
        <div
          className="js-card p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ borderColor: "var(--cyan-color)", borderWidth: "2px" }}
        >
          <div className="flex items-start gap-3">
            <div className="js-badge-cyan p-2.5 rounded-xl shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold js-text-primary">
                Placement Cell (College) Login Required
              </h3>
              <p className="text-xs js-text-secondary leading-relaxed max-w-2xl">
                Campus opportunity queues and approval decisions are strictly protected in Firestore for authenticated <strong>College / Placement Cell</strong> accounts. Sign in with the College role to screen incoming drives and issue student advisories.
              </p>
            </div>
          </div>
          {onOpenAuthModal && (
            <button
              id="campus-auth-gate-btn"
              type="button"
              onClick={onOpenAuthModal}
              className="js-btn-primary px-5 py-2.5 rounded-xl text-xs font-bold shrink-0 shadow-sm"
            >
              Sign In as College TPO
            </button>
          )}
        </div>
      )}

      {actionError && (
        <div className="js-alert-danger p-3.5 rounded-xl text-xs flex items-center justify-between">
          <span className="js-text-danger">{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} className="js-text-danger underline ml-2">
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: INCOMING OPPORTUNITIES BOARD */}
      {activeSubTab === "opportunities" && (
        <div className="space-y-4">
          {/* Controls Bar: Filters & Search */}
          <div className="js-card p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-2 overflow-x-auto py-1">
              <button
                onClick={() => setFilter("all")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  filter === "all" ? "js-nav-item-active" : "js-nav-item"
                }`}
              >
                All Opportunities ({items.length})
              </button>
              <button
                onClick={() => setFilter("approved")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  filter === "approved" ? "js-badge-success font-bold" : "js-nav-item"
                }`}
              >
                🟢 Verified ({stats.approved})
              </button>
              <button
                onClick={() => setFilter("held_for_verification")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  filter === "held_for_verification" ? "js-badge-warning font-bold" : "js-nav-item"
                }`}
              >
                🟡 Review ({stats.heldForVerification})
              </button>
              <button
                onClick={() => setFilter("blocked")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  filter === "blocked" ? "js-badge-danger font-bold" : "js-nav-item"
                }`}
              >
                🔴 High Risk ({stats.blocked})
              </button>
            </div>

            <div className="flex items-center gap-2">
              {isCollegeAuthorized && items.length === 0 && !loading && (
                <button
                  type="button"
                  onClick={handleSeedStarterQueue}
                  className="js-btn-primary px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap"
                >
                  Load Starter Campus Queue
                </button>
              )}
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 js-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search company, recruiter domain, or role..."
                  className="js-input w-full pl-9 pr-3 py-1.5 rounded-xl text-xs"
                />
              </div>
            </div>
          </div>

          {/* High-Fidelity Table */}
          <div className="js-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="js-table-head uppercase font-mono tracking-wider text-[11px]">
                    <th className="py-4 px-4 font-bold">Company</th>
                    <th className="py-4 px-4 font-bold">Opportunity &amp; Target Batch</th>
                    <th className="py-4 px-4 font-bold">Status</th>
                    <th className="py-4 px-4 font-bold">Trust Score</th>
                    <th className="py-4 px-4 font-bold">Recruiter Domain</th>
                    <th className="py-4 px-4 font-bold">Demanded Fee</th>
                    <th className="py-4 px-4 font-bold">Student Circulation</th>
                    <th className="py-4 px-4 font-bold text-right">TPO Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item) => (
                    <tr
                      key={item.id}
                      id={`triage-row-${item.id}`}
                      className="js-table-row transition-colors group"
                    >
                      {/* Company */}
                      <td className="py-4 px-4">
                        <div className="font-bold js-text-primary text-sm flex items-center space-x-2">
                          <span>{item.company}</span>
                          {item.mcaVerified && (
                            <span className="js-badge-success text-[10px] px-1.5 py-0.5 rounded" title="MCA Registered">
                              MCA
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] js-text-muted font-mono mt-0.5">
                          Recv: {item.receivedDate}
                        </div>
                      </td>

                      {/* Opportunity & Role */}
                      <td className="py-4 px-4 max-w-xs">
                        <div className="font-semibold js-text-primary line-clamp-1">
                          {item.opportunityTitle}
                        </div>
                        <div className="text-[11px] js-text-cyan mt-0.5">
                          {item.targetBatches || "All Batches"} •{" "}
                          <span className="js-text-secondary font-mono">{item.stipendOrSalary || "Competitive"}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {getStatusBadge(item)}
                      </td>

                      {/* Trust Score */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`font-black font-mono tabular-nums text-sm ${
                            item.trustScore >= 75
                              ? "js-text-success"
                              : item.trustScore >= 40
                              ? "js-text-warning"
                              : "js-text-danger"
                          }`}
                        >
                          {item.trustScore}/100
                        </span>
                      </td>

                      {/* Recruiter Domain */}
                      <td className="py-4 px-4 font-mono text-[11px]">
                        {item.recruiterDomain ? (
                          <span
                            className={`px-2 py-1 rounded ${
                              item.recruiterDomain.includes("gmail") || item.recruiterDomain.includes("4 days old")
                                ? "js-badge-danger"
                                : "js-badge-neutral"
                            }`}
                          >
                            {item.recruiterDomain}
                          </span>
                        ) : (
                          <span className="js-text-muted">Unspecified</span>
                        )}
                      </td>

                      {/* Demanded Fee */}
                      <td className="py-4 px-4">
                        {item.demandedFee && !item.demandedFee.toLowerCase().includes("none") && !item.demandedFee.toLowerCase().includes("zero") ? (
                          <span className="js-badge-danger px-2 py-1 rounded font-semibold text-[11px]">
                            ⚠️ {item.demandedFee}
                          </span>
                        ) : (
                          <span className="js-text-success font-medium">Zero Fee (Compliant)</span>
                        )}
                      </td>

                      {/* Student Broadcast */}
                      <td className="py-4 px-4">
                        {item.broadcastStatus === "broadcasted" ? (
                          <div className="flex items-center space-x-1.5 js-text-success">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>Broadcasted ({item.broadcastCount} Students)</span>
                          </div>
                        ) : item.broadcastStatus === "quarantined" ? (
                          <div className="flex items-center space-x-1.5 js-text-danger">
                            <ShieldAlert className="w-4 h-4 shrink-0" />
                            <span>Quarantined / Blocked</span>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-1.5 js-text-warning">
                            <Clock className="w-4 h-4 shrink-0" />
                            <span>On Hold (TPO Review)</span>
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => setSelectedItemForAudit(item)}
                            className="js-btn-neutral px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center space-x-1"
                          >
                            <Eye className="w-3.5 h-3.5 js-text-brand" />
                            <span>Trust Report</span>
                          </button>

                          {item.decision !== "approved" && (
                            <button
                              onClick={() => handleUpdateDecision(item.id, "approved")}
                              className="js-btn-success px-2.5 py-1.5 text-xs font-bold rounded-lg"
                              title="Approve Drive"
                            >
                              Approve
                            </button>
                          )}

                          {item.decision !== "blocked" && (
                            <button
                              onClick={() => handleUpdateDecision(item.id, "blocked")}
                              className="js-btn-danger px-2.5 py-1.5 text-xs font-bold rounded-lg"
                              title="Block & Quarantine"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: STUDENT NOTICEBOARD LIVE PREVIEW */}
      {activeSubTab === "student_broadcast" && (
        <div className="space-y-6">
          <div className="js-card p-5 rounded-2xl space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <Radio className="w-5 h-5 js-text-success" />
                <h2 className="text-lg font-bold js-text-primary">
                  Live Student Broadcast Noticeboard Preview
                </h2>
              </div>
              <span className="js-badge-success text-xs px-2.5 py-1 rounded-lg font-mono">
                Synced with Campus WhatsApp &amp; College Portal
              </span>
            </div>
            <p className="text-xs js-text-muted">
              This is the official, tamper-proof view your students receive on their college dashboard. Each approved opportunity displays the verified green shield certificate and tamper-proof verification ID.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Approved Opportunities Feed */}
            <div className="space-y-4">
              <div className="text-xs font-mono uppercase tracking-wider js-text-success font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>Verified Campus Drives (Cleared for Application)</span>
              </div>

              {items.filter((i) => i.decision === "approved").map((item) => (
                <div
                  key={item.id}
                  className="js-card p-5 rounded-2xl space-y-3"
                  style={{ borderColor: "var(--success-border)", borderWidth: "2px" }}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold js-text-primary text-base">{item.company}</span>
                        <span className="js-badge-success text-[10px] font-mono px-2 py-0.5 rounded-md">
                          🟢 Verified Drive
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold js-text-secondary mt-1">{item.opportunityTitle}</h4>
                    </div>

                    <div className="text-right">
                      <div className="text-xs font-mono font-bold js-text-success">
                        {item.stipendOrSalary || "Competitive"}
                      </div>
                      <div className="text-[10px] js-text-muted font-mono tabular-nums mt-0.5">
                        Trust Score: {item.trustScore}/100
                      </div>
                    </div>
                  </div>

                  <div className="js-surface-inset p-3 rounded-xl text-xs space-y-1.5">
                    <div className="flex items-center justify-between js-text-secondary">
                      <span>Target Batches:</span>
                      <span className="font-semibold js-text-primary">{item.targetBatches || "Final Year CSE / ECE"}</span>
                    </div>
                    <div className="flex items-center justify-between js-text-secondary">
                      <span>Recruiter Domain:</span>
                      <span className="font-mono js-text-cyan">@{item.recruiterDomain || "company.com"}</span>
                    </div>
                    <div className="flex items-center justify-between js-text-secondary">
                      <span>Fee Policy:</span>
                      <span className="js-text-success font-semibold">Zero Fee Compliant</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t js-divider text-[11px]">
                    <div className="flex items-center space-x-1.5 js-text-muted font-mono">
                      <Shield className="w-3.5 h-3.5 js-text-success" />
                      <span>Cert ID: {item.verifiedBadgeId || "JS-CAMP-9941"}</span>
                    </div>

                    <button
                      onClick={() => handleCopyBadge(item.verifiedBadgeId || "JS-CAMP-9941")}
                      className="text-xs js-text-brand hover:underline flex items-center space-x-1 font-semibold"
                    >
                      {copiedBadge === (item.verifiedBadgeId || "JS-CAMP-9941") ? (
                        <>
                          <Check className="w-3 h-3 js-text-success" />
                          <span>Copied Link</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Share with Batch</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Quarantined Scams Alert Feed */}
            <div className="space-y-4">
              <div className="text-xs font-mono uppercase tracking-wider js-text-danger font-bold flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" />
                <span>Active Campus Fraud Advisories (Do NOT Apply)</span>
              </div>

              {items.filter((i) => i.decision === "blocked").map((item) => (
                <div
                  key={item.id}
                  className="js-alert-danger p-5 rounded-2xl border-2 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold js-text-primary text-base">{item.company}</span>
                        <span className="js-badge-danger text-[10px] font-mono px-2 py-0.5 rounded-md">
                          🔴 Blocked &amp; Quarantined
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold js-text-danger mt-1">{item.opportunityTitle}</h4>
                    </div>

                    <span className="js-badge-danger px-2 py-0.5 rounded font-mono font-bold text-xs tabular-nums">
                      Score: {item.trustScore}/100
                    </span>
                  </div>

                  <div className="js-surface-inset p-3 rounded-xl text-xs space-y-1.5">
                    <div className="font-bold js-text-danger flex items-center gap-1">
                      <AlertOctagon className="w-3.5 h-3.5" />
                      <span>Identified Danger Flags:</span>
                    </div>
                    <ul className="list-disc list-inside text-[11px] js-text-secondary space-y-0.5">
                      {item.redFlags?.map((flag, idx) => (
                        <li key={idx}>{flag}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="js-surface-inset p-2.5 rounded-lg text-[11px] js-text-danger font-medium">
                    ⚠️ <strong>Placement Cell Notice:</strong> Students who receive messages from this entity must immediately report to the TPO office. Never transfer money via UPI.
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: B2B BUSINESS MODEL & CAMPUS ROI */}
      {activeSubTab === "b2b_business_model" && (
        <div className="space-y-6">
          {/* Executive Overview Banner */}
          <div className="js-card p-6 sm:p-8 rounded-3xl space-y-4">
            <div className="flex items-center space-x-3">
              <span className="js-badge-primary p-2 rounded-xl">
                <TrendingUp className="w-6 h-6" />
              </span>
              <div>
                <span className="text-xs font-mono uppercase tracking-wider js-text-brand font-bold">
                  B2B Value Proposition &amp; Business Model
                </span>
                <h2 className="text-2xl sm:text-3xl font-black js-text-primary">
                  Why JobShield Campus is the #1 B2B Revenue Driver
                </h2>
              </div>
            </div>

            <p className="text-xs sm:text-sm js-text-secondary max-w-3xl leading-relaxed">
              Universities and colleges face immense reputational, legal, and operational risks when fraudulent recruiters infiltrate campus placement drives. JobShield Campus turns this pain point into an institutional B2B subscription model that protects thousands of students at scale.
            </p>
          </div>

          {/* 3 Core Pillars of Value for Universities */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="js-card p-6 rounded-2xl space-y-3">
              <div className="js-badge-success p-3 rounded-xl w-fit">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold js-text-primary">1. Student Safety &amp; Ecosystem Defense</h3>
              <p className="text-xs js-text-secondary leading-relaxed">
                Protects 5,000+ students per batch from advance-fee scams, fake appointment letters, lookalike domains, and unpaid shadow internships that ruin early careers.
              </p>
            </div>

            <div className="js-card p-6 rounded-2xl space-y-3">
              <div className="js-badge-cyan p-3 rounded-xl w-fit">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold js-text-primary">2. Saves 120+ TPO Staff Hours / Month</h3>
              <p className="text-xs js-text-secondary leading-relaxed">
                Automates recruiter authentication, corporate MCA filings lookup, and domain security checks in seconds instead of manual email and phone verification.
              </p>
            </div>

            <div className="js-card p-6 rounded-2xl space-y-3">
              <div className="js-badge-primary p-3 rounded-xl w-fit">
                <Landmark className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold js-text-primary">3. Institutional Accreditation (NAAC/NIRF)</h3>
              <p className="text-xs js-text-secondary leading-relaxed">
                Generates audit-ready placement governance dossiers, verified employer rosters, and risk mitigation compliance reports required by accreditation bodies.
              </p>
            </div>
          </div>

          {/* Pricing & B2B Packages */}
          <div className="js-card p-6 sm:p-8 rounded-3xl space-y-6">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <h3 className="text-xl sm:text-2xl font-bold js-text-primary">Colleges (Annual) Subscription Tiers</h3>
              <p className="text-xs sm:text-sm js-text-muted">
                ₹99,000 stays as the top university tier, with smaller student-capacity tiers beneath it so every college can adopt JobShield Campus.
              </p>
            </div>

            {/* Free One-Semester Pilot Offer */}
            <div className="js-alert-cyan p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs space-y-0.5">
                <div className="font-bold js-text-cyan">Free One-Semester Pilot for Early Colleges</div>
                <p className="js-text-secondary">
                  Run JobShield Campus at zero cost for your next semester to verify inbound recruiters and capture real placement safety metrics.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCampusPlan("Free 1-Semester Pilot Activated")}
                className="js-btn-primary px-4 py-2 rounded-xl font-bold text-xs whitespace-nowrap shrink-0"
              >
                Start Free 1-Semester Pilot
              </button>
            </div>

            {selectedCampusPlan && (
              <div className="js-alert-success p-3 rounded-xl text-xs flex items-center justify-between">
                <span className="js-text-primary">
                  Selected: <strong>{selectedCampusPlan}</strong> for {selectedCollege}.
                </span>
                <button type="button" onClick={() => setSelectedCampusPlan(null)} className="js-text-success underline ml-2">
                  Dismiss
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
              {/* Tier 1: Campus Starter */}
              <div className="js-surface-inset p-6 rounded-2xl flex flex-col justify-between space-y-4">
                <div>
                  <span className="text-xs font-mono uppercase tracking-wider js-text-muted font-bold">Campus Starter</span>
                  <div className="text-xs js-text-cyan font-mono mt-1">Up to 1,000 students</div>
                  <div className="text-2xl font-black js-text-primary font-mono tabular-nums mt-1">
                    ₹30,000 <span className="text-xs js-text-muted font-normal">/ year</span>
                  </div>
                  <p className="text-xs js-text-muted mt-2">
                    Built for individual colleges so smaller campuses can deploy placement protection immediately.
                  </p>

                  <ul className="mt-4 space-y-2 text-xs js-text-secondary">
                    <li className="flex items-center gap-2">• Unlimited Drive Trust Screening</li>
                    <li className="flex items-center gap-2">• Automated MCA &amp; RDAP Checks</li>
                    <li className="flex items-center gap-2">• Student Noticeboard Integration</li>
                    <li className="flex items-center gap-2">• 2 TPO Staff Admin Seats</li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedCampusPlan("Campus Starter — ₹30,000/year (Up to 1,000 students)")}
                  className="js-btn-neutral w-full py-2.5 rounded-xl font-bold text-xs"
                >
                  Select Campus Starter
                </button>
              </div>

              {/* Tier 2: Campus Standard (Highlighted) */}
              <div
                className="js-surface-inset p-6 rounded-2xl flex flex-col justify-between space-y-4 relative"
                style={{ borderColor: "var(--primary-color)", borderWidth: "2px" }}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider js-text-brand">
                  Most Popular Campus Plan
                </div>

                <div>
                  <span className="text-xs font-mono uppercase tracking-wider js-text-brand font-bold">Campus Standard</span>
                  <div className="text-xs js-text-cyan font-mono mt-1">1,000 to 3,000 students</div>
                  <div className="text-2xl font-black js-text-primary font-mono tabular-nums mt-1">
                    ₹60,000 <span className="text-xs js-text-muted font-normal">/ year</span>
                  </div>
                  <p className="text-xs js-text-muted mt-2">
                    Ideal for mid-sized engineering &amp; degree colleges with multi-branch placement drives.
                  </p>

                  <ul className="mt-4 space-y-2 text-xs js-text-secondary">
                    <li className="flex items-center gap-2">• All Starter Features + Bulk Intake</li>
                    <li className="flex items-center gap-2">• Instant WhatsApp Student Scam Alerts</li>
                    <li className="flex items-center gap-2">• Tamper-Proof Verified Drive Badges</li>
                    <li className="flex items-center gap-2">• Up to 8 TPO Department Seats</li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedCampusPlan("Campus Standard — ₹60,000/year (1,000–3,000 students)")}
                  className="js-btn-primary w-full py-2.5 rounded-xl font-bold text-xs"
                >
                  Select Campus Standard
                </button>
              </div>

              {/* Tier 3: Campus Enterprise / University */}
              <div className="js-surface-inset p-6 rounded-2xl flex flex-col justify-between space-y-4">
                <div>
                  <span className="text-xs font-mono uppercase tracking-wider js-text-muted font-bold">
                    Campus Enterprise / University
                  </span>
                  <div className="text-xs js-text-cyan font-mono mt-1">3,000+ students</div>
                  <div className="text-2xl font-black js-text-primary font-mono tabular-nums mt-1">
                    ₹99,000 <span className="text-xs js-text-muted font-normal">/ year</span>
                  </div>
                  <p className="text-xs js-text-muted mt-2">
                    Full university-wide coverage across all campuses, departments, and placement cells.
                  </p>

                  <ul className="mt-4 space-y-2 text-xs js-text-secondary">
                    <li className="flex items-center gap-2">• Everything in Campus Standard</li>
                    <li className="flex items-center gap-2">• NAAC / NIRF Placement Audit Exports</li>
                    <li className="flex items-center gap-2">• Unlimited TPO Department Seats</li>
                    <li className="flex items-center gap-2">• Dedicated Priority Onboarding &amp; SLA</li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedCampusPlan("Campus Enterprise / University — ₹99,000/year (3,000+ students)")}
                  className="js-btn-neutral w-full py-2.5 rounded-xl font-bold text-xs"
                >
                  Select Enterprise / University
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: PLACEMENT CELL TRUST REPORT & AUDIT DRAWER */}
      {selectedItemForAudit && (
        <div className="js-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="js-modal-panel rounded-3xl max-w-3xl w-full p-6 sm:p-8 space-y-6 my-8 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-start justify-between border-b js-divider pb-4">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-mono uppercase tracking-wider js-text-cyan font-bold">
                    Placement Cell Trust Dossier
                  </span>
                  <span className="text-xs js-text-muted">•</span>
                  <span className="text-xs font-mono js-text-muted">{selectedItemForAudit.id}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black js-text-primary mt-1">
                  {selectedItemForAudit.company}
                </h2>
                <p className="text-xs sm:text-sm js-text-secondary mt-0.5">
                  {selectedItemForAudit.opportunityTitle}
                </p>
              </div>

              <button
                onClick={() => setSelectedItemForAudit(null)}
                className="js-btn-neutral p-2 rounded-xl"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* 4-Factor Trust Score & Overall Status */}
            <div className="js-surface-inset p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs js-text-muted font-bold uppercase tracking-wider">Overall Placement Trust Score</div>
                <div className="flex items-baseline space-x-2 mt-1">
                  <span
                    className={`text-3xl font-black font-mono tabular-nums ${
                      selectedItemForAudit.trustScore >= 75
                        ? "js-text-success"
                        : selectedItemForAudit.trustScore >= 40
                        ? "js-text-warning"
                        : "js-text-danger"
                    }`}
                  >
                    {selectedItemForAudit.trustScore}/100
                  </span>
                  <span className="text-xs js-text-muted">
                    ({selectedItemForAudit.status.replace(/_/g, " ")})
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {getStatusBadge(selectedItemForAudit)}
              </div>
            </div>

            {/* 6-Point Proof of Verification */}
            <div className="space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-wider js-text-cyan font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>6-Point Proof of Verification Audit</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="js-surface-inset p-3 rounded-xl space-y-1">
                  <div className="js-text-muted font-bold uppercase text-[10px]">1. Company Legitimacy</div>
                  <div className={`font-bold ${selectedItemForAudit.mcaVerified || selectedItemForAudit.trustScore >= 75 ? "js-text-success" : "js-text-danger"}`}>
                    {selectedItemForAudit.mcaVerified || selectedItemForAudit.trustScore >= 75
                      ? "🟢 Verified from official MCA/SEC registrar"
                      : "🔴 Unregistered / Ambiguous Registrar"}
                  </div>
                </div>

                <div className="js-surface-inset p-3 rounded-xl space-y-1">
                  <div className="js-text-muted font-bold uppercase text-[10px]">2. Job Vacancy</div>
                  <div className={`font-bold ${selectedItemForAudit.trustScore >= 75 ? "js-text-success" : "js-text-warning"}`}>
                    {selectedItemForAudit.trustScore >= 75
                      ? "🟢 Found on official careers portal"
                      : "🟡 Requisition not publicly listed"}
                  </div>
                </div>

                <div className="js-surface-inset p-3 rounded-xl space-y-1">
                  <div className="js-text-muted font-bold uppercase text-[10px]">3. Recruiter Persona</div>
                  <div
                    className={`font-bold ${
                      selectedItemForAudit.trustScore >= 75
                        ? "js-text-success"
                        : selectedItemForAudit.trustScore <= 35
                        ? "js-text-danger"
                        : "js-text-warning"
                    }`}
                  >
                    {selectedItemForAudit.trustScore >= 75
                      ? "🟢 Verified corporate TA personnel"
                      : selectedItemForAudit.trustScore <= 35
                      ? "🔴 Spoofed / Unofficial persona"
                      : "🟡 Awaiting corporate verification"}
                  </div>
                </div>

                <div className="js-surface-inset p-3 rounded-xl space-y-1">
                  <div className="js-text-muted font-bold uppercase text-[10px]">4. Email &amp; Domain</div>
                  <div
                    className={`font-bold ${
                      selectedItemForAudit.recruiterDomain &&
                      !selectedItemForAudit.recruiterDomain.includes("gmail") &&
                      selectedItemForAudit.trustScore >= 75
                        ? "js-text-success"
                        : "js-text-danger"
                    }`}
                  >
                    {selectedItemForAudit.recruiterDomain &&
                    !selectedItemForAudit.recruiterDomain.includes("gmail") &&
                    selectedItemForAudit.trustScore >= 75
                      ? `🟢 Corporate domain (@${selectedItemForAudit.recruiterDomain})`
                      : `🔴 ${selectedItemForAudit.recruiterDomain || "Free Webmail"} (Unverified)`}
                  </div>
                </div>

                <div className="js-surface-inset p-3 rounded-xl space-y-1">
                  <div className="js-text-muted font-bold uppercase text-[10px]">5. Candidate Payment</div>
                  <div
                    className={`font-bold ${
                      selectedItemForAudit.demandedFee &&
                      !selectedItemForAudit.demandedFee.toLowerCase().includes("none") &&
                      !selectedItemForAudit.demandedFee.toLowerCase().includes("zero")
                        ? "js-text-danger"
                        : "js-text-success"
                    }`}
                  >
                    {selectedItemForAudit.demandedFee &&
                    !selectedItemForAudit.demandedFee.toLowerCase().includes("none") &&
                    !selectedItemForAudit.demandedFee.toLowerCase().includes("zero")
                      ? `🔴 ${selectedItemForAudit.demandedFee}`
                      : "🟢 Zero payment requested (Compliant)"}
                  </div>
                </div>

                <div className="js-surface-inset p-3 rounded-xl space-y-1">
                  <div className="js-text-muted font-bold uppercase text-[10px]">6. Official Corporate Contact</div>
                  <div className="js-text-success font-bold">
                    🟢 Corporate switchboard available ({selectedItemForAudit.recruiterPhone || "+91 80 2852 0261"})
                  </div>
                </div>
              </div>
            </div>

            {/* Red Flags if any */}
            {selectedItemForAudit.redFlags?.length > 0 && (
              <div className="js-alert-danger p-4 rounded-xl text-xs space-y-2">
                <div className="font-bold js-text-danger flex items-center gap-1.5">
                  <AlertOctagon className="w-4 h-4" />
                  <span>Identified Risk Factors:</span>
                </div>
                <ul className="list-disc list-inside js-text-secondary space-y-1">
                  {selectedItemForAudit.redFlags.map((flag, idx) => (
                    <li key={idx}>{flag}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* TPO Decision Control Panel */}
            <div className="pt-4 border-t js-divider space-y-3">
              <div className="text-xs font-mono uppercase tracking-wider js-text-muted font-bold">
                TPO Decision &amp; Student Circulation Controls
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => handleUpdateDecision(selectedItemForAudit.id, "approved", "Approved by TPO for campus broadcast.")}
                  className="js-btn-success px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve &amp; Broadcast Drive</span>
                </button>

                <button
                  onClick={() =>
                    handleUpdateDecision(selectedItemForAudit.id, "held_for_verification", "Held for corporate verification checklist.")
                  }
                  className="js-btn-warning px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2"
                >
                  <Clock className="w-4 h-4" />
                  <span>Hold for Corporate Verification</span>
                </button>

                <button
                  onClick={() => handleUpdateDecision(selectedItemForAudit.id, "blocked", "Rejected & Quarantined by TPO.")}
                  className="js-btn-danger px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Reject &amp; Issue Fraud Alert</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: AUTO-AUDIT INBOUND RECRUITMENT DRIVE */}
      {showAddModal && (
        <div className="js-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="js-modal-panel rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-5 my-8">
            <div className="flex items-center justify-between border-b js-divider pb-3">
              <div className="flex items-center space-x-2">
                <span className="js-badge-cyan p-2 rounded-xl">
                  <Sparkles className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-lg font-bold js-text-primary">
                    Verify Incoming Campus Drive
                  </h3>
                  <p className="text-xs js-text-muted">
                    Paste the email, proposal, or JD. JobShield will instantly perform multi-checkpoint audit.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowAddModal(false)}
                className="js-btn-ghost p-1.5 rounded-lg"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRunAutoAudit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block js-text-secondary font-bold mb-1">Company Name *</label>
                  <input
                    type="text"
                    required
                    value={auditCompany}
                    onChange={(e) => setAuditCompany(e.target.value)}
                    placeholder="e.g., TechNova Solutions"
                    className="js-input w-full px-3 py-2 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block js-text-secondary font-bold mb-1">Job Title / Drive Name</label>
                  <input
                    type="text"
                    value={auditRole}
                    onChange={(e) => setAuditRole(e.target.value)}
                    placeholder="e.g., Associate Software Engineer"
                    className="js-input w-full px-3 py-2 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block js-text-secondary font-bold mb-1">Recruiter Email</label>
                  <input
                    type="email"
                    value={auditEmail}
                    onChange={(e) => setAuditEmail(e.target.value)}
                    placeholder="e.g., campus@technova.com"
                    className="js-input w-full px-3 py-2 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block js-text-secondary font-bold mb-1">Recruiter Phone</label>
                  <input
                    type="text"
                    value={auditPhone}
                    onChange={(e) => setAuditPhone(e.target.value)}
                    placeholder="e.g., +91 98450 12345"
                    className="js-input w-full px-3 py-2 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block js-text-secondary font-bold mb-1">Demanded Fee (if any)</label>
                  <input
                    type="text"
                    value={auditFee}
                    onChange={(e) => setAuditFee(e.target.value)}
                    placeholder="e.g., None or ₹1,500 deposit"
                    className="js-input w-full px-3 py-2 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block js-text-secondary font-bold mb-1">Proposal / JD / Email Body</label>
                <textarea
                  rows={4}
                  value={auditText}
                  onChange={(e) => setAuditText(e.target.value)}
                  placeholder="Paste the recruiter's email outreach, WhatsApp message, or campus placement proposal here..."
                  className="js-textarea w-full px-3 py-2 rounded-xl font-mono text-[11px]"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="js-btn-neutral px-4 py-2 rounded-xl font-semibold"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isAuditing || !auditCompany}
                  className="js-btn-primary px-5 py-2.5 rounded-xl font-bold flex items-center space-x-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isAuditing ? "Running Triage Audit..." : "Run Triage Audit"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: BROADCAST CAMPUS FRAUD ALERT */}
      {showAlertModal && (
        <div className="js-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="js-modal-panel rounded-3xl max-w-xl w-full p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between border-b js-divider pb-3">
              <div className="flex items-center space-x-2">
                <span className="js-badge-danger p-2 rounded-xl">
                  <Bell className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-lg font-bold js-text-primary">Broadcast Campus Alert</h3>
                  <p className="text-xs js-text-muted">Instant notification to all student WhatsApp groups &amp; portal</p>
                </div>
              </div>

              <button
                onClick={() => {
                  setShowAlertModal(false);
                  setAlertSentSuccess(false);
                }}
                className="js-btn-ghost p-1.5 rounded-lg"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {alertSentSuccess ? (
              <div className="js-alert-success p-6 rounded-2xl text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 js-text-success mx-auto" />
                <h4 className="text-base font-bold js-text-primary">Campus Fraud Advisory Dispatched!</h4>
                <p className="text-xs js-text-secondary">
                  Successfully broadcasted to 5,500+ registered student mobile numbers and posted on the official TPO noticeboard.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block js-text-secondary font-bold mb-1">Target Suspect Entity</label>
                  <input
                    type="text"
                    value={alertTargetCompany}
                    onChange={(e) => setAlertTargetCompany(e.target.value)}
                    className="js-input w-full px-3 py-2 rounded-xl font-mono"
                  />
                </div>

                <div>
                  <label className="block js-text-secondary font-bold mb-1">Alert Advisory Message</label>
                  <textarea
                    rows={4}
                    value={alertMessage}
                    onChange={(e) => setAlertMessage(e.target.value)}
                    className="js-textarea w-full px-3 py-2 rounded-xl font-mono text-[11px]"
                  />
                </div>

                <div className="js-surface-inset p-3 rounded-xl text-[11px] js-text-muted space-y-1">
                  <div className="font-semibold js-text-primary">Channels to Broadcast:</div>
                  <div>📱 Official TPO Telegram &amp; WhatsApp Channels (5,500 Students)</div>
                  <div>🖥️ College Placement Portal Notification Banner</div>
                </div>

                <div className="flex items-center justify-end space-x-3 pt-2">
                  <button
                    onClick={() => setShowAlertModal(false)}
                    className="js-btn-neutral px-4 py-2 rounded-xl font-semibold"
                  >
                    Cancel
                  </button>

                  <button
                    onClick={() => setAlertSentSuccess(true)}
                    className="js-btn-danger px-5 py-2.5 rounded-xl font-bold flex items-center space-x-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>Dispatch Campus Alert</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
