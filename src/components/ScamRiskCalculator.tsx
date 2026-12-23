import React, { useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { ShieldAlert, ShieldCheck, AlertTriangle, CheckCircle2, RotateCcw, ArrowRight, Award } from "lucide-react";

interface Question {
  id: number;
  question: string;
  options: {
    text: string;
    riskPoints: number;
    flag?: string;
  }[];
}

const QUESTIONS: Question[] = [
  {
    id: 1,
    question: "Did the recruiter ask for any money (registration fee, laptop courier, training, or gate pass)?",
    options: [
      { text: "No, strictly ₹0 requested.", riskPoints: 0 },
      { text: "They mentioned a 'refundable' deposit before laptop delivery or interview.", riskPoints: 40, flag: "Advance Fee Demand" },
      { text: "They asked for medical test / uniform charges at joining.", riskPoints: 35, flag: "Upfront Charge Demand" },
    ],
  },
  {
    id: 2,
    question: "What email domain did the recruiter reach out from?",
    options: [
      { text: "Official corporate domain (e.g. name@tcs.com, name@google.com).", riskPoints: 0 },
      { text: "Public free webmail (e.g. @gmail.com, @yahoo.com, @rediffmail.com).", riskPoints: 30, flag: "Free Webmail Usage" },
      { text: "Lookalike domain (e.g. @tcs-careers-portal.com, @infosys-hr-team.org).", riskPoints: 35, flag: "Spoofed Domain" },
      { text: "Only contacted via WhatsApp or Telegram DM, no email.", riskPoints: 25, flag: "No Verified Corporate Email" },
    ],
  },
  {
    id: 3,
    question: "How was the interview or selection process conducted?",
    options: [
      { text: "Formal video/in-person technical rounds with designated interviewers.", riskPoints: 0 },
      { text: "Offer letter issued directly without any technical interview or test.", riskPoints: 35, flag: "Instant Selection Without Screening" },
      { text: "Only simple WhatsApp text questions or fillable Google Form.", riskPoints: 25, flag: "Unprofessional Screening" },
    ],
  },
  {
    id: 4,
    question: "What sensitive identity documents (KYC) did they demand before issuing an offer?",
    options: [
      { text: "Standard resume only. Government IDs requested only on the official employee portal after formal offer.", riskPoints: 0 },
      { text: "Demanded clear unmasked Aadhaar, PAN card, and blank signed cheque over WhatsApp upfront.", riskPoints: 30, flag: "Premature PII Harvesting" },
      { text: "Asked for bank login credentials or OTP to 'deposit initial stipend'.", riskPoints: 45, flag: "Direct Credential Phishing" },
    ],
  },
  {
    id: 5,
    question: "Is there any high-pressure deadline or urgent ultimatum attached?",
    options: [
      { text: "Reasonable timeline (several days or weeks) to review and accept.", riskPoints: 0 },
      { text: "'Offer expires in 2 hours / 4 PM today unless payment is completed immediately.'", riskPoints: 30, flag: "Artificial Urgency & Pressure" },
    ],
  },
];

interface Props {
  onSelectScamPresetForFullScan?: (prompt: string) => void;
}

export const ScamRiskCalculator: React.FC<Props> = () => {
  const { renderText } = useLanguage();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showResult, setShowResult] = useState(false);

  const handleSelect = (questionId: number, optionIndex: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleCalculate = () => {
    setShowResult(true);
  };

  const handleReset = () => {
    setAnswers({});
    setShowResult(false);
  };

  let totalRiskScore = 0;
  const flaggedItems: string[] = [];

  QUESTIONS.forEach((q) => {
    const selectedIdx = answers[q.id];
    if (selectedIdx !== undefined) {
      const option = q.options[selectedIdx];
      totalRiskScore += option.riskPoints;
      if (option.flag) {
        flaggedItems.push(option.flag);
      }
    }
  });

  const normalizedRisk = Math.min(100, totalRiskScore);
  const trustIndex = Math.max(0, 100 - normalizedRisk);
  const allAnswered = QUESTIONS.every((q) => answers[q.id] !== undefined);

  return (
    <div id="scam-calculator-container" className="js-card rounded-2xl p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b js-divider">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-1.5 rounded-lg js-badge-warning">
              <Award className="w-5 h-5" />
            </span>
            <h2 className="text-lg sm:text-xl font-bold js-text-primary tracking-tight">
              {renderText("scamCalcTitle", "30-Second Rapid Scam Risk Assessment")}
            </h2>
          </div>
          <p className="text-xs sm:text-sm js-text-muted mt-1">
            {renderText("scamCalcDesc", "Answer 5 quick questions about any job offer or recruiter communication to calculate your immediate fraud risk.")}
          </p>
        </div>

        {showResult && (
          <button
            onClick={handleReset}
            className="px-3.5 py-1.5 rounded-xl js-btn-secondary text-xs font-semibold flex items-center space-x-1.5 self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retake Assessment</span>
          </button>
        )}
      </div>

      {!showResult ? (
        <div className="space-y-6">
          {QUESTIONS.map((q, idx) => (
            <div key={q.id} className="p-4 sm:p-5 rounded-xl js-surface-inset space-y-3">
              <div className="flex items-start space-x-3">
                <span className="w-6 h-6 rounded-full js-badge-primary font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  0{idx + 1}
                </span>
                <h3 className="text-sm sm:text-base font-semibold js-text-primary">
                  {q.question}
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-2 pl-9">
                {q.options.map((opt, optIdx) => {
                  const isSelected = answers[q.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleSelect(q.id, optIdx)}
                      className={`text-left p-3 rounded-xl text-xs sm:text-sm transition-all flex items-center justify-between border ${
                        isSelected
                          ? "js-nav-item-active ring-1 ring-[var(--primary-color)]"
                          : "js-card js-text-secondary hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <span>{opt.text}</span>
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-[var(--nav-active-text)] shrink-0 ml-2" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="pt-2 flex justify-end">
            <button
              onClick={handleCalculate}
              disabled={!allAnswered}
              className="px-8 py-3.5 js-btn-primary font-bold text-sm sm:text-base rounded-xl shadow-md flex items-center space-x-2"
            >
              <span>Calculate Recruitment Trust Risk</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-fadeIn">
          <div
            className={`p-6 sm:p-8 rounded-2xl border-2 ${
              trustIndex > 70
                ? "js-alert-success"
                : trustIndex > 40
                ? "js-alert-warning"
                : "js-alert-danger"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b js-divider">
              <div className="flex items-center space-x-3">
                {trustIndex > 70 ? (
                  <ShieldCheck className="w-10 h-10 js-text-success shrink-0" />
                ) : trustIndex > 40 ? (
                  <AlertTriangle className="w-10 h-10 js-text-warning shrink-0" />
                ) : (
                  <ShieldAlert className="w-10 h-10 js-text-danger shrink-0" />
                )}
                <div>
                  <span className="text-xs font-mono font-bold uppercase tracking-wider js-text-muted">
                    Assessment Outcome
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black js-text-primary">
                    {trustIndex > 70
                      ? "Low Scam Risk — Standard Precautions"
                      : trustIndex > 40
                      ? "Moderate Suspicion — Verification Advised"
                      : "Critical Employment Fraud Warning — 95%+ Scam Probability"}
                  </h3>
                </div>
              </div>

              <div className="self-start sm:self-auto js-card p-3 rounded-xl min-w-[130px] text-center">
                <div className="text-[10px] font-mono uppercase js-text-muted">Risk Score</div>
                <div className="text-2xl font-black js-text-primary font-mono tabular-nums">{normalizedRisk}% Risk</div>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider js-text-secondary">
                Critical Red Flags Identified in Your Responses:
              </h4>
              {flaggedItems.length === 0 ? (
                <div className="text-xs js-text-success font-medium">
                  No major immediate red flags found. Ensure communications continue through verified corporate domains.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 pt-1">
                  {flaggedItems.map((flag, idx) => (
                    <span
                      key={idx}
                      className="text-xs px-3 py-1 js-badge-danger rounded-lg font-semibold flex items-center gap-1.5"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      {flag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 p-4 rounded-xl js-card text-xs js-text-secondary leading-relaxed space-y-2">
              <div className="font-bold js-text-primary">Immediate Recommended Action:</div>
              {trustIndex < 50 ? (
                <p>
                  DO NOT transfer any money or provide unmasked identity documents. Inform the recruiter you will only communicate via the company&apos;s verified email domain published on their official careers site.
                </p>
              ) : (
                <p>
                  Cross-check the job ID on the enterprise&apos;s official careers portal. Do not share bank OTPs or transfer advance fees under any circumstances.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
