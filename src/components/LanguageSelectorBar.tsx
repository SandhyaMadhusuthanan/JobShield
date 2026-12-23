import React, { useState } from "react";
import { useLanguage, LanguageCode } from "../context/LanguageContext";
import { WorldLanguage } from "../data/worldLanguages";
import {
  MapPin,
  Globe,
  Compass,
  Check,
  ChevronDown,
  Sparkles,
  Search,
  X,
  Languages,
  PlusCircle,
  ShieldCheck,
} from "lucide-react";

type CategoryFilter =
  | "all"
  | "indian"
  | "asia"
  | "europe"
  | "mideast"
  | "africa"
  | "americas"
  | "oceania"
  | "custom";

export const LanguageSelectorBar: React.FC = () => {
  const {
    currentLanguage,
    detectedLocation,
    isDetectingLocation,
    availableLanguages,
    setLanguage,
    detectUserLocation,
    addCustomLanguage,
  } = useLanguage();

  const [isOpenModal, setIsOpenModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<CategoryFilter>("all");

  const [customLangName, setCustomLangName] = useState("");
  const [customNativeName, setCustomNativeName] = useState("");
  const [customRegion, setCustomRegion] = useState("");
  const [customFlag, setCustomFlag] = useState("🌐");
  const [customSuccessMessage, setCustomSuccessMessage] = useState("");

  const activeLang =
    availableLanguages.find((l) => l.code === currentLanguage) ||
    availableLanguages[0] || {
      code: "en",
      name: "English",
      nativeName: "English",
      region: "Global",
      flag: "🌐",
      category: "international",
    };

  const filteredLanguages = availableLanguages.filter((lang) => {
    const matchesSearch =
      lang.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lang.nativeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lang.region.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lang.code.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      activeCategoryFilter === "all" ||
      (activeCategoryFilter === "custom" ? false : lang.category === activeCategoryFilter);

    return matchesSearch && matchesCategory;
  });

  const quickLanguages: LanguageCode[] = [
    "en",
    "hi",
    "kn",
    "ta",
    "te",
    "mr",
    "bn",
    "ml",
    "gu",
    "pa",
    "es",
    "fr",
    "zh-CN",
    "ar",
    "ja",
    "pt",
    "ru",
  ];

  const handleCreateCustomLanguage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customLangName.trim()) return;

    const code =
      "custom-" +
      customLangName.toLowerCase().replace(/[^a-z0-9]/g, "-").slice(0, 12) +
      "-" +
      Date.now().toString().slice(-4);

    const newLang: WorldLanguage = {
      code,
      name: customLangName.trim(),
      nativeName: customNativeName.trim() || customLangName.trim(),
      region: customRegion.trim() || "Custom World Dialect",
      flag: customFlag.trim() || "🌐",
      category: "international",
      popular: true,
    };

    addCustomLanguage(newLang);
    setCustomSuccessMessage(`Added & selected ${newLang.name} (+ English)`);
    setCustomLangName("");
    setCustomNativeName("");
    setCustomRegion("");

    setTimeout(() => {
      setCustomSuccessMessage("");
      setIsOpenModal(false);
    }, 1200);
  };

  return (
    <>
      <div
        id="language-location-bar"
        className="w-full js-card-secondary border-x-0 border-t-0 border-b js-divider text-xs js-text-secondary py-2.5 px-4 sm:px-6 relative z-30"
      >
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-3">
          {/* Left: Mandatory English + Selected Language Indicator & Detected Region */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center space-x-1.5 js-surface-inset px-3 py-1 rounded-lg">
              <Languages className="w-4 h-4 js-text-success shrink-0" />
              <span className="js-text-success font-semibold">Dual-Display:</span>
              <span className="font-bold js-text-primary flex items-center gap-1.5">
                <span className="text-sm">{activeLang.flag}</span>
                <span>{activeLang.nativeName}</span>
                <span className="js-text-muted text-[11px]">({activeLang.name})</span>
                <span className="js-badge-primary font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded">
                  + English
                </span>
              </span>
            </div>

            <div className="flex items-center space-x-1.5 js-surface-inset px-2.5 py-1 rounded-lg">
              <MapPin className="w-3.5 h-3.5 js-text-cyan shrink-0" />
              <span className="js-text-muted">Region:</span>
              <span className="font-semibold js-text-primary">
                {detectedLocation?.city || detectedLocation?.regionName || "Bengaluru / Karnataka Hub"}
              </span>
            </div>

            <button
              id="detect-location-gps-btn"
              onClick={detectUserLocation}
              disabled={isDetectingLocation}
              title="Auto-detect location from GPS to map to your state/region language + English"
              className="px-2.5 py-1 js-btn-neutral rounded-lg flex items-center space-x-1 text-[11px] font-medium"
            >
              <Compass className={`w-3 h-3 js-text-cyan ${isDetectingLocation ? "animate-spin" : ""}`} />
              <span>{isDetectingLocation ? "Detecting GPS..." : "Auto-Detect Region"}</span>
            </button>
          </div>

          {/* Center & Right: Quick Language Bar + Choose Any Language Button */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden xl:flex items-center space-x-1 js-surface-inset p-1 rounded-xl">
              {quickLanguages.slice(0, 10).map((code) => {
                const lang = availableLanguages.find((l) => l.code === code);
                if (!lang) return null;
                const isSelected = lang.code === currentLanguage;
                return (
                  <button
                    key={lang.code}
                    onClick={() => setLanguage(lang.code)}
                    className={`px-2 py-0.5 rounded-lg text-[11px] transition-all flex items-center space-x-1 ${
                      isSelected ? "js-nav-item-active shadow-2xs" : "js-nav-item"
                    }`}
                    title={`Switch to ${lang.name} + English`}
                  >
                    <span>{lang.flag}</span>
                    <span>{lang.nativeName}</span>
                  </button>
                );
              })}
            </div>

            <button
              id="choose-language-modal-trigger"
              onClick={() => setIsOpenModal(true)}
              className="px-3.5 py-1.5 js-btn-primary rounded-lg font-semibold flex items-center space-x-2 text-xs shadow-sm"
            >
              <Globe className="w-4 h-4" />
              <span>All World Languages ({availableLanguages.length}+)</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-85" />
            </button>
          </div>
        </div>
      </div>

      {/* Comprehensive World Language Hub Modal */}
      {isOpenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 js-modal-backdrop animate-fadeIn">
          <div className="relative w-full max-w-4xl js-modal-panel rounded-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 js-modal-header flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl js-badge-primary">
                  <Globe className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold js-text-primary flex flex-wrap items-center gap-2">
                    <span>Global Language Selector</span>
                    <span className="px-2.5 py-0.5 rounded-full js-badge-success text-[11px] font-mono font-semibold">
                      {availableLanguages.length}+ World Languages
                    </span>
                    <span className="px-2 py-0.5 rounded-full js-badge-cyan text-[10px] uppercase font-mono">
                      + English Dual-Display
                    </span>
                  </h3>
                  <p className="text-xs js-text-muted mt-0.5">
                    Choose any language in the world or add your local dialect. JobShield pairs your chosen language alongside English across all scam detection reports.
                  </p>
                </div>
              </div>

              <button
                id="close-language-modal-btn"
                onClick={() => setIsOpenModal(false)}
                className="p-2 js-btn-ghost rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search & Category Filter */}
            <div className="p-4 border-b js-divider space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 js-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="world-language-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search any world language by name, native script, country or ISO code (e.g. Kannada, Hindi, Spanish, Arabic)..."
                  className="w-full js-input rounded-xl pl-9 pr-9 py-2.5 text-sm"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 js-text-muted hover:js-text-primary"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Geographic Continent & Category Filter Tabs */}
              <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs">
                {[
                  { id: "all", label: `🌍 All World Languages (${availableLanguages.length})` },
                  { id: "indian", label: "🇮🇳 South Asia / Indian (27+)" },
                  { id: "asia", label: "🌏 East & SE Asia (19+)" },
                  { id: "europe", label: "🌍 Europe (38+)" },
                  { id: "mideast", label: "🕌 Middle East & Central Asia (16+)" },
                  { id: "africa", label: "🐘 Africa (21+)" },
                  { id: "americas", label: "🌎 Americas (11+)" },
                  { id: "oceania", label: "🏝️ Oceania & Pacific (8)" },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategoryFilter(cat.id as CategoryFilter)}
                    className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all ${
                      activeCategoryFilter === cat.id ? "js-nav-item-active" : "js-nav-item"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
                <button
                  onClick={() => setActiveCategoryFilter("custom")}
                  className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all flex items-center space-x-1 ${
                    activeCategoryFilter === "custom" ? "js-btn-primary" : "js-badge-purple"
                  }`}
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Add Custom Language</span>
                </button>
              </div>
            </div>

            {/* Custom Language Creator View */}
            {activeCategoryFilter === "custom" ? (
              <div className="p-6 overflow-y-auto flex-1 max-h-[55vh] space-y-4">
                <div className="js-alert-purple rounded-xl p-4">
                  <div className="flex items-center space-x-2 js-text-purple font-bold text-sm">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>Add Any World Language or Regional Dialect</span>
                  </div>
                  <p className="text-xs js-text-secondary mt-1">
                    Need a regional dialect, indigenous language, or custom world tongue? Register it below and JobShield will activate it paired with English.
                  </p>
                </div>

                {customSuccessMessage && (
                  <div className="p-3 js-alert-success rounded-xl js-text-success text-xs font-semibold flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4" />
                    <span>{customSuccessMessage}</span>
                  </div>
                )}

                <form onSubmit={handleCreateCustomLanguage} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold js-text-secondary mb-1">
                        Language Name (in English) *
                      </label>
                      <input
                        type="text"
                        required
                        value={customLangName}
                        onChange={(e) => setCustomLangName(e.target.value)}
                        placeholder="e.g. Bhojpuri, Marwari, Tulu, Hawaiian"
                        className="w-full js-input rounded-xl px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold js-text-secondary mb-1">
                        Native Script / Display Name
                      </label>
                      <input
                        type="text"
                        value={customNativeName}
                        onChange={(e) => setCustomNativeName(e.target.value)}
                        placeholder="e.g. भोजपुरी, मारवाड़ी, ತುಳು"
                        className="w-full js-input rounded-xl px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold js-text-secondary mb-1">
                        Region / State / Country
                      </label>
                      <input
                        type="text"
                        value={customRegion}
                        onChange={(e) => setCustomRegion(e.target.value)}
                        placeholder="e.g. Bihar & UP, Rajasthan, Coastal Karnataka"
                        className="w-full js-input rounded-xl px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold js-text-secondary mb-1">
                        Flag / Emblem Emoji
                      </label>
                      <input
                        type="text"
                        value={customFlag}
                        onChange={(e) => setCustomFlag(e.target.value)}
                        placeholder="e.g. 🇮🇳, 🌐, 🚩"
                        className="w-full js-input rounded-xl px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      className="px-5 py-2.5 js-btn-primary font-bold rounded-xl text-xs flex items-center space-x-2"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Save &amp; Activate Language</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              /* Language Grid */
              <div className="p-4 overflow-y-auto flex-1 max-h-[55vh] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {filteredLanguages.map((lang) => {
                  const isSelected = lang.code === currentLanguage;
                  return (
                    <button
                      key={lang.code}
                      onClick={() => {
                        setLanguage(lang.code);
                        setIsOpenModal(false);
                      }}
                      className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all group ${
                        isSelected
                          ? "js-alert-primary ring-1 ring-[var(--primary-color)]"
                          : "js-surface-inset hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <div className="flex items-start space-x-2.5 min-w-0">
                        <span className="text-xl shrink-0 mt-0.5">{lang.flag}</span>
                        <div className="min-w-0">
                          <div className="flex items-baseline space-x-1 truncate">
                            <span className="font-bold js-text-primary text-sm truncate">{lang.nativeName}</span>
                            <span className="text-[11px] js-text-muted font-medium truncate">({lang.name})</span>
                          </div>
                          <div className="text-[11px] js-text-secondary line-clamp-1">
                            {lang.region}
                          </div>
                          <div className="text-[10px] js-text-success font-mono mt-0.5">
                            + English Dual-Display
                          </div>
                        </div>
                      </div>

                      {isSelected ? (
                        <div className="p-1 rounded-full js-btn-primary shrink-0 ml-2">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="w-4 h-4 rounded-full border js-border shrink-0 ml-2" />
                      )}
                    </button>
                  );
                })}

                {filteredLanguages.length === 0 && (
                  <div className="col-span-full py-12 text-center js-text-muted text-sm space-y-3">
                    <p>No world language found matching &ldquo;{searchQuery}&rdquo;.</p>
                    <button
                      onClick={() => {
                        setCustomLangName(searchQuery);
                        setActiveCategoryFilter("custom");
                      }}
                      className="px-4 py-2 js-btn-primary font-semibold rounded-xl text-xs inline-flex items-center space-x-1.5"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Add &ldquo;{searchQuery}&rdquo; as a Custom Language</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Modal Footer */}
            <div className="p-4 js-modal-footer flex flex-col sm:flex-row items-center justify-between gap-2">
              <div className="text-xs js-text-secondary">
                Active Selection:{" "}
                <span className="font-bold js-text-primary">
                  {activeLang.flag} {activeLang.nativeName} ({activeLang.name})
                </span>{" "}
                + <span className="js-text-success font-semibold">English (Mandatory)</span>
              </div>
              <button
                id="apply-language-btn"
                onClick={() => setIsOpenModal(false)}
                className="w-full sm:w-auto px-5 py-2 js-btn-primary font-bold rounded-xl text-xs"
              >
                Apply Language Selection
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
