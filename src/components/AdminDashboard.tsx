import React, { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Inbox,
  ShieldAlert,
  Eye,
  GraduationCap,
  BarChart3,
  ScrollText,
  RefreshCw,
  LogOut,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  Plus,
  Search,
  ArrowLeft,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { JobShieldLogo } from "./JobShieldLogo";

type AdminSection =
  | "analytics"
  | "employers"
  | "disputes"
  | "reports"
  | "entities"
  | "colleges"
  | "audit_logs";

interface AnalyticsData {
  totalUsers: number;
  roleCounts: { candidate: number; employer: number; college: number };
  employers: { total: number; verified: number; pendingReview: number; rejectedOrRevoked: number };
  disputes: { total: number; open: number; resolved: number };
  reports: { total: number; highRisk: number; channelBreakdown: Record<string, number> };
  entities: { totalWatched: number; totalVictimReports: number };
  colleges: { totalAccounts: number; pendingApprovals: number; approvedAccounts: number; campusDrivesScreened: number };
  auditLogsCount: number;
}

interface EmployerItem {
  id: string;
  ownerUid: string;
  companyName: string;
  officialWebsite: string;
  careersUrl: string;
  officialDomain: string;
  industry: string;
  headquarters: string;
  verifiedStatus: string;
  verificationMethod: string;
  moderationReason?: string;
  reviewedBy?: string;
  createdAt: string;
  source: string;
}

interface DisputeItem {
  id: string;
  submittedByUid: string;
  companyName: string;
  domainOrEntity: string;
  contactEmail: string;
  reason: string;
  status: string;
  adminNotes?: string;
  resolvedBy?: string;
  createdAt: string;
  source: string;
}

interface ReportItem {
  id: string;
  claimedCompany: string;
  channel: string;
  scamType: string;
  riskScore: number;
  redactedSummary: string;
  recruiterContact?: string;
  reportsCount?: number;
  moderationStatus: string;
  moderationNotes?: string;
  moderatedBy?: string;
  createdAt: string;
  source: string;
}

interface EntityItem {
  id: string;
  type: string;
  maskedPreview: string;
  reportCount: number;
  lastClaimedCompany: string;
  watchlistStatus: string;
  watchlistReason?: string;
  updatedByAdmin?: string;
  lastSeen: string;
  source: string;
}

interface CollegeItem {
  uid: string;
  name: string;
  email: string;
  organization: string;
  approvalStatus: string;
  approvalReason?: string;
  reviewedBy?: string;
  createdAt: string;
  source: string;
}

interface AuditLogItem {
  id: string;
  adminUid: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
  reason: string;
  previousValue?: string;
  newValue?: string;
  createdAt: string;
}

interface AdminDashboardProps {
  onExitAdminView: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onExitAdminView }) => {
  const { user, getIdToken, signOutUser } = useAuth();
  const [section, setSection] = useState<AdminSection>("analytics");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [employers, setEmployers] = useState<EmployerItem[]>([]);
  const [disputes, setDisputes] = useState<DisputeItem[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [entities, setEntities] = useState<EntityItem[]>([]);
  const [colleges, setColleges] = useState<CollegeItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);

  // Filter & Search States
  const [searchTerm, setSearchTerm] = useState("");
  const [employerFilter, setEmployerFilter] = useState<string>("all");
  const [disputeFilter, setDisputeFilter] = useState<string>("all");
  const [reportFilter, setReportFilter] = useState<string>("all");
  const [entityFilter, setEntityFilter] = useState<string>("all");
  const [collegeFilter, setCollegeFilter] = useState<string>("all");
  const [auditFilter, setAuditFilter] = useState<string>("all");

  // Pending Reason Prompt Modal State
  const [pendingAction, setPendingAction] = useState<{
    title: string;
    targetLabel: string;
    actionLabel: string;
    tone: "emerald" | "amber" | "rose";
    defaultReason: string;
    onConfirm: (reason: string) => Promise<void>;
  } | null>(null);
  const [actionReason, setActionReason] = useState("");
  const [isMutating, setIsMutating] = useState(false);

  // Add Watchlist Form
  const [newWatchType, setNewWatchType] = useState<"UPI" | "phone" | "email" | "domain" | "URL">("UPI");
  const [newWatchValue, setNewWatchValue] = useState("");
  const [newWatchCompany, setNewWatchCompany] = useState("");
  const [newWatchReason, setNewWatchReason] = useState("");

  const authedFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const token = await getIdToken();
      if (!token) throw new Error("Missing authentication token.");
      const res = await fetch(url, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(options.headers || {}),
          Authorization: `Bearer ${token}`,
        },
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || `Request failed (${res.status})`);
      }
      return json;
    },
    [getIdToken]
  );

  const loadAllAdminData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [anRes, empRes, dispRes, repRes, entRes, colRes, audRes] = await Promise.all([
        authedFetch("/api/admin/analytics"),
        authedFetch("/api/admin/employers"),
        authedFetch("/api/admin/disputes"),
        authedFetch("/api/admin/reports"),
        authedFetch("/api/admin/entities"),
        authedFetch("/api/admin/colleges"),
        authedFetch("/api/admin/audit-logs"),
      ]);
      setAnalytics(anRes.analytics || null);
      setEmployers(empRes.employers || []);
      setDisputes(dispRes.disputes || []);
      setReports(repRes.reports || []);
      setEntities(entRes.entities || []);
      setColleges(colRes.colleges || []);
      setAuditLogs(audRes.logs || []);
    } catch (err: any) {
      setError(err?.message || "Failed to load protected operations data.");
    } finally {
      setLoading(false);
    }
  }, [authedFetch]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const openReasonPrompt = (cfg: {
    title: string;
    targetLabel: string;
    actionLabel: string;
    tone: "emerald" | "amber" | "rose";
    defaultReason: string;
    onConfirm: (reason: string) => Promise<void>;
  }) => {
    setActionReason(cfg.defaultReason);
    setPendingAction(cfg);
  };

  const executePendingAction = async () => {
    if (!pendingAction) return;
    if (actionReason.trim().length < 3) {
      setError("Please enter a specific reason (at least 3 characters) before submitting.");
      return;
    }
    setIsMutating(true);
    setError(null);
    try {
      await pendingAction.onConfirm(actionReason.trim());
      setNotice(`Completed: ${pendingAction.title} (${pendingAction.targetLabel}). Audit entry logged.`);
      setPendingAction(null);
      await loadAllAdminData();
    } catch (err: any) {
      setError(err?.message || "Admin action failed.");
    } finally {
      setIsMutating(false);
    }
  };

  const handleAddWatchlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newWatchValue.trim().length < 3 || newWatchReason.trim().length < 3) {
      setError("Provide both an entity value and a reason (min 3 characters).");
      return;
    }
    setIsMutating(true);
    setError(null);
    try {
      await authedFetch("/api/admin/entities/add-watchlist", {
        method: "POST",
        body: JSON.stringify({
          type: newWatchType,
          value: newWatchValue.trim(),
          claimedCompany: newWatchCompany.trim(),
          watchlistStatus: "blacklisted",
          reason: newWatchReason.trim(),
        }),
      });
      setNewWatchValue("");
      setNewWatchCompany("");
      setNewWatchReason("");
      setNotice("Added entity to protected watchlist and recorded audit log.");
      await loadAllAdminData();
    } catch (err: any) {
      setError(err?.message || "Could not add entity to watchlist.");
    } finally {
      setIsMutating(false);
    }
  };

  const navItems: Array<{ id: AdminSection; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: "analytics", label: "Analytics", icon: <BarChart3 className="w-4 h-4" /> },
    {
      id: "employers",
      label: "Employer Queue",
      icon: <Building2 className="w-4 h-4" />,
      badge: employers.filter((e) => e.verifiedStatus === "pending" || e.verifiedStatus === "manual_review").length,
    },
    {
      id: "disputes",
      label: "Disputes Inbox",
      icon: <Inbox className="w-4 h-4" />,
      badge: disputes.filter((d) => d.status === "submitted" || d.status === "under_review").length,
    },
    {
      id: "reports",
      label: "Report Moderation",
      icon: <ShieldAlert className="w-4 h-4" />,
      badge: reports.length,
    },
    {
      id: "entities",
      label: "Entity Watchlist",
      icon: <Eye className="w-4 h-4" />,
      badge: entities.length,
    },
    {
      id: "colleges",
      label: "College Approvals",
      icon: <GraduationCap className="w-4 h-4" />,
      badge: colleges.filter((c) => c.approvalStatus === "pending").length,
    },
    {
      id: "audit_logs",
      label: "Audit Log",
      icon: <ScrollText className="w-4 h-4" />,
      badge: auditLogs.length,
    },
  ];

  const qLower = searchTerm.toLowerCase().trim();

  const statusBadgeClass = (st: string) => {
    const s = st.toLowerCase();
    if (["verified", "approved", "resolved", "verified_scam", "cleared"].includes(s)) {
      return "js-badge-success";
    }
    if (["pending", "manual_review", "submitted", "under_review", "pending_review", "monitored"].includes(s)) {
      return "js-badge-warning";
    }
    return "js-badge-danger";
  };

  return (
    <div id="hidden-admin-dashboard" className="js-page min-h-screen flex flex-col">
      {/* Top Protected Console Header */}
      <header className="js-header sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <JobShieldLogo size={34} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-bold js-text-primary font-mono">
                  JOBSHIELD OPERATIONS CONSOLE
                </span>
                <span className="js-badge-success inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold">
                  <Lock className="w-3 h-3" />
                  <span>PROTECTED</span>
                </span>
              </div>
              <div className="text-[11px] js-text-muted font-mono">
                Signed in: {user?.email}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadAllAdminData}
              disabled={loading}
              className="js-btn-neutral px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={onExitAdminView}
              className="js-btn-neutral px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Public View</span>
            </button>
            <button
              type="button"
              onClick={signOutUser}
              className="js-btn-danger px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 space-y-6">
        {/* Sub-Navigation Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="js-card flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl">
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  id={`admin-tab-${item.id}`}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    active ? "js-nav-item-active" : "js-nav-item"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {typeof item.badge === "number" && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums ${
                        active ? "js-badge-primary" : "js-badge-neutral"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-4 h-4 js-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter records..."
              className="js-input w-full pl-9 pr-3 py-2 rounded-xl text-xs"
            />
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="js-alert-danger p-3.5 rounded-xl text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 js-text-danger shrink-0" />
              <span className="js-text-danger">{error}</span>
            </div>
            <button type="button" onClick={() => setError(null)} className="text-xs js-text-danger underline">
              Dismiss
            </button>
          </div>
        )}
        {notice && (
          <div className="js-alert-success p-3.5 rounded-xl text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 js-text-success shrink-0" />
              <span className="js-text-primary">{notice}</span>
            </div>
            <button type="button" onClick={() => setNotice(null)} className="text-xs js-text-success underline">
              Dismiss
            </button>
          </div>
        )}

        {/* 1. ANALYTICS SECTION */}
        {section === "analytics" && analytics && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="js-card p-5 rounded-2xl space-y-2">
                <div className="text-xs js-text-muted font-semibold">Employer Verification Queue</div>
                <div className="text-3xl font-extrabold js-text-primary font-mono tabular-nums">
                  {analytics.employers.verified}
                  <span className="text-sm font-normal js-text-muted ml-1.5">verified</span>
                </div>
                <div className="text-xs js-text-warning font-mono">
                  {analytics.employers.pendingReview} awaiting review • {analytics.employers.rejectedOrRevoked} rejected/revoked
                </div>
              </div>

              <div className="js-card p-5 rounded-2xl space-y-2">
                <div className="text-xs js-text-muted font-semibold">Disputes &amp; Appeals Inbox</div>
                <div className="text-3xl font-extrabold js-text-cyan font-mono tabular-nums">
                  {analytics.disputes.open}
                  <span className="text-sm font-normal js-text-muted ml-1.5">open</span>
                </div>
                <div className="text-xs js-text-muted font-mono">
                  {analytics.disputes.resolved} resolved • {analytics.disputes.total} total filed
                </div>
              </div>

              <div className="js-card p-5 rounded-2xl space-y-2">
                <div className="text-xs js-text-muted font-semibold">Scam Reports &amp; Entities</div>
                <div className="text-3xl font-extrabold js-text-danger font-mono tabular-nums">
                  {analytics.reports.total}
                  <span className="text-sm font-normal js-text-muted ml-1.5">reports</span>
                </div>
                <div className="text-xs js-text-muted font-mono">
                  {analytics.entities.totalWatched} watched handles ({analytics.entities.totalVictimReports} hits)
                </div>
              </div>

              <div className="js-card p-5 rounded-2xl space-y-2">
                <div className="text-xs js-text-muted font-semibold">College Placement Cells</div>
                <div className="text-3xl font-extrabold js-text-success font-mono tabular-nums">
                  {analytics.colleges.approvedAccounts}
                  <span className="text-sm font-normal js-text-muted ml-1.5">approved</span>
                </div>
                <div className="text-xs js-text-warning font-mono">
                  {analytics.colleges.pendingApprovals} pending • {analytics.colleges.campusDrivesScreened} drives screened
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="js-card p-6 rounded-2xl space-y-4">
                <h2 className="text-sm font-bold js-text-primary">Scam Report Channel Breakdown</h2>
                <div className="space-y-3">
                  {Object.entries(analytics.reports.channelBreakdown).map(([ch, rawCount]) => {
                    const count = Number(rawCount) || 0;
                    const counts = (Object.values(analytics.reports.channelBreakdown) as unknown[]).map(
                      (v) => Number(v) || 0
                    );
                    const max = Math.max(1, ...counts);
                    const pct = Math.round((count / max) * 100);
                    return (
                      <div key={ch} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="js-text-secondary font-medium">{ch}</span>
                          <span className="font-mono tabular-nums js-text-primary font-bold">{count}</span>
                        </div>
                        <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: "var(--bg-elevated)" }}>
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, backgroundColor: "var(--accent-color)" }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="js-card p-6 rounded-2xl space-y-4">
                <h2 className="text-sm font-bold js-text-primary">Account Roles &amp; Governance Summary</h2>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="js-surface-inset p-4 rounded-xl">
                    <div className="text-2xl font-bold js-text-success font-mono tabular-nums">
                      {analytics.roleCounts.candidate}
                    </div>
                    <div className="text-xs js-text-muted mt-1">Candidates</div>
                  </div>
                  <div className="js-surface-inset p-4 rounded-xl">
                    <div className="text-2xl font-bold js-text-brand font-mono tabular-nums">
                      {analytics.roleCounts.employer}
                    </div>
                    <div className="text-xs js-text-muted mt-1">Employers</div>
                  </div>
                  <div className="js-surface-inset p-4 rounded-xl">
                    <div className="text-2xl font-bold js-text-cyan font-mono tabular-nums">
                      {analytics.roleCounts.college}
                    </div>
                    <div className="text-xs js-text-muted mt-1">Colleges</div>
                  </div>
                </div>
                <div className="js-surface-inset p-3.5 rounded-xl flex items-center justify-between text-xs">
                  <span className="js-text-secondary">Immutable Audit Log Entries Recorded</span>
                  <button
                    type="button"
                    onClick={() => setSection("audit_logs")}
                    className="font-mono font-bold js-text-success hover:underline tabular-nums"
                  >
                    {analytics.auditLogsCount} events →
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. EMPLOYER VERIFICATION QUEUE */}
        {section === "employers" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold js-text-primary">Employer Verification Queue</h2>
                <p className="text-xs js-text-muted">
                  Approve pending corporate domains, reject impersonators, or revoke badges with documented reasons.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {["all", "pending", "verified", "rejected"].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setEmployerFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                      employerFilter === f ? "js-nav-item-active" : "js-btn-neutral"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {employers
                .filter((e) => {
                  const matchesSearch =
                    !qLower ||
                    e.companyName.toLowerCase().includes(qLower) ||
                    e.officialDomain.toLowerCase().includes(qLower);
                  if (!matchesSearch) return false;
                  if (employerFilter === "all") return true;
                  if (employerFilter === "pending") {
                    return e.verifiedStatus === "pending" || e.verifiedStatus === "manual_review";
                  }
                  if (employerFilter === "rejected") {
                    return e.verifiedStatus === "rejected" || e.verifiedStatus === "revoked";
                  }
                  return e.verifiedStatus === employerFilter;
                })
                .map((emp) => (
                  <div
                    key={emp.id}
                    className="js-card p-5 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold js-text-primary">{emp.companyName}</h3>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase ${statusBadgeClass(
                            emp.verifiedStatus
                          )}`}
                        >
                          {emp.verifiedStatus}
                        </span>
                        <span className="text-[11px] font-mono js-text-muted">
                          method: {emp.verificationMethod}
                        </span>
                      </div>
                      <div className="text-xs js-text-secondary font-mono">
                        {emp.officialDomain} • {emp.industry} • {emp.headquarters}
                      </div>
                      {emp.moderationReason && (
                        <div className="js-alert-warning text-xs rounded-lg px-3 py-1.5 mt-1">
                          Reason: {emp.moderationReason} {emp.reviewedBy ? `(${emp.reviewedBy})` : ""}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          openReasonPrompt({
                            title: "Approve Employer Verification",
                            targetLabel: emp.companyName,
                            actionLabel: "Approve Employer",
                            tone: "emerald",
                            defaultReason: "Confirmed official corporate domain and zero-fee compliance.",
                            onConfirm: async (reason) => {
                              await authedFetch(`/api/admin/employers/${emp.id}/decision`, {
                                method: "POST",
                                body: JSON.stringify({ action: "approve", reason }),
                              });
                            },
                          })
                        }
                        className="js-btn-success px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openReasonPrompt({
                            title: "Reject Employer Application",
                            targetLabel: emp.companyName,
                            actionLabel: "Reject with Reason",
                            tone: "amber",
                            defaultReason: "Domain ownership or MCA incorporation records could not be validated.",
                            onConfirm: async (reason) => {
                              await authedFetch(`/api/admin/employers/${emp.id}/decision`, {
                                method: "POST",
                                body: JSON.stringify({ action: "reject", reason }),
                              });
                            },
                          })
                        }
                        className="js-btn-warning px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openReasonPrompt({
                            title: "Revoke Verified Employer Badge",
                            targetLabel: emp.companyName,
                            actionLabel: "Revoke Badge",
                            tone: "rose",
                            defaultReason: "Multiple candidate fee-demand complaints or domain compromise detected.",
                            onConfirm: async (reason) => {
                              await authedFetch(`/api/admin/employers/${emp.id}/decision`, {
                                method: "POST",
                                body: JSON.stringify({ action: "revoke", reason }),
                              });
                            },
                          })
                        }
                        className="js-btn-danger px-3 py-1.5 rounded-lg text-xs font-bold"
                      >
                        Revoke
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 3. DISPUTES INBOX */}
        {section === "disputes" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold js-text-primary">Disputes &amp; False-Flag Appeals Inbox</h2>
                <p className="text-xs js-text-muted">
                  Review appeals submitted by companies or domains flagged during verification scans.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {["all", "submitted", "under_review", "resolved", "rejected"].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setDisputeFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                      disputeFilter === f ? "js-nav-item-active" : "js-btn-neutral"
                    }`}
                  >
                    {f.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {disputes
                .filter((d) => {
                  const matchesSearch =
                    !qLower ||
                    d.companyName.toLowerCase().includes(qLower) ||
                    d.domainOrEntity.toLowerCase().includes(qLower) ||
                    d.reason.toLowerCase().includes(qLower);
                  if (!matchesSearch) return false;
                  return disputeFilter === "all" || d.status === disputeFilter;
                })
                .map((disp) => (
                  <div
                    key={disp.id}
                    className="js-card p-5 rounded-2xl space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold js-text-primary">{disp.companyName}</h3>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase ${statusBadgeClass(
                            disp.status
                          )}`}
                        >
                          {disp.status}
                        </span>
                        <span className="text-xs font-mono js-text-cyan">{disp.domainOrEntity}</span>
                      </div>
                      <span className="text-xs font-mono js-text-muted">{disp.contactEmail}</span>
                    </div>

                    <p className="js-surface-inset text-xs js-text-secondary leading-relaxed p-3.5 rounded-xl">
                      {disp.reason}
                    </p>

                    {disp.adminNotes && (
                      <div className="js-alert-success text-xs rounded-lg px-3 py-2">
                        Admin Note: {disp.adminNotes} {disp.resolvedBy ? `— ${disp.resolvedBy}` : ""}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          openReasonPrompt({
                            title: "Move Dispute to Under Review",
                            targetLabel: disp.companyName,
                            actionLabel: "Set Under Review",
                            tone: "amber",
                            defaultReason: "Requesting DNS TXT record proof and corporate CIN registration certificate.",
                            onConfirm: async (reason) => {
                              await authedFetch(`/api/admin/disputes/${disp.id}/decision`, {
                                method: "POST",
                                body: JSON.stringify({ status: "under_review", adminNotes: reason }),
                              });
                            },
                          })
                        }
                        className="js-btn-warning px-3 py-1.5 rounded-lg text-xs font-bold"
                      >
                        Mark Under Review
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openReasonPrompt({
                            title: "Resolve Dispute",
                            targetLabel: disp.companyName,
                            actionLabel: "Resolve Dispute",
                            tone: "emerald",
                            defaultReason: "Verified corporate ownership and cleared mistaken impersonation flag.",
                            onConfirm: async (reason) => {
                              await authedFetch(`/api/admin/disputes/${disp.id}/decision`, {
                                method: "POST",
                                body: JSON.stringify({ status: "resolved", adminNotes: reason }),
                              });
                            },
                          })
                        }
                        className="js-btn-success px-3 py-1.5 rounded-lg text-xs font-bold"
                      >
                        Resolve Appeal
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openReasonPrompt({
                            title: "Reject Dispute Appeal",
                            targetLabel: disp.companyName,
                            actionLabel: "Reject Appeal",
                            tone: "rose",
                            defaultReason: "Insufficient ownership proof; advance-fee indicators remain active.",
                            onConfirm: async (reason) => {
                              await authedFetch(`/api/admin/disputes/${disp.id}/decision`, {
                                method: "POST",
                                body: JSON.stringify({ status: "rejected", adminNotes: reason }),
                              });
                            },
                          })
                        }
                        className="js-btn-danger px-3 py-1.5 rounded-lg text-xs font-bold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 4. SCAM REPORT MODERATION */}
        {section === "reports" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold js-text-primary">Scam Report Moderation</h2>
                <p className="text-xs js-text-muted">
                  Verify legitimate community warnings, dismiss abusive/false reports, or remove spam entries.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {["all", "pending_review", "verified_scam", "dismissed"].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setReportFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                      reportFilter === f ? "js-nav-item-active" : "js-btn-neutral"
                    }`}
                  >
                    {f.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {reports
                .filter((r) => {
                  const matchesSearch =
                    !qLower ||
                    r.claimedCompany.toLowerCase().includes(qLower) ||
                    r.scamType.toLowerCase().includes(qLower) ||
                    r.redactedSummary.toLowerCase().includes(qLower);
                  if (!matchesSearch) return false;
                  return reportFilter === "all" || r.moderationStatus === reportFilter;
                })
                .map((rep) => (
                  <div
                    key={rep.id}
                    className="js-card p-5 rounded-2xl space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold js-text-primary">{rep.claimedCompany}</h3>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase ${statusBadgeClass(
                            rep.moderationStatus
                          )}`}
                        >
                          {rep.moderationStatus}
                        </span>
                        <span className="text-xs font-mono js-text-muted">{rep.channel}</span>
                      </div>
                      <span className="text-xs font-mono tabular-nums font-bold js-text-danger">
                        Risk Score: {rep.riskScore}/100
                      </span>
                    </div>

                    <div className="text-xs font-semibold js-text-secondary">{rep.scamType}</div>
                    <p className="js-surface-inset text-xs js-text-secondary leading-relaxed p-3 rounded-xl">
                      {rep.redactedSummary}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          openReasonPrompt({
                            title: "Confirm Verified Scam Report",
                            targetLabel: rep.claimedCompany,
                            actionLabel: "Verify Scam",
                            tone: "emerald",
                            defaultReason: "Matches confirmed fee-extortion pattern and recruiter impersonation indicators.",
                            onConfirm: async (reason) => {
                              await authedFetch(`/api/admin/reports/${rep.id}/moderate`, {
                                method: "POST",
                                body: JSON.stringify({ decision: "verify", reason }),
                              });
                            },
                          })
                        }
                        className="js-btn-success px-3 py-1.5 rounded-lg text-xs font-bold"
                      >
                        Verify Scam
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openReasonPrompt({
                            title: "Dismiss Report",
                            targetLabel: rep.claimedCompany,
                            actionLabel: "Dismiss",
                            tone: "amber",
                            defaultReason: "Insufficient evidence or legitimate employer communication.",
                            onConfirm: async (reason) => {
                              await authedFetch(`/api/admin/reports/${rep.id}/moderate`, {
                                method: "POST",
                                body: JSON.stringify({ decision: "dismiss", reason }),
                              });
                            },
                          })
                        }
                        className="js-btn-warning px-3 py-1.5 rounded-lg text-xs font-bold"
                      >
                        Dismiss
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openReasonPrompt({
                            title: "Remove Spam / Abusive Report",
                            targetLabel: rep.claimedCompany,
                            actionLabel: "Remove Report",
                            tone: "rose",
                            defaultReason: "Coordinated false reporting / spam submission removed after audit.",
                            onConfirm: async (reason) => {
                              await authedFetch(`/api/admin/reports/${rep.id}/moderate`, {
                                method: "POST",
                                body: JSON.stringify({ decision: "remove", reason }),
                              });
                            },
                          })
                        }
                        className="js-btn-danger px-3 py-1.5 rounded-lg text-xs font-bold"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 5. ENTITY WATCHLIST */}
        {section === "entities" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold js-text-primary">Entity Watchlist (UPI, Phone, Email, Domain)</h2>
                <p className="text-xs js-text-muted">
                  Manage high-risk recruiter identifiers and clear false-positive watchlist hits.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {["all", "blacklisted", "monitored", "cleared"].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setEntityFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                      entityFilter === f ? "js-nav-item-active" : "js-btn-neutral"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Add Entity to Watchlist Form */}
            <form
              onSubmit={handleAddWatchlist}
              className="js-card p-5 rounded-2xl grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
            >
              <div>
                <label className="block text-[11px] font-semibold js-text-muted mb-1">Type</label>
                <select
                  value={newWatchType}
                  onChange={(e) => setNewWatchType(e.target.value as any)}
                  className="js-select w-full px-3 py-2 rounded-xl text-xs"
                >
                  <option value="UPI">UPI ID</option>
                  <option value="phone">Phone</option>
                  <option value="email">Email</option>
                  <option value="domain">Domain</option>
                  <option value="URL">URL</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold js-text-muted mb-1">Identifier Value</label>
                <input
                  type="text"
                  value={newWatchValue}
                  onChange={(e) => setNewWatchValue(e.target.value)}
                  placeholder="scammer@okaxis"
                  className="js-input w-full px-3 py-2 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold js-text-muted mb-1">Impersonated Brand</label>
                <input
                  type="text"
                  value={newWatchCompany}
                  onChange={(e) => setNewWatchCompany(e.target.value)}
                  placeholder="Optional (e.g. TCS)"
                  className="js-input w-full px-3 py-2 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold js-text-muted mb-1">Reason</label>
                <input
                  type="text"
                  value={newWatchReason}
                  onChange={(e) => setNewWatchReason(e.target.value)}
                  placeholder="Confirmed advance fee demand"
                  className="js-input w-full px-3 py-2 rounded-xl text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={isMutating}
                className="js-btn-danger py-2 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to Blacklist</span>
              </button>
            </form>

            <div className="space-y-2.5">
              {entities
                .filter((ent) => {
                  const matchesSearch =
                    !qLower ||
                    ent.maskedPreview.toLowerCase().includes(qLower) ||
                    ent.lastClaimedCompany.toLowerCase().includes(qLower) ||
                    ent.type.toLowerCase().includes(qLower);
                  if (!matchesSearch) return false;
                  return entityFilter === "all" || ent.watchlistStatus === entityFilter;
                })
                .map((ent) => (
                  <div
                    key={ent.id}
                    className="js-card p-4 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold js-text-primary">{ent.maskedPreview}</span>
                        <span className="js-badge-neutral px-2 py-0.5 rounded text-[10px] font-mono uppercase">
                          {ent.type}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${statusBadgeClass(
                            ent.watchlistStatus
                          )}`}
                        >
                          {ent.watchlistStatus}
                        </span>
                        <span className="text-xs font-mono tabular-nums js-text-danger font-bold">
                          {ent.reportCount} reports
                        </span>
                      </div>
                      <div className="text-xs js-text-muted">
                        Claimed brand: {ent.lastClaimedCompany} • {ent.watchlistReason || "No reason recorded"}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          openReasonPrompt({
                            title: "Blacklist Entity",
                            targetLabel: ent.maskedPreview,
                            actionLabel: "Blacklist",
                            tone: "rose",
                            defaultReason: "Verified mule payment / impersonation contact.",
                            onConfirm: async (reason) => {
                              await authedFetch(`/api/admin/entities/${ent.id}/watchlist`, {
                                method: "POST",
                                body: JSON.stringify({ watchlistStatus: "blacklisted", reason }),
                              });
                            },
                          })
                        }
                        className="js-btn-danger px-3 py-1.5 rounded-lg text-xs font-bold"
                      >
                        Blacklist
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openReasonPrompt({
                            title: "Monitor Entity",
                            targetLabel: ent.maskedPreview,
                            actionLabel: "Monitor",
                            tone: "amber",
                            defaultReason: "Flagged for elevated monitoring while reports are corroborated.",
                            onConfirm: async (reason) => {
                              await authedFetch(`/api/admin/entities/${ent.id}/watchlist`, {
                                method: "POST",
                                body: JSON.stringify({ watchlistStatus: "monitored", reason }),
                              });
                            },
                          })
                        }
                        className="js-btn-warning px-3 py-1.5 rounded-lg text-xs font-bold"
                      >
                        Monitor
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openReasonPrompt({
                            title: "Clear False-Positive Entity",
                            targetLabel: ent.maskedPreview,
                            actionLabel: "Clear Entity",
                            tone: "emerald",
                            defaultReason: "Verified legitimate official handle; cleared from watchlist.",
                            onConfirm: async (reason) => {
                              await authedFetch(`/api/admin/entities/${ent.id}/watchlist`, {
                                method: "POST",
                                body: JSON.stringify({ watchlistStatus: "cleared", reason }),
                              });
                            },
                          })
                        }
                        className="js-btn-success px-3 py-1.5 rounded-lg text-xs font-bold"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 6. COLLEGE ACCOUNT APPROVALS */}
        {section === "colleges" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold js-text-primary">College Placement Cell Approvals</h2>
                <p className="text-xs js-text-muted">
                  Validate institutional placement cell accounts before authorizing student-wide campus broadcasts.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {["all", "pending", "approved", "rejected"].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setCollegeFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                      collegeFilter === f ? "js-nav-item-active" : "js-btn-neutral"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {colleges
                .filter((col) => {
                  const matchesSearch =
                    !qLower ||
                    col.organization.toLowerCase().includes(qLower) ||
                    col.email.toLowerCase().includes(qLower) ||
                    col.name.toLowerCase().includes(qLower);
                  if (!matchesSearch) return false;
                  if (collegeFilter === "all") return true;
                  if (collegeFilter === "rejected") {
                    return col.approvalStatus === "rejected" || col.approvalStatus === "suspended";
                  }
                  return col.approvalStatus === collegeFilter;
                })
                .map((col) => (
                  <div
                    key={col.uid}
                    className="js-card p-5 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold js-text-primary">{col.organization}</h3>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase ${statusBadgeClass(
                            col.approvalStatus
                          )}`}
                        >
                          {col.approvalStatus}
                        </span>
                      </div>
                      <div className="text-xs js-text-secondary">
                        Coordinator: {col.name} • <span className="font-mono js-text-cyan">{col.email}</span>
                      </div>
                      {col.approvalReason && (
                        <div className="text-xs js-text-muted">
                          Notes: {col.approvalReason} {col.reviewedBy ? `(${col.reviewedBy})` : ""}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          openReasonPrompt({
                            title: "Approve College Placement Cell",
                            targetLabel: col.organization,
                            actionLabel: "Approve College",
                            tone: "emerald",
                            defaultReason: "Verified institutional placement officer email and accreditation details.",
                            onConfirm: async (reason) => {
                              await authedFetch(`/api/admin/colleges/${col.uid}/decision`, {
                                method: "POST",
                                body: JSON.stringify({ approvalStatus: "approved", reason }),
                              });
                            },
                          })
                        }
                        className="js-btn-success px-3 py-1.5 rounded-lg text-xs font-bold"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openReasonPrompt({
                            title: "Reject College Account",
                            targetLabel: col.organization,
                            actionLabel: "Reject",
                            tone: "amber",
                            defaultReason: "Unverified non-institutional email; submit official .edu / .ac.in domain.",
                            onConfirm: async (reason) => {
                              await authedFetch(`/api/admin/colleges/${col.uid}/decision`, {
                                method: "POST",
                                body: JSON.stringify({ approvalStatus: "rejected", reason }),
                              });
                            },
                          })
                        }
                        className="js-btn-warning px-3 py-1.5 rounded-lg text-xs font-bold"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openReasonPrompt({
                            title: "Suspend College Account",
                            targetLabel: col.organization,
                            actionLabel: "Suspend",
                            tone: "rose",
                            defaultReason: "Suspended pending placement office re-verification.",
                            onConfirm: async (reason) => {
                              await authedFetch(`/api/admin/colleges/${col.uid}/decision`, {
                                method: "POST",
                                body: JSON.stringify({ approvalStatus: "suspended", reason }),
                              });
                            },
                          })
                        }
                        className="js-btn-danger px-3 py-1.5 rounded-lg text-xs font-bold"
                      >
                        Suspend
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 7. READ-ONLY IMMUTABLE AUDIT LOG */}
        {section === "audit_logs" && (
          <div className="space-y-4">
            <div className="js-card p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Lock className="w-4 h-4 js-text-success shrink-0" />
                <div>
                  <h2 className="text-sm font-bold js-text-primary">Read-Only Admin Audit Log</h2>
                  <p className="text-xs js-text-muted">
                    Append-only security record enforced in both API routes and database rules. Entries cannot be edited or deleted.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {["all", "employer", "dispute", "report", "entity", "college"].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setAuditFilter(f)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize ${
                      auditFilter === f ? "js-nav-item-active" : "js-btn-neutral"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {auditLogs.length === 0 ? (
              <div className="js-card p-10 rounded-2xl text-center text-xs js-text-muted">
                No admin moderation events recorded yet in this session. Approve, reject, resolve, or watchlist an item to record an immutable log entry.
              </div>
            ) : (
              <div className="js-card overflow-x-auto rounded-2xl">
                <table className="w-full text-left text-xs">
                  <thead className="js-table-head font-mono">
                    <tr>
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Admin</th>
                      <th className="py-3 px-4">Action</th>
                      <th className="py-3 px-4">Target</th>
                      <th className="py-3 px-4">State Change</th>
                      <th className="py-3 px-4">Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs
                      .filter((log) => {
                        const matchesSearch =
                          !qLower ||
                          log.targetLabel.toLowerCase().includes(qLower) ||
                          log.reason.toLowerCase().includes(qLower) ||
                          log.action.toLowerCase().includes(qLower);
                        if (!matchesSearch) return false;
                        return auditFilter === "all" || log.targetType === auditFilter;
                      })
                      .map((log) => (
                        <tr key={log.id} className="js-table-row">
                          <td className="py-3 px-4 font-mono tabular-nums js-text-muted whitespace-nowrap">
                            {new Date(log.createdAt).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 font-mono js-text-secondary">{log.adminEmail}</td>
                          <td className="py-3 px-4">
                            <span className="js-badge-success px-2 py-0.5 rounded font-mono font-bold text-[11px]">
                              {log.action}
                            </span>
                          </td>
                          <td className="py-3 px-4 js-text-primary font-semibold">
                            <span className="text-[10px] font-mono uppercase js-text-muted mr-1.5">
                              [{log.targetType}]
                            </span>
                            {log.targetLabel}
                          </td>
                          <td className="py-3 px-4 font-mono js-text-secondary whitespace-nowrap">
                            {log.previousValue ? `${log.previousValue} → ` : ""}
                            <span className="js-text-cyan font-bold">{log.newValue || "recorded"}</span>
                          </td>
                          <td className="py-3 px-4 js-text-secondary max-w-xs">{log.reason}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mandatory Reason Confirmation Modal */}
      {pendingAction && (
        <div
          className="js-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={() => !isMutating && setPendingAction(null)}
        >
          <div
            className="js-modal-panel w-full max-w-md rounded-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold js-text-primary">{pendingAction.title}</h3>
            <div className="text-xs js-text-secondary">
              Target: <strong className="js-text-primary">{pendingAction.targetLabel}</strong>
            </div>
            <div>
              <label className="block text-xs font-semibold js-text-secondary mb-1.5">
                Moderation Reason (Logged Immutably to Audit Trail)
              </label>
              <textarea
                rows={3}
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                className="js-textarea w-full px-3.5 py-2.5 rounded-xl text-xs"
                placeholder="Enter specific evidence or policy reason..."
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isMutating}
                onClick={() => setPendingAction(null)}
                className="js-btn-neutral px-3.5 py-2 rounded-xl text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isMutating}
                onClick={executePendingAction}
                className={`px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-50 ${
                  pendingAction.tone === "rose"
                    ? "js-btn-danger"
                    : pendingAction.tone === "amber"
                    ? "js-btn-warning"
                    : "js-btn-success"
                }`}
              >
                {isMutating ? "Recording..." : pendingAction.actionLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
