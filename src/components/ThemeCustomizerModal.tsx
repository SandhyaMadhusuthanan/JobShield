import React from "react";
import {
  useTheme,
  CUSTOM_THEME_PRESETS,
  DEFAULT_CUSTOM_THEME,
  ThemeMode,
} from "../context/ThemeContext";
import { computeCustomThemeTokens } from "../utils/themeEngine";
import {
  Moon,
  Sun,
  Palette,
  Check,
  X,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const ThemeCustomizerModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const {
    themeMode,
    setThemeMode,
    customConfig,
    setCustomConfig,
    applyPreset,
    resetCustomTheme,
    contrastWarning,
  } = useTheme();

  if (!isOpen) return null;

  const modes: Array<{
    id: ThemeMode;
    label: string;
    desc: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "light",
      label: "Light Theme",
      desc: "Clean daylight surfaces (#F8FAFC / #FFFFFF) with Deep Indigo brand accents",
      icon: <Sun className="w-4 h-4" />,
    },
    {
      id: "dark",
      label: "Dark Theme",
      desc: "Deep obsidian slate (#080F1E / #172033) with luminous Indigo & Teal",
      icon: <Moon className="w-4 h-4" />,
    },
    {
      id: "custom",
      label: "Custom Theme",
      desc: "Customize primary, accent, background, card, and text colors with live preview",
      icon: <Palette className="w-4 h-4" />,
    },
  ];

  const handleColorField = (
    field: "primaryColor" | "accentColor" | "bgColor" | "surfaceColor" | "textColor",
    value: string
  ) => {
    setThemeMode("custom");
    setCustomConfig({
      ...customConfig,
      name: "Custom Palette",
      [field]: value,
    });
  };

  const previewTokens = computeCustomThemeTokens(customConfig).cssVars;

  const colorPickers: Array<{
    key: "primaryColor" | "accentColor" | "bgColor" | "surfaceColor" | "textColor";
    label: string;
    hint: string;
  }> = [
    { key: "primaryColor", label: "Primary Color", hint: "Buttons, active nav & brand links" },
    { key: "accentColor", label: "Secondary / Accent", hint: "Verified badges & highlights" },
    { key: "bgColor", label: "Background", hint: "Main page canvas" },
    { key: "surfaceColor", label: "Card / Surface", hint: "Cards, modals & panels" },
    { key: "textColor", label: "Text Color", hint: "Headings & body copy" },
  ];

  return (
    <div
      id="theme-customizer-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 js-modal-backdrop"
      onClick={onClose}
    >
      <div
        id="theme-customizer-modal"
        className="w-full max-w-3xl rounded-2xl js-modal-panel overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 js-modal-header flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold js-text-primary flex items-center gap-2">
              <Palette className="w-5 h-5 js-text-brand" />
              <span>Theme &amp; Brand Appearance Studio</span>
            </h2>
            <p className="text-xs js-text-muted mt-0.5">
              Choose Light, Dark, or build a custom palette — changes apply globally and persist across sessions.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg js-btn-ghost"
            aria-label="Close theme customizer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Primary Mode Selector */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider js-text-muted">
              Theme Mode
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {modes.map((m) => {
                const active = themeMode === m.id;
                return (
                  <button
                    key={m.id}
                    id={`theme-mode-btn-${m.id}`}
                    type="button"
                    onClick={() => setThemeMode(m.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                      active ? "js-alert-primary ring-1 ring-[var(--primary-color)]" : "js-card hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 font-bold text-sm js-text-primary">
                        <span className={active ? "js-text-brand" : "js-text-secondary"}>{m.icon}</span>
                        {m.label}
                      </span>
                      {active && <Check className="w-4 h-4 js-text-brand" />}
                    </div>
                    <span className="text-xs js-text-muted leading-snug">{m.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Curated Custom Color Palettes */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-wider js-text-muted">
                Curated Brand Presets
              </div>
              <button
                id="reset-custom-theme-btn"
                type="button"
                onClick={resetCustomTheme}
                className="px-2.5 py-1 rounded-lg js-btn-secondary text-xs font-semibold flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Default</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {CUSTOM_THEME_PRESETS.map((preset) => {
                const isSelected = themeMode === "custom" && customConfig.name === preset.name;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`p-3 rounded-xl border text-left transition-all space-y-2 ${
                      isSelected ? "ring-2 ring-[var(--primary-color)]" : "hover:opacity-95"
                    }`}
                    style={{
                      backgroundColor: preset.surfaceColor,
                      color: preset.textColor,
                      borderColor: isSelected ? preset.primaryColor : "rgba(148,163,184,0.3)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate">{preset.name}</span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 shrink-0" style={{ color: preset.primaryColor }} />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-4 h-4 rounded border js-border"
                        style={{ backgroundColor: preset.primaryColor }}
                        title="Primary"
                      />
                      <span
                        className="w-4 h-4 rounded border js-border"
                        style={{ backgroundColor: preset.accentColor }}
                        title="Secondary/Accent"
                      />
                      <span
                        className="w-4 h-4 rounded border js-border"
                        style={{ backgroundColor: preset.bgColor }}
                        title="Background"
                      />
                      <span
                        className="w-4 h-4 rounded border js-border"
                        style={{ backgroundColor: preset.surfaceColor }}
                        title="Card"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5-Color Custom Builder + Live Preview */}
          <div className="p-4 rounded-xl js-surface-inset space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold js-text-primary">
                  Custom Color Controls
                </div>
                <div className="text-xs js-text-muted">
                  Customize Primary, Secondary/Accent, Background, Card Surface, and Text colors
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    applyPreset({
                      ...DEFAULT_CUSTOM_THEME,
                      name: "Light Base Custom",
                      primaryColor: customConfig.primaryColor,
                      accentColor: customConfig.accentColor,
                      bgColor: "#F8FAFC",
                      surfaceColor: "#FFFFFF",
                      textColor: "#0F172A",
                    })
                  }
                  className="px-2.5 py-1 rounded-lg js-btn-neutral text-xs font-semibold"
                >
                  Light Base
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyPreset({
                      ...DEFAULT_CUSTOM_THEME,
                      name: "Dark Base Custom",
                      primaryColor: customConfig.primaryColor === "#4338CA" ? "#6366F1" : customConfig.primaryColor,
                      accentColor: customConfig.accentColor,
                      bgColor: "#080F1E",
                      surfaceColor: "#172033",
                      textColor: "#F8FAFC",
                    })
                  }
                  className="px-2.5 py-1 rounded-lg js-btn-neutral text-xs font-semibold"
                >
                  Dark Base
                </button>
              </div>
            </div>

            {contrastWarning && (
              <div className="p-2.5 rounded-lg js-alert-warning text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 js-text-warning shrink-0" />
                <span className="js-text-warning font-medium">{contrastWarning}</span>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
              {colorPickers.map((item) => (
                <label key={item.key} className="space-y-1 block">
                  <span className="font-semibold js-text-primary block">{item.label}</span>
                  <div className="flex items-center gap-2 p-1.5 rounded-lg js-card">
                    <input
                      type="color"
                      aria-label={item.label}
                      value={customConfig[item.key]}
                      onChange={(e) => handleColorField(item.key, e.target.value)}
                      className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent shrink-0"
                    />
                    <span className="font-mono text-[10px] js-text-secondary uppercase truncate">
                      {customConfig[item.key]}
                    </span>
                  </div>
                  <span className="text-[10px] js-text-muted block leading-tight">{item.hint}</span>
                </label>
              ))}
            </div>

            {/* Live Custom Theme Preview */}
            <div className="space-y-2 pt-2 border-t js-divider">
              <div className="text-xs font-semibold uppercase tracking-wider js-text-muted">
                Live Preview
              </div>
              <div
                id="theme-live-preview"
                className="p-4 rounded-xl border space-y-3"
                style={{
                  backgroundColor: previewTokens["--bg-primary"],
                  borderColor: previewTokens["--border-color"],
                  color: previewTokens["--text-on-bg"],
                }}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span style={{ color: previewTokens["--text-on-bg"] }}>Canvas Background Preview</span>
                  <span style={{ color: previewTokens["--primary-text"] }}>Brand Link Preview</span>
                </div>
                <div
                  className="p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{
                    backgroundColor: previewTokens["--bg-card"],
                    borderColor: previewTokens["--border-color"],
                  }}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold" style={{ color: previewTokens["--text-primary"] }}>
                        Sample Recruitment Card
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1"
                        style={{
                          backgroundColor: previewTokens["--accent-soft"],
                          color: previewTokens["--accent-text"],
                          border: `1px solid ${previewTokens["--accent-border"]}`,
                        }}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        Verified
                      </span>
                    </div>
                    <p className="text-xs" style={{ color: previewTokens["--text-secondary"] }}>
                      Primary text, secondary copy, inputs, and buttons maintain legible contrast.
                    </p>
                    <div
                      className="px-2.5 py-1 rounded-lg border text-[11px] font-mono inline-block"
                      style={{
                        backgroundColor: previewTokens["--input-background"],
                        color: previewTokens["--input-text"],
                        borderColor: previewTokens["--input-border"],
                      }}
                    >
                      careers@verified-company.com
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                      style={{
                        backgroundColor: previewTokens["--secondary-btn-bg"],
                        color: previewTokens["--secondary-btn-text"],
                        borderColor: previewTokens["--nav-active-border"],
                      }}
                    >
                      Secondary
                    </span>
                    <span
                      className="px-3 py-1.5 rounded-lg text-xs font-bold"
                      style={{
                        backgroundColor: previewTokens["--primary-color"],
                        color: previewTokens["--button-text"],
                      }}
                    >
                      Primary Action
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 js-modal-footer flex items-center justify-between gap-3">
          <span className="text-xs js-text-muted">
            Active mode: <strong className="js-text-primary capitalize">{themeMode}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl js-btn-primary text-xs font-bold"
          >
            Done &amp; Apply
          </button>
        </div>
      </div>
    </div>
  );
};
