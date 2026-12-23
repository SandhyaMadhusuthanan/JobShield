import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  GraduationCap,
  Building2,
  Radio,
  FileSearch,
  FolderArchive,
  FileText,
  MessageCircle,
  PhoneCall,
  Sun,
  Moon,
  Palette,
  LogIn,
  UserCheck,
  Tag,
} from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { listUserEvidenceCases, loadResumeFromFirestore } from "../services/firestoreService";
import { JobShieldLogo } from "./JobShieldLogo";

export type AppTab = "seeker" | "whatsapp_bot" | "locker" | "campus" | "directory" | "community" | "basic_phone" | "plans";

interface HeaderProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  onQuickVerifyPreset?: () => void;
  onOpenResumeVault?: () => void;
  onOpenThemeCustomizer?: () => void;
  onOpenRecoveryGuide?: () => void;
  onOpenAuthModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenResumeVault,
  onOpenThemeCustomizer,
  onOpenRecoveryGuide,
  onOpenAuthModal,
}) => {
  const { renderText, t } = useLanguage();
  const { themeMode } = useTheme();
  const { user, userProfile, isAdmin, needsRoleSelection } = useAuth();
  const [evidenceCount, setEvidenceCount] = useState<number>(0);
  const [hasResume, setHasResume] = useState<boolean>(false);

  useEffect(() => {
    if (!user?.uid) {
      setEvidenceCount(0);
      setHasResume(false);
      return;
    }
    let cancelled = false;
    async function syncCounts() {
      try {
        const [cases, resumeRec] = await Promise.all([
          listUserEvidenceCases(user!.uid),
          loadResumeFromFirestore(user!.uid),
        ]);
        if (!cancelled) {
          setEvidenceCount(cases.length);
          setHasResume(Boolean(resumeRec?.resume));
        }
      } catch {
        if (!cancelled) {
          setEvidenceCount(0);
          setHasResume(false);
        }
      }
    }
    syncCounts();
    return () => {
      cancelled = true;
    };
  }, [activeTab, user?.uid]);

  const themeIcon =
    themeMode === "light" ? (
      <Sun className="w-4 h-4 js-text-warning shrink-0" />
    ) : themeMode === "custom" ? (
      <Palette className="w-4 h-4 js-text-cyan shrink-0" />
    ) : (
      <Moon className="w-4 h-4 js-text-brand shrink-0" />
    );

  const themeLabel = themeMode === "light" ? "Light" : themeMode === "custom" ? "Custom" : "Dark";

  const navItems: Array<{
    id: AppTab;
    domId: string;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: "seeker",
      domId: "nav-tab-seeker",
      label: renderText("seekerTab", "Verify"),
      icon: <FileSearch className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: "whatsapp_bot",
      domId: "nav-tab-whatsapp-bot",
      label: "WhatsApp Bot",
      icon: <MessageCircle className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: "locker",
      domId: "nav-tab-locker",
      label: "Locker",
      icon: <FolderArchive className="w-3.5 h-3.5 shrink-0" />,
      badge: evidenceCount,
    },
    {
      id: "campus",
      domId: "nav-tab-campus",
      label: renderText("campusTab", "Campus"),
      icon: <GraduationCap className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: "directory",
      domId: "nav-tab-directory",
      label: renderText("directoryTab", "Employers"),
      icon: <Building2 className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: "community",
      domId: "nav-tab-community",
      label: renderText("communityTab", "Threats"),
      icon: <ShieldAlert className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: "basic_phone",
      domId: "nav-tab-basic-phone",
      label: renderText("basicPhoneTab", "SMS / USSD"),
      icon: <Radio className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: "plans",
      domId: "nav-tab-plans",
      label: "Plans",
      icon: <Tag className="w-3.5 h-3.5 shrink-0" />,
    },
  ];

  return (
    <header className="js-header sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 h-16 sm:h-20">
          {/* Brand Logo */}
          <div
            className="flex items-center space-x-2.5 cursor-pointer shrink-0"
            onClick={() => setActiveTab("seeker")}
          >
            <JobShieldLogo size={38} className="shrink-0" />
            <div>
              <div className="text-lg sm:text-xl font-extrabold tracking-tight js-text-primary font-mono whitespace-nowrap">
                JOB<span className="js-text-brand">SHIELD</span>
              </div>
              <p className="text-[11px] js-text-muted hidden xl:block whitespace-nowrap">
                {t("appSubtitle")}
              </p>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="flex items-center space-x-1 overflow-x-auto py-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={item.domId}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-all ${
                    isActive ? "js-nav-item-active" : "js-nav-item"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {typeof item.badge === "number" && (
                    <span className="px-1.5 py-0.5 rounded-full js-badge-primary text-[10px] font-mono font-bold tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Utility Actions */}
          <div className="flex items-center space-x-1.5 shrink-0">
            {onOpenRecoveryGuide && (
              <button
                id="header-open-recovery-btn"
                type="button"
                onClick={onOpenRecoveryGuide}
                className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold js-btn-danger whitespace-nowrap shrink-0"
                title="Already paid a scammer? Open Post-Scam 1930 Recovery Guide"
              >
                <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">1930 Recovery</span>
              </button>
            )}

            {onOpenThemeCustomizer && (
              <button
                id="header-theme-btn"
                type="button"
                onClick={onOpenThemeCustomizer}
                className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold js-btn-neutral whitespace-nowrap shrink-0"
                title="Switch between Dark, Light, and Custom color themes"
              >
                {themeIcon}
                <span className="hidden md:inline">{themeLabel}</span>
              </button>
            )}

            {onOpenResumeVault && (
              <button
                id="header-open-resume-vault-btn"
                type="button"
                onClick={onOpenResumeVault}
                className="hidden xl:flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold js-btn-secondary whitespace-nowrap shrink-0"
                title="Pre-upload your resume for 1-Click Direct Application to verified employers"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>Resume</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    hasResume ? "js-badge-success" : "js-badge-warning"
                  }`}
                >
                  {hasResume ? "Ready" : "Upload"}
                </span>
              </button>
            )}

            {onOpenAuthModal && (
              <button
                id="header-auth-btn"
                type="button"
                onClick={onOpenAuthModal}
                className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 ${
                  user ? "js-btn-secondary" : "js-btn-primary"
                }`}
                title={
                  !user
                    ? "Sign in (Candidate / Employer / College)"
                    : needsRoleSelection && !isAdmin
                    ? "Complete your account role selection"
                    : isAdmin
                    ? "Account"
                    : `Signed in as ${userProfile?.name || user.email} (${userProfile?.role || "account"})`
                }
              >
                {user ? <UserCheck className="w-3.5 h-3.5 shrink-0" /> : <LogIn className="w-3.5 h-3.5 shrink-0" />}
                <span>
                  {!user
                    ? "Sign In"
                    : needsRoleSelection && !isAdmin
                    ? "Choose Role"
                    : isAdmin
                    ? "Account"
                    : userProfile?.role
                    ? userProfile.role.toUpperCase()
                    : "Account"}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
