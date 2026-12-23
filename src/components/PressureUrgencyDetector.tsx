import React from "react";
import { PressureAnalysis, PressureTacticHighlight } from "../types";
import { AlertTriangle, ShieldCheck, Clock, Users, EyeOff, Ban, Sparkles, Flame } from "lucide-react";

interface Props {
  pressureAnalysis?: PressureAnalysis;
  rawText?: string;
}

const CATEGORY_META: Record<
  PressureTacticHighlight["category"],
  { badgeClass: string; markStyle: React.CSSProperties; icon: React.ReactNode }
> = {
  time_urgency: {
    badgeClass: "js-badge-danger",
    markStyle: {
      backgroundColor: "var(--danger-bg)",
      color: "var(--danger-text)",
      borderBottom: "2px solid var(--danger-color)",
    },
    icon: <Clock className="w-3.5 h-3.5 js-text-danger shrink-0" />,
  },
  scarcity_fomo: {
    badgeClass: "js-badge-warning",
    markStyle: {
      backgroundColor: "var(--warning-bg)",
      color: "var(--warning-text)",
      borderBottom: "2px solid var(--warning-color)",
    },
    icon: <Users className="w-3.5 h-3.5 js-text-warning shrink-0" />,
  },
  secrecy_isolation: {
    badgeClass: "js-badge-purple",
    markStyle: {
      backgroundColor: "var(--secondary-soft)",
      color: "var(--secondary-text)",
      borderBottom: "2px solid var(--secondary-color)",
    },
    icon: <EyeOff className="w-3.5 h-3.5 js-text-purple shrink-0" />,
  },
  coercive_threat: {
    badgeClass: "js-badge-danger",
    markStyle: {
      backgroundColor: "var(--danger-bg)",
      color: "var(--danger-text)",
      borderBottom: "2px solid var(--danger-color)",
    },
    icon: <Ban className="w-3.5 h-3.5 js-text-danger shrink-0" />,
  },
  bypass_lure: {
    badgeClass: "js-badge-warning",
    markStyle: {
      backgroundColor: "var(--warning-bg)",
      color: "var(--warning-text)",
      borderBottom: "2px solid var(--warning-color)",
    },
    icon: <Sparkles className="w-3.5 h-3.5 js-text-warning shrink-0" />,
  },
};

function renderHighlightedText(text: string, tactics: PressureTacticHighlight[]): React.ReactNode {
  if (!text) return null;
  if (!tactics.length) return <span>{text}</span>;

  interface MatchSpan {
    start: number;
    end: number;
    tactic: PressureTacticHighlight;
  }

  const spans: MatchSpan[] = [];
  const lowerText = text.toLowerCase();

  for (const tactic of tactics) {
    const needle = tactic.phrase.toLowerCase();
    if (!needle) continue;
    let searchFrom = 0;
    while (searchFrom < lowerText.length) {
      const idx = lowerText.indexOf(needle, searchFrom);
      if (idx === -1) break;
      const end = idx + needle.length;
      const overlaps = spans.some((s) => !(end <= s.start || idx >= s.end));
      if (!overlaps) {
        spans.push({ start: idx, end, tactic });
      }
      searchFrom = end;
    }
  }

  spans.sort((a, b) => a.start - b.start);

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  spans.forEach((span, index) => {
    if (span.start > cursor) {
      nodes.push(<React.Fragment key={`t-${index}`}>{text.slice(cursor, span.start)}</React.Fragment>);
    }
    const meta = CATEGORY_META[span.tactic.category] || CATEGORY_META.time_urgency;
    nodes.push(
      <mark
        key={`m-${index}`}
        style={meta.markStyle}
        className="px-1 rounded-sm font-semibold"
        title={`${span.tactic.categoryLabel}: ${span.tactic.explanation}`}
      >
        {text.slice(span.start, span.end)}
      </mark>
    );
    cursor = span.end;
  });

  if (cursor < text.length) {
    nodes.push(<React.Fragment key="t-end">{text.slice(cursor)}</React.Fragment>);
  }

  return nodes;
}

export const PressureUrgencyDetector: React.FC<Props> = ({ pressureAnalysis, rawText }) => {
  const analyzedText = pressureAnalysis?.analyzedText || rawText || "";
  const tactics = pressureAnalysis?.tactics || [];
  const score = pressureAnalysis?.score ?? 0;
  const detected = Boolean(pressureAnalysis?.detected && tactics.length > 0);

  return (
    <section
      id="pressure-urgency-detector-card"
      className="js-card rounded-2xl p-5 sm:p-6 space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b js-divider">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-xl ${detected ? "js-badge-danger" : "js-badge-success"}`}>
            {detected ? <Flame className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold js-text-primary tracking-tight">
              Pressure &amp; Urgency Tactic Detector
            </h3>
            <p className="text-xs js-text-muted">
              Highlights manipulative phrases engineered to rush, isolate, or intimidate candidates before verification.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          {detected ? (
            <div className="js-badge-danger px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 tabular-nums">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Manipulation Index: {score}/100 ({tactics.length} Flag{tactics.length > 1 ? "s" : ""})</span>
            </div>
          ) : (
            <div className="js-badge-success px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 tabular-nums">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>0 Coercive Phrases Detected</span>
            </div>
          )}
        </div>
      </div>

      {/* Inline Highlighted Message Body */}
      {analyzedText && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs js-text-muted">
            <span className="font-semibold js-text-secondary">Inspected Recruitment Communication</span>
            {detected && (
              <span className="text-[11px]">
                Highlighted segments indicate psychological pressure triggers
              </span>
            )}
          </div>
          <div className="js-surface-inset p-4 rounded-xl text-sm js-text-primary leading-relaxed whitespace-pre-wrap font-mono">
            {renderHighlightedText(analyzedText, tactics)}
          </div>
        </div>
      )}

      {/* Breakdown of Triggered Sentences */}
      {detected ? (
        <div className="space-y-3">
          <div className="text-xs font-semibold js-text-secondary">
            Flagged Sentences &amp; Psychological Breakdown ({tactics.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {tactics.map((tactic) => {
              const meta = CATEGORY_META[tactic.category] || CATEGORY_META.time_urgency;
              return (
                <div
                  key={tactic.id}
                  className="js-surface-inset p-4 rounded-xl space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold ${meta.badgeClass}`}
                      >
                        {meta.icon}
                        <span>{tactic.categoryLabel}</span>
                      </span>
                      <span
                        className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-semibold ${
                          tactic.severity === "high" ? "js-badge-danger" : "js-badge-warning"
                        }`}
                      >
                        {tactic.severity} pressure
                      </span>
                    </div>

                    <div className="js-card p-2.5 rounded-lg text-xs js-text-primary leading-relaxed">
                      &ldquo;{renderHighlightedText(tactic.sentence, [tactic])}&rdquo;
                    </div>

                    <p className="text-xs js-text-secondary leading-relaxed">
                      <span className="font-semibold js-text-danger">Why scammers use this: </span>
                      {tactic.explanation}
                    </p>
                  </div>

                  <div className="pt-2 border-t js-divider text-[11px] js-text-success leading-relaxed">
                    <span className="font-semibold">Real employer norm: </span>
                    {tactic.authenticAlternative}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="js-alert-success p-4 rounded-xl text-xs flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 js-text-success shrink-0 mt-0.5" />
          <span className="js-text-secondary">
            This text does not contain common high-pressure countdowns (&ldquo;pay within 2 hours&rdquo;), scarcity traps (&ldquo;limited seats&rdquo;), or secrecy requests (&ldquo;don&rsquo;t tell anyone&rdquo;). Still verify the sender&rsquo;s official domain before sharing personal documents.
          </span>
        </div>
      )}
    </section>
  );
};
