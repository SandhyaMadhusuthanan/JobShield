import { PressureAnalysis, PressureTacticHighlight } from "../types";

interface RuleDefinition {
  idPrefix: string;
  regex: RegExp;
  category: PressureTacticHighlight["category"];
  categoryLabel: string;
  severity: "high" | "medium";
  explanation: string;
  authenticAlternative: string;
}

const PRESSURE_RULES: RuleDefinition[] = [
  {
    idPrefix: "time-deadline",
    regex:
      /\b(pay\s+within\s+\d+\s*(?:hours?|hrs?|minutes?|mins?)|within\s+\d+\s*(?:hours?|hrs?|minutes?|mins?)|before\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)|expires?\s+(?:today|tonight|in\s+\d+\s*(?:hours?|hrs?|minutes?))|pay\s+immediately|act\s+fast|last\s+chance|urgent(?:ly)?\s+(?:pay|deposit|transfer|required)|today\s+only|final\s+deadline\s+today)\b/gi,
    category: "time_urgency",
    categoryLabel: "Artificial Time Deadline",
    severity: "high",
    explanation:
      "Scammers manufacture artificial countdown clocks (like 'within 2 hours' or 'before 4 PM') to trigger panic and stop you from checking with family, friends, or the real company.",
    authenticAlternative:
      "Legitimate employers give candidates 3–7 business days to review offers and never attach payment countdowns.",
  },
  {
    idPrefix: "scarcity-fomo",
    regex:
      /\b(limited\s+seats?(?:\s+left|\s+remaining|\s+available)?|only\s+\d+\s+(?:seats?|slots?|vacancies|positions?)\s+(?:left|remaining)|first\s+come\s+first\s+serve|spots?\s+filling\s+fast|final\s+vacancy|last\s+\d+\s+slots?)\b/gi,
    category: "scarcity_fomo",
    categoryLabel: "Manufactured Scarcity (FOMO)",
    severity: "high",
    explanation:
      "Claiming 'limited seats' creates fear of missing out so you rush to pay a deposit or share sensitive documents without verifying the job requisition.",
    authenticAlternative:
      "Real corporate hiring evaluates candidate merit through scheduled interview rounds—not a race to pay first.",
  },
  {
    idPrefix: "secrecy-isolation",
    regex:
      /\b(don'?t\s+tell\s+anyone|do\s+not\s+tell\s+anyone|keep\s+(?:this|it)\s+(?:strictly\s+)?(?:confidential|secret|private)|do\s+not\s+(?:share|discuss)\s+with\s+(?:anyone|family|friends|college|others)|only\s+communicate\s+on\s+(?:whatsapp|telegram)|private\s+hr\s+channel)\b/gi,
    category: "secrecy_isolation",
    categoryLabel: "Secrecy & Isolation Tactic",
    severity: "high",
    explanation:
      "Asking you to hide the offer ('don't tell anyone') is a major psychological red flag designed to isolate you from people who would immediately spot the scam.",
    authenticAlternative:
      "Genuine job offers are proud milestones you can freely verify with your college placement cell, family, or official HR.",
  },
  {
    idPrefix: "coercive-threat",
    regex:
      /\b(offer\s+will\s+be\s+cancelled|registration\s+will\s+be\s+(?:cancelled|rejected|forfeited)|spot\s+will\s+be\s+given\s+to\s+(?:another|next)|blacklisted|forfeit\s+your\s+(?:offer|slot|seat)|legal\s+action\s+if\s+not\s+paid|mandatory\s+before\s+onboarding)\b/gi,
    category: "coercive_threat",
    categoryLabel: "Coercive Threat & Fear",
    severity: "high",
    explanation:
      "Threatening cancellation or blacklisting forces compliance through fear, making victims believe they will lose a dream career unless they obey right away.",
    authenticAlternative:
      "Authentic HR teams never threaten candidates with blacklisting or automatic revocation over fees.",
  },
  {
    idPrefix: "bypass-lure",
    regex:
      /\b(no\s+(?:interview|exam|written\s+test)\s+required|without\s+(?:technical\s+)?(?:round|interview)|direct\s+joining|instant\s+(?:selection|offer|approval)|guaranteed\s+(?:placement|job)|vip\s+(?:recharge|task|unlock))\b/gi,
    category: "bypass_lure",
    categoryLabel: "Too-Good-To-Be-True Bypass Lure",
    severity: "medium",
    explanation:
      "Promising 'direct joining' or 'no interview required' exploits job-seeker eagerness by skipping standard corporate vetting before introducing a fee.",
    authenticAlternative:
      "Real enterprises always conduct structured technical or HR assessments before issuing formal offers.",
  },
];

function splitIntoSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function detectPressureAndUrgency(text: string = ""): PressureAnalysis {
  const cleanText = text.trim();
  if (!cleanText) {
    return {
      detected: false,
      score: 0,
      riskSummary: "No message text provided for psychological pressure analysis.",
      tactics: [],
      analyzedText: "",
    };
  }

  const sentences = splitIntoSentences(cleanText);
  const tactics: PressureTacticHighlight[] = [];
  const seenPhrases = new Set<string>();

  for (const sentence of sentences) {
    for (const rule of PRESSURE_RULES) {
      rule.regex.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = rule.regex.exec(sentence)) !== null) {
        const phrase = match[0].trim();
        const dedupeKey = `${rule.category}:${phrase.toLowerCase()}`;
        if (!seenPhrases.has(dedupeKey)) {
          seenPhrases.add(dedupeKey);
          tactics.push({
            id: `${rule.idPrefix}-${tactics.length + 1}`,
            phrase,
            sentence,
            category: rule.category,
            categoryLabel: rule.categoryLabel,
            severity: rule.severity,
            explanation: rule.explanation,
            authenticAlternative: rule.authenticAlternative,
          });
        }
      }
    }
  }

  // Also check general urgency tokens if no multi-word rule triggered
  if (tactics.length === 0) {
    const urgentSentence = sentences.find((s) => /\b(urgent|hurry|immediately|asap|right now)\b/i.test(s));
    if (urgentSentence) {
      const m = urgentSentence.match(/\b(urgent|hurry|immediately|asap|right now)\b/i);
      if (m) {
        tactics.push({
          id: "general-urgency-1",
          phrase: m[0],
          sentence: urgentSentence,
          category: "time_urgency",
          categoryLabel: "Urgency Framing",
          severity: "medium",
          explanation:
            "Urgency framing pushes candidates into quick decisions without verifying the recruiter's identity.",
          authenticAlternative: "Take time to verify the sender's corporate email and careers portal listing.",
        });
      }
    }
  }

  const highCount = tactics.filter((t) => t.severity === "high").length;
  const mediumCount = tactics.filter((t) => t.severity === "medium").length;
  const score = Math.min(100, highCount * 28 + mediumCount * 16);

  let riskSummary = "No manipulative psychological pressure tactics detected in the message.";
  if (tactics.length > 0) {
    riskSummary = `Detected ${tactics.length} psychological manipulation tactic${tactics.length > 1 ? "s" : ""} engineered to rush or isolate the candidate.`;
  }

  return {
    detected: tactics.length > 0,
    score,
    riskSummary,
    tactics,
    analyzedText: cleanText,
  };
}

export function extractPaymentHandlesFromText(text: string = ""): string[] {
  const handles = new Set<string>();
  const upiRegex = /\b[a-zA-Z0-9._-]{2,}@(?:okaxis|okicici|oksbi|okhdfcbank|ybl|ibl|axl|paytm|icici|sbi|hdfcbank|apl|upi|fbl|kotak|indus|barodampay|federal|airtel|jio)\b/gi;
  let match: RegExpExecArray | null;
  while ((match = upiRegex.exec(text)) !== null) {
    handles.add(match[0].toLowerCase());
  }
  return Array.from(handles);
}
