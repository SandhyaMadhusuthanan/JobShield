import React, { useState } from "react";
import { PressureAnalysis, UpiCheckResult } from "../types";
import { saveEvidenceCaseToFirestore } from "../services/firestoreService";
import { useAuth } from "../context/AuthContext";
import {
  MessageCircle,
  Send,
  ShieldAlert,
  ShieldCheck,
  Chrome,
  PhoneCall,
  FolderArchive,
  IndianRupee,
  Flame,
  Check,
  Sparkles,
  ExternalLink,
} from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: string;
  analysis?: {
    verdict: "HIGH_RISK_SCAM" | "CAUTION" | "LIKELY_SAFE";
    trustScore: number;
    alertLines: string[];
    pressureAnalysis: PressureAnalysis;
    upiChecks: UpiCheckResult[];
    extractedPaymentIds: string[];
  };
}

interface Props {
  onOpenRecoveryGuide: (prefill?: { upiOrAccount?: string; claimedCompany?: string; amountPaid?: string }) => void;
  onOpenAuthModal?: () => void;
}

const SAMPLE_FORWARDS = [
  {
    id: "tcs-fee",
    label: "TCS ₹2,500 Urgent Deposit",
    text: "Congratulations! You are selected for TCS Remote Trainee without interview. Pay ₹2,500 refundable laptop deposit to UPI: tcs.recruit@okaxis within 2 hours. Limited seats left — don't tell anyone before verification.",
  },
  {
    id: "amazon-task",
    label: "Amazon Telegram Task",
    text: "Earn ₹5,000 daily liking YouTube videos! Instant ₹150 credit. Complete 5 tasks and pay ₹1,000 VIP recharge to pay.amazon.vip@ybl to unlock ₹3,500 withdrawal. Offer expires today.",
  },
  {
    id: "indigo-gate",
    label: "IndiGo Gate Pass ₹3,750",
    text: "URGENT: Direct joining in IndiGo Airport Terminal 3. Transfer ₹3,750 for Gate Pass to indigo.gatepass@icici before 4:00 PM or your offer will be cancelled.",
  },
  {
    id: "safe-google",
    label: "Genuine Google Invite",
    text: "Hi, thank you for applying via careers.google.com (Req ID 948201). We invite you for a 45-minute technical interview on Google Meet from staffing-in@google.com. Google never asks for money.",
  },
];

export const WhatsAppBotSimulator: React.FC<Props> = ({ onOpenRecoveryGuide, onOpenAuthModal }) => {
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<"whatsapp" | "browser_shield">("whatsapp");
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [browserBannerDismissed, setBrowserBannerDismissed] = useState(false);
  const [simulatedPage, setSimulatedPage] = useState<"scam_portal" | "upi_pay_prompt">("scam_portal");

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      sender: "bot",
      text: "Namaste! I am JobShield WhatsApp Guard (+91 90000-SHIELD).\n\nForward any suspicious WhatsApp/Telegram job message, offer text, or UPI payment demand here. I check blacklisted UPI IDs, spoofed domains, and urgency manipulation in under 2 seconds.",
      timestamp: "Just now",
    },
  ]);

  const sendMessageToBot = async (textToSend?: string) => {
    const clean = (textToSend ?? inputText).trim();
    if (!clean || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: clean,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputText("");
    setLoading(true);

    try {
      const res = await fetch("/api/whatsapp-bot/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: clean }),
      });
      const data = await res.json();

      const botMsg: ChatMessage = {
        id: `b-${Date.now()}`,
        sender: "bot",
        text: data.botReplyText || "Unable to analyze message right now.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        analysis: data.success
          ? {
              verdict: data.verdict,
              trustScore: data.trustScore,
              alertLines: data.alertLines || [],
              pressureAnalysis: data.pressureAnalysis,
              upiChecks: data.upiChecks || [],
              extractedPaymentIds: data.extractedPaymentIds || [],
            }
          : undefined,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBotAlertToLocker = async (userText: string, botAnalysis: NonNullable<ChatMessage["analysis"]>) => {
    if (!user?.uid) {
      setSavedToast("Sign in to archive WhatsApp scam alerts directly into your Firestore Evidence Locker.");
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }

    const caseNumber = `JS-WA-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const primaryUpi = botAnalysis.extractedPaymentIds[0];

    const newEntry = {
      id: `ev-wa-${Date.now()}`,
      caseNumber,
      timestamp: new Date().toISOString(),
      claimedCompany: botAnalysis.upiChecks[0]?.claimedBrands[0] || "Forwarded WhatsApp Recruiter",
      roleTitle: "Forwarded Job / Payment Request",
      channel: "WhatsApp" as const,
      offerLetterText: userText,
      paymentRequest: {
        demanded: botAnalysis.extractedPaymentIds.length > 0 || /₹|\brs\.?/i.test(userText),
        amount: userText.match(/(?:₹|Rs\.?)\s*[\d,]+/i)?.[0] || "Fee Mentioned",
        reason: "Detected via WhatsApp Scam-Guard Bot",
        upiOrAccount: primaryUpi || "Not specified",
      },
      trustScore: botAnalysis.trustScore,
      trustStatus:
        botAnalysis.verdict === "HIGH_RISK_SCAM"
          ? ("HIGH_RISK_SCAM" as const)
          : botAnalysis.verdict === "CAUTION"
          ? ("VERIFY_BEFORE_PROCEEDING" as const)
          : ("VERIFIED_SAFE" as const),
      flaggedReasons: botAnalysis.alertLines.length ? botAnalysis.alertLines : ["Flagged by WhatsApp Guard"],
      notes: `Preserved directly from JobShield WhatsApp Bot alert (${caseNumber}).`,
      evidenceSource: "manual_entry" as const,
    };

    try {
      const saved = await saveEvidenceCaseToFirestore(user.uid, newEntry);
      setSavedToast(
        saved.redactedCount > 0
          ? `Saved to Firestore Evidence Locker as ${caseNumber} (${saved.redactedCount} PII fields masked).`
          : `Saved to Firestore Evidence Locker as ${caseNumber}`
      );
      setTimeout(() => setSavedToast(null), 4000);
    } catch {
      setSavedToast("Unable to save to Firestore Evidence Locker right now.");
    }
  };

  return (
    <div id="whatsapp-bot-workspace" className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Mode Banner */}
      <div className="js-card rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="js-badge-success inline-flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-semibold">
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Real-Time Moment-of-Risk Protection</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold js-text-primary tracking-tight">
            WhatsApp Scam-Guard Bot &amp; Live Browser Shield
          </h1>
          <p className="text-xs sm:text-sm js-text-secondary max-w-2xl">
            Scams happen in real-time inside WhatsApp chats and fake payment links—not after a candidate uploads a form. Test how JobShield warns job seekers at the exact moment of risk.
          </p>
        </div>

        {/* Toggle WhatsApp Bot vs Browser Extension Preview */}
        <div className="js-surface-inset flex items-center gap-1.5 p-1 rounded-xl self-start md:self-auto shrink-0">
          <button
            id="mode-btn-whatsapp"
            type="button"
            onClick={() => setViewMode("whatsapp")}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all ${
              viewMode === "whatsapp" ? "js-btn-success" : "js-btn-ghost"
            }`}
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp Bot</span>
          </button>
          <button
            id="mode-btn-browser-shield"
            type="button"
            onClick={() => {
              setViewMode("browser_shield");
              setBrowserBannerDismissed(false);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all ${
              viewMode === "browser_shield" ? "js-btn-primary" : "js-btn-ghost"
            }`}
          >
            <Chrome className="w-4 h-4" />
            <span>Browser Shield Preview</span>
          </button>
        </div>
      </div>

      {savedToast && (
        <div className="js-alert-success p-3 rounded-xl text-xs flex items-center gap-2">
          <Check className="w-4 h-4 js-text-success shrink-0" />
          <span className="js-text-primary">{savedToast}</span>
        </div>
      )}

      {viewMode === "whatsapp" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Quick Forward Scenarios & Instructions */}
          <div className="lg:col-span-5 js-card rounded-2xl p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm sm:text-base font-bold js-text-primary flex items-center gap-2">
                <Sparkles className="w-4 h-4 js-text-success" />
                <span>Forward a Message to +91 90000-SHIELD</span>
              </h2>
              <p className="text-xs js-text-muted">
                Click any sample recruiter forward below or paste your own message in the WhatsApp chat window.
              </p>
            </div>

            <div className="space-y-2">
              {SAMPLE_FORWARDS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => sendMessageToBot(sample.text)}
                  className="js-surface-inset w-full p-3 rounded-xl text-left space-y-1 transition-colors group hover:opacity-95"
                >
                  <div className="flex items-center justify-between text-xs font-bold js-text-success">
                    <span>{sample.label}</span>
                    <span className="text-[11px] js-text-muted group-hover:js-text-brand">Forward →</span>
                  </div>
                  <p className="text-xs js-text-secondary line-clamp-2 leading-relaxed">{sample.text}</p>
                </button>
              ))}
            </div>

            <div className="js-surface-inset p-3.5 rounded-xl space-y-1.5 text-xs js-text-muted">
              <div className="font-semibold js-text-primary">Why WhatsApp fits India&rsquo;s Job Seekers:</div>
              <p className="leading-relaxed">
                Over 70% of campus and tier-2/3 recruitment scams initiate on WhatsApp and Telegram. Forwarding a message takes 3 seconds and stops UPI transfers before money leaves the account.
              </p>
            </div>
          </div>

          {/* Right Panel: Authentic Interactive WhatsApp Device Screen (Fixed dark device UI) */}
          <div className="lg:col-span-7 bg-[#0b141a] border border-slate-800 rounded-2xl overflow-hidden shadow-xl flex flex-col h-[620px]">
            {/* WhatsApp Header */}
            <div className="px-4 py-3 bg-[#075e54] text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-emerald-400 text-slate-950 font-black flex items-center justify-center text-sm">
                  JS
                </div>
                <div>
                  <div className="text-sm font-bold flex items-center gap-1.5">
                    <span>JobShield Scam-Guard Bot</span>
                    <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  </div>
                  <div className="text-[11px] text-emerald-100/90 font-mono">
                    +91 90000-SHIELD • Instant 24/7 Verification
                  </div>
                </div>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded bg-black/25 font-mono">Verified Bot</span>
            </div>

            {/* Chat History */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#0b141a]">
              {messages.map((msg, idx) => {
                const isUser = msg.sender === "user";
                const prevUserMsg = idx > 0 ? messages[idx - 1]?.text || "" : "";

                return (
                  <div key={msg.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm space-y-2 shadow ${
                        isUser
                          ? "bg-[#005c4b] text-white rounded-tr-none"
                          : "bg-[#202c33] text-slate-100 rounded-tl-none border border-slate-700/60"
                      }`}
                    >
                      <div className="whitespace-pre-wrap leading-relaxed">{msg.text}</div>

                      {msg.analysis && (
                        <div className="pt-2 border-t border-slate-700/70 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-bold tabular-nums ${
                                msg.analysis.verdict === "HIGH_RISK_SCAM"
                                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                                  : msg.analysis.verdict === "CAUTION"
                                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                                  : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                              }`}
                            >
                              Trust Score: {msg.analysis.trustScore}/100
                            </span>

                            {msg.analysis.pressureAnalysis?.detected && (
                              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/20 text-amber-200 flex items-center gap-1">
                                <Flame className="w-3 h-3 text-amber-400" />
                                {msg.analysis.pressureAnalysis.tactics.length} Pressure Tactic(s)
                              </span>
                            )}

                            {msg.analysis.upiChecks.some((u) => u.riskLevel === "BLACKLISTED_SCAM") && (
                              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-500/20 text-rose-200 flex items-center gap-1">
                                <IndianRupee className="w-3 h-3 text-rose-400" />
                                Blacklisted UPI Detected
                              </span>
                            )}
                          </div>

                          {msg.analysis.verdict !== "LIKELY_SAFE" && (
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => handleSaveBotAlertToLocker(prevUserMsg, msg.analysis!)}
                                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
                              >
                                <FolderArchive className="w-3 h-3 text-cyan-400" />
                                <span>Save to Evidence Locker</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  onOpenRecoveryGuide({
                                    upiOrAccount: msg.analysis?.extractedPaymentIds[0] || "",
                                    claimedCompany: msg.analysis?.upiChecks[0]?.claimedBrands[0] || "",
                                    amountPaid: prevUserMsg.match(/(?:₹|Rs\.?)\s*[\d,]+/i)?.[0] || "",
                                  })
                                }
                                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
                              >
                                <PhoneCall className="w-3 h-3" />
                                <span>Paid Already? 1930 Recovery</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="text-[10px] text-slate-400 text-right font-mono">{msg.timestamp}</div>
                    </div>
                  </div>
                );
              })}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-[#202c33] text-slate-300 rounded-xl px-4 py-2 text-xs font-mono">
                    Checking UPI ledger, domain &amp; urgency markers...
                  </div>
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessageToBot();
              }}
              className="p-3 bg-[#202c33] border-t border-slate-800 flex items-center gap-2"
            >
              <input
                id="whatsapp-bot-input"
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Paste or forward suspicious WhatsApp message, link, or UPI ID..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#2a3942] text-white placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
              <button
                id="whatsapp-bot-send-btn"
                type="submit"
                disabled={loading || !inputText.trim()}
                className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white transition-colors shrink-0"
                aria-label="Send message to WhatsApp bot"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* Mode 2: Live Browser Extension Shield Overlay Simulation */
        <div className="js-card rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b js-divider">
            <div>
              <h2 className="text-base sm:text-lg font-bold js-text-primary flex items-center gap-2">
                <Chrome className="w-5 h-5 js-text-brand" />
                <span>Real-Time Browser Shield Overlay (Chrome / Edge Extension)</span>
              </h2>
              <p className="text-xs js-text-muted">
                When a user opens a lookalike job portal or WhatsApp Web link requesting an advance UPI fee, JobShield injects an instant blocking banner.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSimulatedPage("scam_portal");
                  setBrowserBannerDismissed(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  simulatedPage === "scam_portal" ? "js-btn-primary" : "js-btn-neutral"
                }`}
              >
                Spoofed Domain Page
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimulatedPage("upi_pay_prompt");
                  setBrowserBannerDismissed(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  simulatedPage === "upi_pay_prompt" ? "js-btn-primary" : "js-btn-neutral"
                }`}
              >
                WhatsApp Web Fee Intercept
              </button>
            </div>
          </div>

          {/* Simulated Browser Viewport */}
          <div className="js-surface-inset rounded-xl overflow-hidden shadow-md">
            {/* Browser Chrome Bar */}
            <div className="js-card-secondary px-4 py-2.5 border-b js-divider flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
              </div>
              <div className="js-alert-danger flex-1 px-3 py-1 rounded-lg text-xs font-mono flex items-center justify-between gap-2">
                <span className="js-text-danger truncate">
                  {simulatedPage === "scam_portal"
                    ? "https://careers-tcs-onboarding-portal.xyz/pay-laptop-deposit"
                    : "https://web.whatsapp.com — Chat: +91 98450 12891 (HR Desk)"}
                </span>
                <span className="js-badge-danger text-[10px] px-1.5 py-0.5 rounded shrink-0">
                  LOOKALIKE DETECTED
                </span>
              </div>
              <div className="js-badge-success px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>JobShield Active</span>
              </div>
            </div>

            {/* Real-Time Risk Interception Overlay */}
            <div className="p-6 relative min-h-[290px] flex flex-col justify-between gap-4">
              {!browserBannerDismissed && (
                <div className="js-alert-danger p-4 rounded-xl border-2 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="w-7 h-7 js-text-danger shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="text-sm font-extrabold js-text-danger">
                        JOBSHIELD REAL-TIME WARNING: STOP BEFORE PAYING
                      </div>
                      <p className="text-xs js-text-primary leading-relaxed">
                        {simulatedPage === "scam_portal"
                          ? "This domain (careers-tcs-onboarding-portal.xyz) is NOT an official Tata Consultancy Services website (tcs.com). It requests ₹2,500 via personal UPI (tcs.recruit@okaxis), flagged in 14 scam reports."
                          : "Detected UPI demand (tcs.recruit@okaxis) + urgency phrase ('pay within 2 hours'). Genuine companies never charge laptop or registration fees on WhatsApp."}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenRecoveryGuide({
                          upiOrAccount: "tcs.recruit@okaxis",
                          claimedCompany: "Tata Consultancy Services (TCS)",
                          amountPaid: "₹2,500",
                        })
                      }
                      className="js-btn-danger px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap"
                    >
                      Already Paid? 1930 Help
                    </button>
                    <button
                      type="button"
                      onClick={() => setBrowserBannerDismissed(true)}
                      className="js-btn-neutral px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap"
                    >
                      Dismiss Preview
                    </button>
                  </div>
                </div>
              )}

              {/* Underlying Simulated Fake Checkout Page */}
              <div className="js-card p-5 rounded-xl opacity-85 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-bold js-text-primary">
                    {simulatedPage === "scam_portal"
                      ? "Candidate Onboarding Fee — ₹2,500.00 (Pay within 01:42:10)"
                      : "Message from HR Desk (+91 98450 12891):"}
                  </div>
                  <ExternalLink className="w-4 h-4 js-text-muted" />
                </div>
                <p className="text-xs js-text-secondary font-mono">
                  {simulatedPage === "scam_portal"
                    ? "UPI Handle: tcs.recruit@okaxis • Remark: Laptop Courier Deposit • Mandatory before joining."
                    : "Transfer ₹2,500 to tcs.recruit@okaxis within 2 hours and send screenshot here. Limited seats."}
                </p>
                {browserBannerDismissed && (
                  <button
                    type="button"
                    onClick={() => setBrowserBannerDismissed(false)}
                    className="js-btn-primary px-3 py-1.5 rounded-lg text-xs font-semibold"
                  >
                    Re-trigger Real-Time Shield Banner
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
