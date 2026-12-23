import React, { useState } from "react";
import { VerificationStep } from "../types";
import { CheckSquare, Square, Copy, Check, ShieldCheck, ExternalLink, MessageCircle, AlertCircle } from "lucide-react";

interface Props {
  steps: VerificationStep[];
  safeResponseScript: string;
  claimedCompany: string;
  targetRole: string;
}

export const VerificationPathSection: React.FC<Props> = ({
  steps,
  safeResponseScript,
}) => {
  const [completedStepIds, setCompletedStepIds] = useState<number[]>([]);
  const [copiedScript, setCopiedScript] = useState(false);
  const [activeTab, setActiveTab] = useState<"checklist" | "response_script">("checklist");

  const toggleStep = (id: number) => {
    if (completedStepIds.includes(id)) {
      setCompletedStepIds(completedStepIds.filter((s) => s !== id));
    } else {
      setCompletedStepIds([...completedStepIds, id]);
    }
  };

  const handleCopyScript = () => {
    navigator.clipboard.writeText(safeResponseScript);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  const progressPercent = Math.round((completedStepIds.length / (steps.length || 1)) * 100);

  return (
    <div id="verification-path-container" className="js-card rounded-xl p-5 sm:p-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b js-divider">
        <div className="flex items-center space-x-2.5">
          <div className="js-badge-success p-2 rounded-lg">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-semibold js-text-primary flex flex-wrap items-center gap-2">
              Actionable Verification Path
              <span className="js-badge-success text-xs font-medium px-2 py-0.5 rounded">
                Step-by-Step Evidence Gathering
              </span>
            </h3>
            <p className="text-xs js-text-muted">
              What concrete evidence must you obtain before committing any time, money, or personal data?
            </p>
          </div>
        </div>

        {/* Action Tabs */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab("checklist")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === "checklist"
                ? "js-nav-item-active"
                : "js-btn-neutral"
            }`}
          >
            Verification Checklist ({completedStepIds.length}/{steps.length})
          </button>
          <button
            onClick={() => setActiveTab("response_script")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center space-x-1.5 ${
              activeTab === "response_script"
                ? "js-nav-item-active"
                : "js-btn-neutral"
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Counter-Script for Recruiter</span>
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-4 js-surface-inset rounded-xl p-4">
        <div className="flex justify-between items-center text-xs mb-2">
          <span className="js-text-secondary font-medium">Candidate Due-Diligence Progress:</span>
          <span className="js-text-success font-bold tabular-nums">{progressPercent}% Completed</span>
        </div>
        <div className="w-full bg-[var(--border-color)] rounded-full h-2 overflow-hidden">
          <div
            className="h-2 rounded-full transition-all duration-500 bg-[var(--accent-color)]"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {activeTab === "checklist" ? (
        <div className="mt-5 space-y-3">
          {steps.map((step) => {
            const isDone = completedStepIds.includes(step.id);
            return (
              <div
                key={step.id}
                id={`step-${step.id}`}
                onClick={() => toggleStep(step.id)}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  isDone ? "js-alert-success" : "js-surface-inset"
                }`}
              >
                <div className="flex items-start space-x-3">
                  <button
                    type="button"
                    className="mt-0.5 js-text-success focus:outline-none shrink-0"
                    aria-label="Toggle step"
                  >
                    {isDone ? (
                      <CheckSquare className="w-5 h-5 js-text-success" />
                    ) : (
                      <Square className="w-5 h-5 js-text-muted" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4
                        className={`text-sm font-semibold ${
                          isDone ? "js-text-success line-through opacity-80" : "js-text-primary"
                        }`}
                      >
                        Step {step.id}: {step.title}
                      </h4>
                      <span className="js-badge-neutral text-[10px] font-mono uppercase px-2 py-0.5 rounded shrink-0">
                        {step.actionType.replace("_", " ")}
                      </span>
                    </div>

                    <p className="mt-1 text-xs js-text-secondary leading-relaxed">
                      {step.instruction}
                    </p>

                    {step.actionPayload && (
                      <div className="mt-2.5 flex items-center gap-2">
                        <a
                          href={step.actionPayload}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="js-badge-cyan inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-md hover:opacity-85 transition-opacity"
                        >
                          <ExternalLink className="w-3.5 h-3.5 mr-1" /> Open Verification Tool / Search
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-5 js-surface-inset rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 border-b js-divider">
            <div className="flex items-center space-x-2">
              <MessageCircle className="w-4 h-4 js-text-brand" />
              <span className="text-xs font-semibold js-text-brand uppercase tracking-wider">
                Safe Recruiter Inquiry Script
              </span>
            </div>
            <button
              id="copy-safe-script-btn"
              onClick={handleCopyScript}
              className="js-btn-primary inline-flex items-center px-3 py-1 rounded-lg text-xs font-medium shadow-sm"
            >
              {copiedScript ? (
                <>
                  <Check className="w-3.5 h-3.5 mr-1" /> Copied!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 mr-1" /> Copy Safe Reply
                </>
              )}
            </button>
          </div>

          <p className="text-xs js-text-secondary mt-2">
            Send this exact professional response to the recruiter on WhatsApp, Telegram, or Email. Legitimate recruiters will readily provide corporate credentials, while scammers will stall or become aggressive:
          </p>

          <div className="js-card mt-3 p-3.5 rounded-lg font-mono text-xs js-text-primary leading-relaxed whitespace-pre-wrap">
            {safeResponseScript}
          </div>

          <div className="mt-3 p-2.5 rounded-lg js-alert-warning flex items-center space-x-2 text-xs">
            <AlertCircle className="w-4 h-4 js-text-warning shrink-0" />
            <span className="js-text-secondary">
              If the recruiter demands money, refuses an official corporate email, or threatens cancellation, cease contact immediately.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
