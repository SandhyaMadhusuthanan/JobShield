import React, { useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { Radio, Send, Sparkles, ArrowRight, CheckCircle2 } from "lucide-react";

export const BasicPhoneSimulator: React.FC = () => {
  const { renderText } = useLanguage();
  const [inputText, setInputText] = useState("VERIFY 9845012891");
  const [messages, setMessages] = useState<Array<{ sender: "user" | "jobshield"; text: string; time: string }>>([
    {
      sender: "jobshield",
      text: "JobShield Basic Phone Trust Gateway Active.\nSend: VERIFY <PHONE or COMPANY or EMAIL>\nExample: VERIFY 9845012891\nExample: VERIFY TCS",
      time: "09:00 AM",
    },
  ]);
  const [loading, setLoading] = useState(false);

  const handleSendSMS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const userMsg = inputText.trim();
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    setMessages((prev) => [...prev, { sender: "user", text: userMsg, time }]);
    setInputText("");
    setLoading(true);

    try {
      const res = await fetch("/api/ussd-sms/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inputMessage: userMsg }),
      });
      const data = await res.json();
      if (data.success) {
        setMessages((prev) => [
          ...prev,
          {
            sender: "jobshield",
            text: data.responseSMS,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
        ]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickCommand = (cmd: string) => {
    setInputText(cmd);
  };

  return (
    <div id="basic-phone-simulator-container" className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Banner */}
      <div className="js-card p-6 sm:p-8 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center space-x-3">
            <span className="js-badge-warning p-2 rounded-xl">
              <Radio className="w-6 h-6" />
            </span>
            <div>
              <span className="text-xs font-mono js-text-warning uppercase tracking-wider font-bold">
                {renderText("Rural & Basic Phone Accessibility", "ग्रामीण और बेसिक फ़ोन एक्सेसिबिलिटी")}
              </span>
              <h1 className="text-xl sm:text-2xl font-bold js-text-primary tracking-tight">
                JobShield SMS &amp; USSD Offline Verification Engine
              </h1>
            </div>
          </div>
          <p className="text-xs sm:text-sm js-text-secondary mt-2 max-w-2xl leading-relaxed">
            Over 500M+ job seekers in rural and semi-urban areas use feature phones and 2G/SMS channels. JobShield's lightweight USSD/SMS gateway allows any candidate to verify a recruiter phone number or job claim instantly via a free SMS command without needing internet access or smartphones.
          </p>
        </div>

        <div className="js-surface-inset p-4 rounded-xl text-center min-w-[180px]">
          <div className="text-[11px] font-mono uppercase js-text-muted">Toll-Free SMS Shortcode</div>
          <div className="text-xl font-bold js-text-warning font-mono tabular-nums mt-1">56161 / 1930</div>
          <div className="text-[10px] js-text-success mt-1 font-semibold">24/7 National Gateway</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Simulator Device Frame (Physical dark handset hardware bezel) */}
        <div className="lg:col-span-7 flex justify-center">
          <div className="w-full max-w-md bg-slate-900 rounded-[36px] p-5 border-4 border-slate-700 shadow-2xl relative ring-1 ring-slate-600">
            {/* Phone Top Speaker & Camera */}
            <div className="flex justify-center items-center space-x-2 mb-3">
              <div className="w-12 h-1.5 bg-slate-700 rounded-full"></div>
              <div className="w-2.5 h-2.5 bg-slate-700 rounded-full"></div>
            </div>

            {/* Screen Area */}
            <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800 h-[420px] flex flex-col justify-between overflow-hidden shadow-inner">
              {/* Screen Top Status Bar */}
              <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 pb-2 border-b border-slate-800">
                <span>BSNL / Jio 4G</span>
                <span className="font-bold text-amber-400">JOBSHIELD SMS</span>
                <span>Battery 88%</span>
              </div>

              {/* Messages Scroll Area */}
              <div className="flex-1 overflow-y-auto space-y-3 py-3 pr-1 text-xs">
                {messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[85%] p-3 rounded-xl whitespace-pre-wrap font-mono leading-relaxed text-[11px] ${
                        m.sender === "user"
                          ? "bg-amber-600 text-white rounded-br-none"
                          : "bg-slate-900 border border-slate-700 text-emerald-300 rounded-bl-none shadow-md"
                      }`}
                    >
                      {m.text}
                    </div>
                    <span className="text-[9px] text-slate-500 mt-0.5 px-1">{m.time}</span>
                  </div>
                ))}
                {loading && (
                  <div className="flex items-center space-x-2 text-[11px] text-amber-400 italic">
                    <span>Querying JobShield National Blacklist...</span>
                  </div>
                )}
              </div>

              {/* SMS Input Box */}
              <form onSubmit={handleSendSMS} className="pt-2 border-t border-slate-800 flex items-center gap-2">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type SMS (e.g. VERIFY 9845012891)"
                  className="flex-1 px-3 py-2 bg-slate-900 rounded-xl border border-slate-700 text-xs text-white placeholder-slate-500 font-mono focus:border-amber-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || !inputText.trim()}
                  className="p-2.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded-xl transition-colors shrink-0"
                  aria-label="Send SMS"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* Bottom Home Indicator */}
            <div className="flex justify-center mt-3">
              <div className="w-28 h-1 bg-slate-700 rounded-full"></div>
            </div>
          </div>
        </div>

        {/* Instructions and Test Commands */}
        <div className="lg:col-span-5 space-y-4">
          <div className="js-card rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold js-text-primary uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 js-text-warning" />
              Try Pre-Configured USSD Commands
            </h3>
            <p className="text-xs js-text-muted">
              Click any command below to populate the simulator SMS interface and observe real-time fraud mitigation responses:
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleQuickCommand("VERIFY 9845012891")}
                className="js-surface-inset w-full text-left p-3 rounded-xl text-xs transition-colors flex items-center justify-between hover:opacity-95"
              >
                <div>
                  <div className="font-bold js-text-danger font-mono">VERIFY 9845012891</div>
                  <div className="text-[11px] js-text-muted">Check known fake TCS recruiter WhatsApp number</div>
                </div>
                <ArrowRight className="w-4 h-4 js-text-muted shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => handleQuickCommand("VERIFY TCS")}
                className="js-surface-inset w-full text-left p-3 rounded-xl text-xs transition-colors flex items-center justify-between hover:opacity-95"
              >
                <div>
                  <div className="font-bold js-text-success font-mono">VERIFY TCS</div>
                  <div className="text-[11px] js-text-muted">Check official Tata Consultancy hiring policy</div>
                </div>
                <ArrowRight className="w-4 h-4 js-text-muted shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => handleQuickCommand("VERIFY indigo.air.careers@rediffmail.com")}
                className="js-surface-inset w-full text-left p-3 rounded-xl text-xs transition-colors flex items-center justify-between hover:opacity-95"
              >
                <div>
                  <div className="font-bold js-text-warning font-mono">VERIFY indigo.air.careers@rediffmail.com</div>
                  <div className="text-[11px] js-text-muted">Check airport ground staff scam email domain</div>
                </div>
                <ArrowRight className="w-4 h-4 js-text-muted shrink-0" />
              </button>
            </div>
          </div>

          {/* Accessibility Info Card */}
          <div className="js-card rounded-2xl p-5 text-xs js-text-secondary space-y-2">
            <div className="font-bold js-text-primary flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 js-text-success" />
              Key Accessibility Benefits:
            </div>
            <ul className="list-disc pl-4 space-y-1 js-text-muted">
              <li>Works on any ₹1,000 basic feature phone (Nokia, JioPhone, Lava).</li>
              <li>Zero data consumption or internet plan needed.</li>
              <li>Supports multi-lingual vernacular SMS translation (Hindi, Tamil, Telugu, Bengali, Kannada, Marathi).</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
