export type ThemeMode = "light" | "dark" | "custom";

export interface CustomThemeConfig {
  name: string;
  primaryColor: string;
  accentColor: string; // Secondary / accent colour
  bgColor: string;
  surfaceColor: string; // Card / surface colour
  textColor: string;
}

export const THEME_MODE_KEY = "jobshield_theme_mode_v1";
export const CUSTOM_CONFIG_KEY = "jobshield_custom_theme_v1";

/**
 * JobShield Official Default Custom Palette (mirrors JobShield brand identity)
 */
export const DEFAULT_CUSTOM_THEME: CustomThemeConfig = {
  name: "JobShield Indigo (Default)",
  primaryColor: "#4338CA",
  accentColor: "#059669",
  bgColor: "#F8FAFC",
  surfaceColor: "#FFFFFF",
  textColor: "#0F172A",
};

export const CUSTOM_THEME_PRESETS: CustomThemeConfig[] = [
  {
    name: "JobShield Indigo",
    primaryColor: "#4338CA",
    accentColor: "#059669",
    bgColor: "#F8FAFC",
    surfaceColor: "#FFFFFF",
    textColor: "#0F172A",
  },
  {
    name: "Midnight Indigo",
    primaryColor: "#6366F1",
    accentColor: "#059669",
    bgColor: "#080F1E",
    surfaceColor: "#172033",
    textColor: "#F8FAFC",
  },
  {
    name: "Royal Violet",
    primaryColor: "#7C3AED",
    accentColor: "#06B6D4",
    bgColor: "#0B0A1A",
    surfaceColor: "#16142E",
    textColor: "#F8FAFC",
  },
  {
    name: "Deep Emerald Vault",
    primaryColor: "#059669",
    accentColor: "#06B6D4",
    bgColor: "#061317",
    surfaceColor: "#0E2229",
    textColor: "#F0FDFA",
  },
  {
    name: "Civic Ivory & Purple",
    primaryColor: "#7C3AED",
    accentColor: "#059669",
    bgColor: "#F6F5FA",
    surfaceColor: "#FFFFFF",
    textColor: "#0F172A",
  },
  {
    name: "Coastal Cyan Trust",
    primaryColor: "#0284C7",
    accentColor: "#059669",
    bgColor: "#F0F7FF",
    surfaceColor: "#FFFFFF",
    textColor: "#0F172A",
  },
];

export function normalizeHex(hex: string | undefined, fallback: string): string {
  if (!hex || typeof hex !== "string") return fallback;
  const cleaned = hex.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(cleaned)) {
    const r = cleaned[1];
    const g = cleaned[2];
    const b = cleaned[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const safe = normalizeHex(hex, "#0F172A");
  return {
    r: parseInt(safe.slice(1, 3), 16),
    g: parseInt(safe.slice(3, 5), 16),
    b: parseInt(safe.slice(5, 7), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return rgbToHex(
    a.r + (b.r - a.r) * w,
    a.g + (b.g - a.g) * w,
    a.b + (b.b - a.b) * w
  );
}

export function rgbaFromHex(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const srgb = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

export function getAccessibleTextOn(bgHex: string): string {
  return getContrastRatio("#FFFFFF", bgHex) >= getContrastRatio("#0F172A", bgHex)
    ? "#FFFFFF"
    : "#0F172A";
}

/**
 * Guarantees WCAG contrast >= minRatio by nudging fgHex toward white or slate-900
 * depending on the luminance of surfaceHex.
 */
export function ensureContrast(
  fgHex: string,
  surfaceHex: string,
  minRatio = 4.5
): string {
  if (getContrastRatio(fgHex, surfaceHex) >= minRatio) return fgHex;
  const target = getAccessibleTextOn(surfaceHex);
  for (let step = 1; step <= 20; step++) {
    const candidate = mixHex(fgHex, target, step / 20);
    if (getContrastRatio(candidate, surfaceHex) >= minRatio) {
      return candidate;
    }
  }
  return target;
}

export function migrateCustomConfig(raw: any): CustomThemeConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_CUSTOM_THEME;
  return {
    name: typeof raw.name === "string" && raw.name ? raw.name : "Custom Palette",
    primaryColor: normalizeHex(raw.primaryColor || raw.accentColor, DEFAULT_CUSTOM_THEME.primaryColor),
    accentColor: normalizeHex(raw.accentColor, DEFAULT_CUSTOM_THEME.accentColor),
    bgColor: normalizeHex(raw.bgColor, DEFAULT_CUSTOM_THEME.bgColor),
    surfaceColor: normalizeHex(raw.surfaceColor, DEFAULT_CUSTOM_THEME.surfaceColor),
    textColor: normalizeHex(raw.textColor, DEFAULT_CUSTOM_THEME.textColor),
  };
}

export interface ComputedCustomTokens {
  baseAppearance: "dark" | "light";
  contrastWarning: string | null;
  cssVars: Record<string, string>;
}

export function computeCustomThemeTokens(config: CustomThemeConfig): ComputedCustomTokens {
  const primary = normalizeHex(config.primaryColor, DEFAULT_CUSTOM_THEME.primaryColor);
  const secondaryAccent = normalizeHex(config.accentColor, DEFAULT_CUSTOM_THEME.accentColor);
  const bg = normalizeHex(config.bgColor, DEFAULT_CUSTOM_THEME.bgColor);
  const card = normalizeHex(config.surfaceColor, DEFAULT_CUSTOM_THEME.surfaceColor);
  const rawText = normalizeHex(config.textColor, DEFAULT_CUSTOM_THEME.textColor);

  const bgIsDark = getRelativeLuminance(bg) < 0.35;
  const cardIsDark = getRelativeLuminance(card) < 0.35;
  const baseAppearance: "dark" | "light" = cardIsDark ? "dark" : "light";

  // Check WCAG AA contrast on both page background and card surfaces
  const cardContrast = getContrastRatio(card, rawText);
  const bgContrast = getContrastRatio(bg, rawText);

  let contrastWarning: string | null = null;
  let effectiveCardText = rawText;

  if (cardIsDark !== bgIsDark) {
    contrastWarning =
      "Page background and card surface have opposite brightness. Adjusted text contrast for legibility across both surfaces.";
  }

  if (cardContrast < 4.5) {
    contrastWarning =
      contrastWarning ||
      "Selected text color has low contrast against your card surface. Auto-adjusting contrast for WCAG AA readability.";
    effectiveCardText = ensureContrast(rawText, card, 4.5);
  }

  let effectiveBgText = rawText;
  if (bgContrast < 4.5) {
    contrastWarning =
      contrastWarning ||
      "Selected text color has low contrast against your page background. Auto-adjusting contrast for readability.";
    effectiveBgText = ensureContrast(rawText, bg, 4.5);
  }

  // Secondary surface (header/modal bars) aligns with card polarity for crisp text
  const secondarySurface =
    bgIsDark === cardIsDark
      ? cardIsDark
        ? mixHex(bg, card, 0.45)
        : mixHex(card, "#FFFFFF", 0.7)
      : cardIsDark
      ? mixHex(card, "#000000", 0.25)
      : mixHex(card, "#FFFFFF", 0.65);

  // Elevated surface (neutral buttons, table heads, hover rows) stays close to card polarity
  const elevatedSurface = cardIsDark
    ? mixHex(card, "#FFFFFF", 0.08)
    : mixHex(card, "#0F172A", 0.05);

  // Inset containers live inside cards, so they always share card polarity
  const insetSurface =
    bgIsDark === cardIsDark
      ? bg
      : cardIsDark
      ? mixHex(card, "#000000", 0.28)
      : mixHex(card, "#0F172A", 0.04);

  const borderColor = cardIsDark ? mixHex(card, "#FFFFFF", 0.16) : mixHex(card, "#0F172A", 0.14);
  const borderStrong = cardIsDark ? mixHex(card, "#FFFFFF", 0.28) : mixHex(card, "#0F172A", 0.26);

  const textSecondary = ensureContrast(
    mixHex(effectiveCardText, card, cardIsDark ? 0.22 : 0.26),
    card,
    4.5
  );
  const textMuted = ensureContrast(
    mixHex(effectiveCardText, card, cardIsDark ? 0.36 : 0.42),
    card,
    4.5
  );

  const buttonText = getAccessibleTextOn(primary);
  const primaryHover =
    getRelativeLuminance(primary) < 0.35
      ? mixHex(primary, "#FFFFFF", 0.14)
      : mixHex(primary, "#000000", 0.14);

  const primaryText = ensureContrast(primary, card, 4.5);

  const secondaryBtnBg = cardIsDark ? mixHex(primary, card, 0.72) : mixHex(primary, "#FFFFFF", 0.88);
  const secondaryBtnHover = cardIsDark ? mixHex(primary, card, 0.58) : mixHex(primary, "#FFFFFF", 0.8);
  const rawSecondaryBtnText = cardIsDark
    ? mixHex(primary, "#FFFFFF", 0.78)
    : mixHex(primary, "#0F172A", 0.22);
  const secondaryBtnText = ensureContrast(rawSecondaryBtnText, secondaryBtnBg, 4.5);

  const inputBg = cardIsDark ? mixHex(card, "#000000", 0.14) : "#FFFFFF";
  const inputText = getAccessibleTextOn(inputBg);
  const inputPlaceholder = ensureContrast(mixHex(inputText, inputBg, 0.42), inputBg, 4.5);

  const accentText = ensureContrast(
    cardIsDark ? mixHex(secondaryAccent, "#FFFFFF", 0.35) : mixHex(secondaryAccent, "#0F172A", 0.2),
    card,
    4.5
  );
  const secondaryPurpleText = ensureContrast(cardIsDark ? "#DDD6FE" : "#6D28D9", card, 4.5);
  const cyanText = ensureContrast(cardIsDark ? "#67E8F9" : "#0E7490", card, 4.5);
  const successText = ensureContrast(cardIsDark ? "#6EE7B7" : "#047857", card, 4.5);
  const warningText = ensureContrast(cardIsDark ? "#FCD34D" : "#B45309", card, 4.5);
  const dangerText = ensureContrast(cardIsDark ? "#FCA5A5" : "#B91C1C", card, 4.5);

  const logoAccent =
    getContrastRatio("#22D3EE", primary) >= 3.0
      ? "#22D3EE"
      : getContrastRatio("#0E7490", primary) >= 3.0
      ? "#0E7490"
      : buttonText;

  return {
    baseAppearance,
    contrastWarning,
    cssVars: {
      "--bg-primary": bg,
      "--bg-secondary": secondarySurface,
      "--bg-card": card,
      "--bg-elevated": elevatedSurface,
      "--bg-inset": insetSurface,
      "--text-primary": effectiveCardText,
      "--text-on-bg": effectiveBgText,
      "--text-secondary": textSecondary,
      "--text-muted": textMuted,
      "--border-color": borderColor,
      "--border-strong": borderStrong,
      "--primary-color": primary,
      "--primary-hover": primaryHover,
      "--primary-text": primaryText,
      "--primary-soft": rgbaFromHex(primary, cardIsDark ? 0.2 : 0.11),
      "--primary-border": rgbaFromHex(primary, cardIsDark ? 0.45 : 0.28),
      "--button-text": buttonText,
      "--logo-accent": logoAccent,
      "--secondary-color": "#7C3AED",
      "--secondary-soft": cardIsDark ? "rgba(124, 58, 237, 0.2)" : "rgba(124, 58, 237, 0.1)",
      "--secondary-border": cardIsDark ? "rgba(124, 58, 237, 0.42)" : "rgba(124, 58, 237, 0.28)",
      "--secondary-text": secondaryPurpleText,
      "--secondary-btn-bg": secondaryBtnBg,
      "--secondary-btn-hover": secondaryBtnHover,
      "--secondary-btn-text": secondaryBtnText,
      "--nav-active-bg": secondaryBtnBg,
      "--nav-active-text": secondaryBtnText,
      "--nav-active-border": rgbaFromHex(primary, cardIsDark ? 0.45 : 0.28),
      "--accent-color": secondaryAccent,
      "--accent-soft": rgbaFromHex(secondaryAccent, cardIsDark ? 0.18 : 0.11),
      "--accent-border": rgbaFromHex(secondaryAccent, cardIsDark ? 0.42 : 0.3),
      "--accent-text": accentText,
      "--cyan-color": "#06B6D4",
      "--cyan-soft": cardIsDark ? "rgba(6, 182, 212, 0.16)" : "rgba(6, 182, 212, 0.1)",
      "--cyan-border": cardIsDark ? "rgba(6, 182, 212, 0.38)" : "rgba(6, 182, 212, 0.28)",
      "--cyan-text": cyanText,
      "--success-color": "#059669",
      "--success-btn-bg": "#047857",
      "--success-btn-text": "#FFFFFF",
      "--success-bg": cardIsDark ? "rgba(5, 150, 105, 0.16)" : "#ECFDF5",
      "--success-border": cardIsDark ? "rgba(16, 185, 129, 0.38)" : "#A7F3D0",
      "--success-text": successText,
      "--warning-color": "#D97706",
      "--warning-btn-bg": "#D97706",
      "--warning-btn-text": "#0F172A",
      "--warning-bg": cardIsDark ? "rgba(217, 119, 6, 0.16)" : "#FFFBEB",
      "--warning-border": cardIsDark ? "rgba(245, 158, 11, 0.38)" : "#FDE68A",
      "--warning-text": warningText,
      "--danger-color": "#DC2626",
      "--danger-btn-bg": "#DC2626",
      "--danger-btn-text": "#FFFFFF",
      "--danger-bg": cardIsDark ? "rgba(220, 38, 38, 0.16)" : "#FEF2F2",
      "--danger-border": cardIsDark ? "rgba(248, 113, 113, 0.38)" : "#FECACA",
      "--danger-text": dangerText,
      "--input-background": inputBg,
      "--input-text": inputText,
      "--input-placeholder": inputPlaceholder,
      "--input-border": borderStrong,
      "--shadow-card": cardIsDark
        ? "0 4px 16px -4px rgba(0, 0, 0, 0.45)"
        : "0 1px 3px 0 rgba(15, 23, 42, 0.06), 0 1px 2px -1px rgba(15, 23, 42, 0.04)",
      "--shadow-elevated": cardIsDark
        ? "0 10px 28px -6px rgba(0, 0, 0, 0.55)"
        : "0 8px 24px -6px rgba(15, 23, 42, 0.09)",
      "--shadow-modal": cardIsDark
        ? "0 24px 48px -12px rgba(0, 0, 0, 0.72)"
        : "0 24px 48px -12px rgba(15, 23, 42, 0.18)",
      "--backdrop-overlay": cardIsDark ? "rgba(2, 6, 23, 0.78)" : "rgba(15, 23, 42, 0.52)",
    },
  };
}
