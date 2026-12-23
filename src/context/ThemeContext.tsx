import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  ThemeMode,
  CustomThemeConfig,
  CUSTOM_THEME_PRESETS,
  DEFAULT_CUSTOM_THEME,
  THEME_MODE_KEY,
  CUSTOM_CONFIG_KEY,
  migrateCustomConfig,
  computeCustomThemeTokens,
} from "../utils/themeEngine";

export type { ThemeMode, CustomThemeConfig };
export { CUSTOM_THEME_PRESETS, DEFAULT_CUSTOM_THEME };

interface ThemeContextValue {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  customConfig: CustomThemeConfig;
  setCustomConfig: (config: CustomThemeConfig) => void;
  applyPreset: (preset: CustomThemeConfig) => void;
  resetCustomTheme: () => void;
  effectiveBaseAppearance: "dark" | "light";
  contrastWarning: string | null;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const ALL_CUSTOM_VAR_KEYS = Object.keys(
  computeCustomThemeTokens(DEFAULT_CUSTOM_THEME).cssVars
);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_MODE_KEY);
      if (saved === "dark" || saved === "light" || saved === "custom") return saved;
    } catch {}
    return "dark";
  });

  const [customConfig, setCustomConfigState] = useState<CustomThemeConfig>(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_CONFIG_KEY);
      if (saved) return migrateCustomConfig(JSON.parse(saved));
    } catch {}
    return DEFAULT_CUSTOM_THEME;
  });

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    try {
      localStorage.setItem(THEME_MODE_KEY, mode);
    } catch {}
  };

  const setCustomConfig = (config: CustomThemeConfig) => {
    const normalized = migrateCustomConfig(config);
    setCustomConfigState(normalized);
    try {
      localStorage.setItem(CUSTOM_CONFIG_KEY, JSON.stringify(normalized));
    } catch {}
  };

  const applyPreset = (preset: CustomThemeConfig) => {
    setCustomConfig(preset);
    setThemeMode("custom");
  };

  const resetCustomTheme = () => {
    setCustomConfig(DEFAULT_CUSTOM_THEME);
    setThemeMode("custom");
  };

  const computedCustom = useMemo(
    () => computeCustomThemeTokens(customConfig),
    [customConfig]
  );

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark", "light", "custom");
    root.removeAttribute("data-custom-base");

    ALL_CUSTOM_VAR_KEYS.forEach((key) => root.style.removeProperty(key));

    if (themeMode === "dark") {
      root.classList.add("dark");
      root.style.colorScheme = "dark";
    } else if (themeMode === "light") {
      root.classList.add("light");
      root.style.colorScheme = "light";
    } else {
      root.classList.add("custom");
      if (computedCustom.baseAppearance === "dark") {
        root.classList.add("dark");
      }
      root.setAttribute("data-custom-base", computedCustom.baseAppearance);
      root.style.colorScheme = computedCustom.baseAppearance;

      Object.keys(computedCustom.cssVars).forEach((key) => {
        root.style.setProperty(key, computedCustom.cssVars[key]);
      });
    }
  }, [themeMode, computedCustom]);

  const effectiveBaseAppearance: "dark" | "light" =
    themeMode === "dark"
      ? "dark"
      : themeMode === "light"
      ? "light"
      : computedCustom.baseAppearance;

  return (
    <ThemeContext.Provider
      value={{
        themeMode,
        setThemeMode,
        customConfig,
        setCustomConfig,
        applyPreset,
        resetCustomTheme,
        effectiveBaseAppearance,
        contrastWarning: themeMode === "custom" ? computedCustom.contrastWarning : null,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
};
