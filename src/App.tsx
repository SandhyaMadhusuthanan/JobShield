import React, { useEffect, useRef, useState } from "react";
import { LanguageProvider, useLanguage } from "./context/LanguageContext";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider, UserRole, useAuth } from "./context/AuthContext";
import { Header, AppTab } from "./components/Header";
import { LanguageSelectorBar } from "./components/LanguageSelectorBar";
import { VerificationInputStudio } from "./components/VerificationInputStudio";
import { QuickLookupBar } from "./components/QuickLookupBar";
import { UpiPaymentChecker } from "./components/UpiPaymentChecker";
import { TrustReportView } from "./components/TrustReportView";
import { EvidenceLockerView } from "./components/EvidenceLockerView";
import { CampusDashboard } from "./components/CampusDashboard";
import { VerifiedDirectory } from "./components/VerifiedDirectory";
import { BasicPhoneSimulator } from "./components/BasicPhoneSimulator";
import { WhatsAppBotSimulator } from "./components/WhatsAppBotSimulator";
import { CommunityThreatFeed } from "./components/CommunityThreatFeed";
import { ScamRiskCalculator } from "./components/ScamRiskCalculator";
import { ResumeVaultModal } from "./components/ResumeVaultModal";
import { ThemeCustomizerModal } from "./components/ThemeCustomizerModal";
import { PostScamRecoveryGuide } from "./components/PostScamRecoveryGuide";
import { AuthGateModal } from "./components/AuthGateModal";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { PricingPlansView } from "./components/PricingPlansView";
import { AdminDashboard } from "./components/AdminDashboard";
import { JobShieldLogo } from "./components/JobShieldLogo";
import { RecruitmentTrustReport } from "./types";
import { Shield, Sparkles, AlertTriangle, PhoneCall } from "lucide-react";

function MainAppContent() {
  const { user, isAdmin, needsRoleSelection, authReady } = useAuth();
  const [showAdminDashboard, setShowAdminDashboard] = useState<boolean>(
    () => typeof window !== "undefined" && window.location.pathname === "/admin"
  );
  const exitedAdminToPublicRef = useRef(false);
  const [activeTab, setActiveTab] = useState<AppTab>("seeker");
  const [report, setReport] = useState<RecruitmentTrustReport | null>(null);
  const [isResumeVaultOpen, setIsResumeVaultOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authDefaultRole, setAuthDefaultRole] = useState<UserRole>("candidate");
  const [recoveryGuideOpen, setRecoveryGuideOpen] = useState(false);
  const [recoveryPrefill, setRecoveryPrefill] = useState<
    { upiOrAccount?: string; claimedCompany?: string; amountPaid?: string } | undefined
  >(undefined);
  const [lastRawInput, setLastRawInput] = useState<{
    text?: string;
    imageBase64?: string;
    imageMimeType?: string;
    companyName?: string;
    roleTitle?: string;
    recruiterEmail?: string;
    recruiterPhone?: string;
    recruiterWebsite?: string;
    channelType?: string;
  } | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { renderText, t } = useLanguage();

  useEffect(() => {
    const handlePopState = () => {
      setShowAdminDashboard(window.location.pathname === "/admin");
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (!authReady) return;

    if (!user) {
      exitedAdminToPublicRef.current = false;
      if (showAdminDashboard || window.location.pathname === "/admin") {
        setShowAdminDashboard(false);
        if (window.location.pathname === "/admin") {
          window.history.replaceState({}, "", "/");
        }
      }
      return;
    }

    if (isAdmin) {
      if (!exitedAdminToPublicRef.current) {
        setShowAdminDashboard(true);
        if (window.location.pathname !== "/admin") {
          window.history.replaceState({}, "", "/admin");
        }
      }
      return;
    }

    // Non-admin user: block hidden /admin route and trigger normal role selection if needed
    if (showAdminDashboard || window.location.pathname === "/admin") {
      setShowAdminDashboard(false);
      if (window.location.pathname === "/admin") {
        window.history.replaceState({}, "", "/");
      }
    }

    if (needsRoleSelection) {
      setIsAuthModalOpen(true);
    }
  }, [authReady, user, isAdmin, needsRoleSelection, showAdminDashboard]);

  const openRecoveryGuide = (prefill?: { upiOrAccount?: string; claimedCompany?: string; amountPaid?: string }) => {
    setRecoveryPrefill(prefill);
    setRecoveryGuideOpen(true);
  };

  const handleAnalyze = async (data: {
    text?: string;
    imageBase64?: string;
    imageMimeType?: string;
    companyName?: string;
    roleTitle?: string;
    recruiterEmail?: string;
    recruiterPhone?: string;
    recruiterWebsite?: string;
    channelType?: string;
  }) => {
    setIsLoading(true);
    setErrorMessage(null);
    setLastRawInput(data);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();
      if (result.success && result.report) {
        setReport(result.report);
        window.scrollTo({ top: 180, behavior: "smooth" });
      } else {
        setErrorMessage(result.error || "Unable to complete analysis. Please check your input and try again.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage("Network or analysis error occurred. Please retry.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectQueryForFullScan = (query: string) => {
    handleAnalyze({
      text: `Inbound inquiry regarding recruiter/entity: ${query}. Recruiter reached out offering job position and requesting candidate verification.`,
      companyName: query.includes(".") && !query.includes("@") ? query : "Claimed Enterprise",
      recruiterEmail: query.includes("@") ? query : undefined,
      recruiterPhone: query.includes("+") || /^\d+$/.test(query.replace(/\s+/g, "")) ? query : undefined,
    });
  };

  if (authReady && user && isAdmin && showAdminDashboard) {
    return (
      <AdminDashboard
        onExitAdminView={() => {
          exitedAdminToPublicRef.current = true;
          setShowAdminDashboard(false);
          if (window.location.pathname === "/admin") {
            window.history.pushState({}, "", "/");
          }
        }}
      />
    );
  }

  return (
    <div className="min-h-screen js-page flex flex-col font-sans">
      {/* Primary Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenResumeVault={() => setIsResumeVaultOpen(true)}
        onOpenThemeCustomizer={() => setIsThemeModalOpen(true)}
        onOpenRecoveryGuide={() => openRecoveryGuide()}
        onOpenAuthModal={() => {
          setAuthDefaultRole(activeTab === "campus" ? "college" : activeTab === "directory" ? "employer" : "candidate");
          setIsAuthModalOpen(true);
        }}
      />

      {/* Multilingual & Location Detection Banner */}
      <LanguageSelectorBar />

      {/* Main Content Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        {/* Error Notification if any */}
        {errorMessage && (
          <div className="p-4 js-alert-danger rounded-xl text-xs sm:text-sm flex items-center justify-between shadow-sm">
            <div className="flex items-center space-x-2 js-text-danger">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span className="js-text-primary">{errorMessage}</span>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-xs px-2.5 py-1 js-btn-danger rounded font-semibold"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: Job Seeker Verification Core View */}
        {activeTab === "seeker" && (
          <div className="space-y-8">
            {report ? (
              <TrustReportView
                report={report}
                rawInputData={lastRawInput}
                onReset={() => setReport(null)}
                onNavigateToLocker={() => setActiveTab("locker")}
                onOpenResumeVault={() => setIsResumeVaultOpen(true)}
                onOpenRecoveryGuide={openRecoveryGuide}
                onOpenAuthModal={() => {
                  setAuthDefaultRole("candidate");
                  setIsAuthModalOpen(true);
                }}
              />
            ) : (
              <>
                {/* Hero Introduction */}
                <div className="text-center max-w-3xl mx-auto space-y-3 pt-2 sm:pt-4">
                  <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full js-badge-primary text-xs font-semibold">
                    <Shield className="w-3.5 h-3.5" />
                    <span>{renderText("appTitle", "The Trust Layer for the Employment Ecosystem")}</span>
                  </div>

                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black js-text-primary tracking-tight leading-tight">
                    {renderText("heroTitle", "Never Lose Money or Identity to a Fake Job Offer")}
                  </h1>

                  <p className="text-sm sm:text-base js-text-secondary leading-relaxed max-w-2xl mx-auto">
                    {renderText(
                      "heroSubtitle",
                      "Submit any WhatsApp message, recruiter email, offer letter, or screenshot. JobShield analyzes the full recruitment trail, separates genuine companies from impersonators, and gives you a step-by-step verification path."
                    )}
                  </p>
                </div>

                {/* Quick Identifier Threat Lookup */}
                <QuickLookupBar onSelectQueryForFullScan={handleSelectQueryForFullScan} />

                {/* UPI / Payment ID Check Module */}
                <UpiPaymentChecker
                  onOpenRecoveryGuide={openRecoveryGuide}
                  onOpenAuthModal={() => {
                    setAuthDefaultRole("candidate");
                    setIsAuthModalOpen(true);
                  }}
                />

                {/* Multi-Modal Verification Ingestion Studio */}
                <VerificationInputStudio onAnalyze={handleAnalyze} isLoading={isLoading} />

                {/* 30-Second Rapid Scam Risk Calculator */}
                <ScamRiskCalculator />

                {/* Educational Archetypes & Safety Guide */}
                <div className="js-card rounded-2xl p-6 sm:p-8 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b js-divider">
                    <div>
                      <h2 className="text-base sm:text-lg font-bold js-text-primary flex items-center gap-2">
                        <Sparkles className="w-5 h-5 js-text-brand" />
                        <span>Top 4 Employment Scam Traps to Watch Out For</span>
                      </h2>
                      <p className="text-xs js-text-muted">
                        Recognize how cyber scammers exploit eager job seekers across India and globally
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 rounded-xl js-surface-inset space-y-2">
                      <div className="w-8 h-8 rounded-lg js-badge-danger flex items-center justify-center font-bold text-xs font-mono">
                        01
                      </div>
                      <h3 className="text-sm font-bold js-text-primary">The Laptop / Gate Pass Deposit</h3>
                      <p className="text-xs js-text-muted leading-relaxed">
                        Scammers send a forged offer letter bearing real brand logos (e.g. TCS, Wipro, Airport Authority) and demand ₹1,500–₹5,000 for courier insurance or security badges.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl js-surface-inset space-y-2">
                      <div className="w-8 h-8 rounded-lg js-badge-warning flex items-center justify-center font-bold text-xs font-mono">
                        02
                      </div>
                      <h3 className="text-sm font-bold js-text-primary">Telegram &ldquo;Like &amp; Review&rdquo; Tasks</h3>
                      <p className="text-xs js-text-muted leading-relaxed">
                        Promises ₹150 per YouTube like or hotel rating. Pays small amounts first, then locks candidate funds behind large &ldquo;VIP merchant recharge&rdquo; demands.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl js-surface-inset space-y-2">
                      <div className="w-8 h-8 rounded-lg js-badge-cyan flex items-center justify-center font-bold text-xs font-mono">
                        03
                      </div>
                      <h3 className="text-sm font-bold js-text-primary">Lookalike Domain Spoofing</h3>
                      <p className="text-xs js-text-muted leading-relaxed">
                        Recruiter writes from lookalike domains such as <span className="font-mono js-text-cyan">hr-amazoncareers.com</span> instead of the parent corporate domain.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl js-surface-inset space-y-2">
                      <div className="w-8 h-8 rounded-lg js-badge-primary flex items-center justify-center font-bold text-xs font-mono">
                        04
                      </div>
                      <h3 className="text-sm font-bold js-text-primary">Premature KYC Harvesting</h3>
                      <p className="text-xs js-text-muted leading-relaxed">
                        Extorts unmasked Aadhaar, PAN, and signed blank agreements before holding any technical interview to open fraudulent credit accounts or shell SIM cards.
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB: WhatsApp Bot & Browser Shield */}
        {activeTab === "whatsapp_bot" && (
          <WhatsAppBotSimulator
            onOpenRecoveryGuide={openRecoveryGuide}
            onOpenAuthModal={() => {
              setAuthDefaultRole("candidate");
              setIsAuthModalOpen(true);
            }}
          />
        )}

        {/* TAB: Evidence Locker */}
        {activeTab === "locker" && (
          <EvidenceLockerView
            onOpenRecoveryGuide={openRecoveryGuide}
            onOpenAuthModal={() => {
              setAuthDefaultRole("candidate");
              setIsAuthModalOpen(true);
            }}
          />
        )}

        {/* TAB: Campus T&P Dashboard */}
        {activeTab === "campus" && (
          <CampusDashboard
            onOpenAuthModal={() => {
              setAuthDefaultRole("college");
              setIsAuthModalOpen(true);
            }}
          />
        )}

        {/* TAB: Verified Employers Directory */}
        {activeTab === "directory" && (
          <VerifiedDirectory
            onOpenAuthModal={() => {
              setAuthDefaultRole("employer");
              setIsAuthModalOpen(true);
            }}
          />
        )}

        {/* TAB: Live Community Threat Feed */}
        {activeTab === "community" && (
          <CommunityThreatFeed
            onOpenAuthModal={() => {
              setAuthDefaultRole("candidate");
              setIsAuthModalOpen(true);
            }}
          />
        )}

        {/* TAB: Basic Phone / USSD Simulator */}
        {activeTab === "basic_phone" && <BasicPhoneSimulator />}

        {/* TAB: Pricing & Ecosystem Plans */}
        {activeTab === "plans" && (
          <PricingPlansView
            onNavigateToTab={(tab) => setActiveTab(tab)}
            onOpenAuthModal={(role) => {
              setAuthDefaultRole(role);
              setIsAuthModalOpen(true);
            }}
          />
        )}
      </main>

      {/* Persistent Trust Footer */}
      <footer className="js-footer py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center space-x-3">
            <JobShieldLogo size={26} className="shrink-0" />
            <div>
              <span className="font-bold js-text-primary font-mono">JOBSHIELD NETWORK</span>
              <span className="ml-2 js-text-muted">{t("appSubtitle")}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 js-text-muted">
            <button
              type="button"
              onClick={() => openRecoveryGuide()}
              className="flex items-center gap-1.5 js-text-danger hover:underline font-semibold"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Already Paid? Emergency 1930 Recovery Guide</span>
            </button>
            <span>•</span>
            <span>National Cyber Helpline: <strong className="js-text-primary">1930</strong> (cybercrime.gov.in)</span>
          </div>
        </div>
      </footer>

      {/* Resume Vault Modal */}
      <ResumeVaultModal
        isOpen={isResumeVaultOpen}
        onClose={() => setIsResumeVaultOpen(false)}
        onOpenAuthModal={() => {
          setAuthDefaultRole("candidate");
          setIsAuthModalOpen(true);
        }}
      />

      {/* Theme Customizer Modal */}
      <ThemeCustomizerModal
        isOpen={isThemeModalOpen}
        onClose={() => setIsThemeModalOpen(false)}
      />

      {/* Post-Scam Emergency Recovery Guide Modal */}
      <PostScamRecoveryGuide
        isOpen={recoveryGuideOpen}
        onClose={() => setRecoveryGuideOpen(false)}
        prefill={recoveryPrefill}
        onNavigateToLocker={() => setActiveTab("locker")}
        onOpenAuthModal={() => {
          setAuthDefaultRole("candidate");
          setIsAuthModalOpen(true);
        }}
      />

      {/* Role-Based Authentication Modal */}
      <AuthGateModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultRole={authDefaultRole}
        onAdminAuthenticated={() => {
          exitedAdminToPublicRef.current = false;
          setShowAdminDashboard(true);
          if (window.location.pathname !== "/admin") {
            window.history.pushState({}, "", "/admin");
          }
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <LanguageProvider>
            <MainAppContent />
          </LanguageProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

