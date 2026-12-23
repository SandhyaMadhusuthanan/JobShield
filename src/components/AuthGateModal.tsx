import React, { useEffect, useState } from "react";
import { useAuth, UserRole } from "../context/AuthContext";
import { ShieldCheck, UserCheck, Building2, GraduationCap, X, LogIn, LogOut, AlertTriangle, ArrowRight } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  defaultRole?: UserRole;
  title?: string;
  subtitle?: string;
  onAdminAuthenticated?: () => void;
}

export const AuthGateModal: React.FC<Props> = ({
  isOpen,
  onClose,
  defaultRole = "candidate",
  title = "JobShield Account Sign In",
  subtitle = "Sign in with Google to save Evidence Cases, manage your Resume Vault, onboard an Employer, or access the College Placement Cell.",
  onAdminAuthenticated,
}) => {
  const {
    user,
    userProfile,
    isAdmin,
    needsRoleSelection,
    isSigningIn,
    authError,
    signInWithGoogleFirst,
    completeRoleSelection,
    signOutUser,
  } = useAuth();

  const [selectedRole, setSelectedRole] = useState<UserRole>(defaultRole);
  const [organization, setOrganization] = useState("");

  useEffect(() => {
    setSelectedRole(defaultRole);
  }, [defaultRole, isOpen]);

  if (!isOpen) return null;

  // Strictly Candidate / Employer / College ONLY — Admin is never exposed in role selection
  const roles: Array<{ id: UserRole; label: string; desc: string; icon: React.ReactNode }> = [
    {
      id: "candidate",
      label: "Candidate / Student",
      desc: "Private Evidence Locker, 1-click consented Resume Vault & scam reports",
      icon: <UserCheck className="w-4 h-4 js-text-success" />,
    },
    {
      id: "employer",
      label: "Employer / HR Team",
      desc: "Onboard official corporate domains, verify DNS TXT & publish job requisitions",
      icon: <Building2 className="w-4 h-4 js-text-brand" />,
    },
    {
      id: "college",
      label: "College Placement Cell",
      desc: "Review incoming recruiter drives, approve safe employers & block scams",
      icon: <GraduationCap className="w-4 h-4 js-text-cyan" />,
    },
  ];

  const handleGoogleSignIn = async () => {
    const outcome = await signInWithGoogleFirst();
    if (!outcome.ok) return;

    if (outcome.isAdmin) {
      onClose();
      if (onAdminAuthenticated) {
        onAdminAuthenticated();
      }
      return;
    }

    if (!outcome.needsRoleSelection) {
      onClose();
    }
  };

  const handleCompleteRole = async () => {
    const ok = await completeRoleSelection(selectedRole, organization);
    if (ok) {
      onClose();
    }
  };

  return (
    <div
      id="auth-gate-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 js-modal-backdrop"
      onClick={onClose}
    >
      <div
        id="auth-gate-modal"
        className="w-full max-w-lg js-modal-panel rounded-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 js-modal-header flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 js-text-success" />
            <h2 className="text-base font-bold js-text-primary">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg js-btn-ghost"
            aria-label="Close sign in dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {user && !needsRoleSelection && userProfile ? (
            <div className="p-4 rounded-xl js-surface-inset border border-[var(--success-border)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold js-text-primary">{userProfile.name}</div>
                  <div className="text-xs js-text-muted font-mono">{userProfile.email}</div>
                </div>
                {!isAdmin && (
                  <span className="px-2.5 py-1 rounded-lg js-badge-success text-xs font-bold uppercase">
                    {userProfile.role}
                  </span>
                )}
              </div>
              {userProfile.organization && (
                <div className="text-xs js-text-secondary">
                  Organization: <span className="font-semibold js-text-primary">{userProfile.organization}</span>
                </div>
              )}
              {userProfile.role === "college" && userProfile.approvalStatus && (
                <div className="text-xs js-text-muted">
                  Placement Cell Approval Status:{" "}
                  <span className="font-semibold js-text-cyan uppercase">{userProfile.approvalStatus}</span>
                </div>
              )}
              <div className="pt-2 border-t js-divider flex items-center justify-between">
                <span className="text-[11px] js-text-muted">
                  Account permissions are verified server-side.
                </span>
                <button
                  type="button"
                  onClick={signOutUser}
                  className="px-3 py-1.5 rounded-lg js-btn-danger text-xs font-bold flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : user && needsRoleSelection && !isAdmin ? (
            <>
              <div className="p-3.5 rounded-xl js-surface-inset flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold js-text-success">Google Account Connected</div>
                  <div className="text-sm font-bold js-text-primary">{user.displayName || "JobShield User"}</div>
                  <div className="text-xs js-text-muted font-mono">{user.email}</div>
                </div>
                <button
                  type="button"
                  onClick={signOutUser}
                  className="px-2.5 py-1.5 rounded-lg js-btn-neutral text-xs font-semibold"
                >
                  Switch
                </button>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold js-text-muted">Choose Your Role to Continue</div>
                {roles.map((r) => {
                  const active = selectedRole === r.id;
                  return (
                    <button
                      key={r.id}
                      id={`auth-role-select-${r.id}`}
                      type="button"
                      onClick={() => setSelectedRole(r.id)}
                      className={`w-full p-3.5 rounded-xl border text-left transition-all flex items-start gap-3 ${
                        active
                          ? "js-alert-primary ring-1 ring-[var(--primary-color)]"
                          : "js-surface-inset hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <div className="mt-0.5">{r.icon}</div>
                      <div>
                        <div className="text-sm font-bold js-text-primary">{r.label}</div>
                        <div className="text-xs js-text-muted mt-0.5">{r.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {(selectedRole === "employer" || selectedRole === "college") && (
                <div>
                  <label className="block text-xs font-medium js-text-secondary mb-1">
                    {selectedRole === "employer" ? "Company Name" : "College / Institution Name"}
                  </label>
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder={
                      selectedRole === "employer"
                        ? "e.g. Acme Tech Pvt Ltd"
                        : "e.g. RV College of Engineering"
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl js-input text-sm"
                  />
                </div>
              )}

              {authError && (
                <div className="p-3 rounded-xl js-alert-danger text-xs js-text-danger flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                id="auth-complete-role-btn"
                type="button"
                disabled={isSigningIn}
                onClick={handleCompleteRole}
                className="w-full py-3 rounded-xl js-btn-primary text-sm font-bold flex items-center justify-center gap-2"
              >
                <span>
                  {isSigningIn
                    ? "Saving Profile..."
                    : `Continue as ${
                        selectedRole === "college"
                          ? "College Placement Cell"
                          : selectedRole === "employer"
                          ? "Employer"
                          : "Candidate"
                      }`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <p className="text-xs js-text-secondary leading-relaxed">{subtitle}</p>

              <div className="p-4 rounded-xl js-surface-inset space-y-2 text-xs">
                <div className="font-semibold js-text-primary">Supported Account Types</div>
                <div className="flex items-center gap-2 js-text-secondary">
                  <UserCheck className="w-3.5 h-3.5 js-text-success shrink-0" />
                  <span>Candidates &amp; Students (Evidence Locker &amp; Direct Apply)</span>
                </div>
                <div className="flex items-center gap-2 js-text-secondary">
                  <Building2 className="w-3.5 h-3.5 js-text-brand shrink-0" />
                  <span>Verified Employers &amp; HR Teams (Domain Verification)</span>
                </div>
                <div className="flex items-center gap-2 js-text-secondary">
                  <GraduationCap className="w-3.5 h-3.5 js-text-cyan shrink-0" />
                  <span>College Placement Cells (Campus Recruitment Firewall)</span>
                </div>
              </div>

              {authError && (
                <div className="p-3 rounded-xl js-alert-danger text-xs js-text-danger flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                id="auth-google-signin-btn"
                type="button"
                disabled={isSigningIn}
                onClick={handleGoogleSignIn}
                className="w-full py-3 rounded-xl js-btn-primary text-sm font-bold flex items-center justify-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                <span>{isSigningIn ? "Verifying with Google..." : "Continue with Google"}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
