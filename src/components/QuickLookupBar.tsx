import React, { useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { Search, ShieldAlert, CheckCircle2, AlertTriangle, HelpCircle, ArrowRight, Loader2 } from "lucide-react";

interface Props {
  onSelectQueryForFullScan?: (query: string) => void;
}

export const QuickLookupBar: React.FC<Props> = ({ onSelectQueryForFullScan }) => {
  const { renderText } = useLanguage();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleQuickLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResult(null);
    try {
      const cleanQ = query.trim();
      const [legacyRes, entityRes] = await Promise.all([
        fetch("/api/verify/quick-lookup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: cleanQ }),
        }),
        fetch(`/api/entity/check?q=${encodeURIComponent(cleanQ)}`),
      ]);
      const data = await legacyRes.json();
      const entityData = await entityRes.json().catch(() => null);
      setResult({
        ...data,
        entityCheck: entityData?.success ? entityData : null,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getBadgeVisuals = (level: string) => {
    switch (level) {
      case "HIGH_RISK_THREAT":
        return {
          badgeClass: "js-badge-danger",
          icon: <ShieldAlert className="w-4 h-4 js-text-danger" />,
          label: "Known Blacklist / Threat Hit",
        };
      case "UNAUTHORIZED_IMPERSONATION":
        return {
          badgeClass: "js-badge-danger",
          icon: <ShieldAlert className="w-4 h-4 js-text-danger" />,
          label: "Unauthorized Recruiter Impersonation",
        };
      case "VERIFIED_ENTERPRISE":
        return {
          badgeClass: "js-badge-success",
          icon: <CheckCircle2 className="w-4 h-4 js-text-success" />,
          label: "Verified Official Registry",
        };
      case "UNVERIFIED_WEBMAIL":
      case "SUSPICIOUS_DOMAIN":
        return {
          badgeClass: "js-badge-warning",
          icon: <AlertTriangle className="w-4 h-4 js-text-warning" />,
          label: "Suspicious Format",
        };
      default:
        return {
          badgeClass: "js-badge-neutral",
          icon: <HelpCircle className="w-4 h-4 js-text-muted" />,
          label: "General Advisory",
        };
    }
  };

  return (
    <div id="quick-lookup-card" className="js-card rounded-2xl p-5 sm:p-6 relative overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold js-text-primary flex items-center gap-2">
            <Search className="w-5 h-5 js-text-brand" />
            <span>{renderText("quickLookupTitle", "Quick Identifier Threat Lookup")}</span>
          </h2>
          <p className="text-xs js-text-muted">
            {renderText("quickLookupDesc", "Check any recruiter phone number, email domain, UPI handle, or company against the JobShield Threat Blacklist")}
          </p>
        </div>
        <span className="text-[11px] font-mono js-badge-success px-2.5 py-0.5 rounded self-start sm:self-auto">
          2.4k+ Verified Threats Monitored
        </span>
      </div>

      <form onSubmit={handleQuickLookup} className="relative">
        <div className="flex flex-col sm:flex-row items-stretch gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 js-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              id="quick-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. +91 98450 12891, tcs.careers.desk@gmail.com, tcs.com, recruiter@infosys-hr-online.com"
              className="w-full pl-10 pr-4 py-3 js-input rounded-xl text-sm"
            />
          </div>

          <button
            type="submit"
            id="quick-search-submit-btn"
            disabled={loading || !query.trim()}
            className="px-6 py-3 js-btn-primary text-sm font-semibold rounded-xl shadow-sm flex items-center justify-center space-x-2 shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Checking...</span>
              </>
            ) : (
              <>
                <span>Quick Scan</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Suggested Quick Prompts */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs js-text-muted">
        <span>Try testing:</span>
        <button
          type="button"
          onClick={() => setQuery("+91 98450 12891")}
          className="px-2 py-0.5 js-btn-neutral rounded text-xs"
        >
          +91 98450 12891 (TCS Impersonator)
        </button>
        <button
          type="button"
          onClick={() => setQuery("careers@infosys-hr-online.com")}
          className="px-2 py-0.5 js-btn-neutral rounded text-xs"
        >
          infosys-hr-online.com (Spoofed Domain)
        </button>
        <button
          type="button"
          onClick={() => setQuery("tcs.com")}
          className="px-2 py-0.5 js-btn-neutral rounded text-xs"
        >
          tcs.com (Official Domain)
        </button>
        <button
          type="button"
          onClick={() => setQuery("tcs.recruit@okaxis")}
          className="px-2 py-0.5 js-badge-danger rounded font-mono text-xs hover:opacity-90 transition-opacity"
        >
          tcs.recruit@okaxis (Reported UPI ID)
        </button>
      </div>

      {/* Lookup Result Card */}
      {result && (
        <div className="mt-4 p-4 rounded-xl js-surface-inset space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs js-text-muted font-mono">Scanned: {result.query}</span>
            {(() => {
              const b = getBadgeVisuals(result.riskLevel);
              return (
                <span className={`inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-md ${b.badgeClass}`}>
                  {b.icon}
                  <span className="ml-1.5">{b.label}</span>
                </span>
              );
            })()}
          </div>

          <p className="text-xs sm:text-sm js-text-primary leading-relaxed font-medium">
            {result.guidance}
          </p>

          {result.entityCheck && (
            <div className="p-3 rounded-lg js-card flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="js-text-secondary">
                <span className="font-semibold js-text-primary">Hashed Entity Lookup:</span>{" "}
                <span className="font-mono js-text-cyan">{result.entityCheck.maskedPreview}</span>{" "}
                ({result.entityCheck.type})
              </div>
              <span
                className={`px-2.5 py-0.5 rounded font-mono font-bold tabular-nums ${
                  result.entityCheck.reportCount > 0 ? "js-badge-danger" : "js-badge-neutral"
                }`}
              >
                {result.entityCheck.reportCount > 0
                  ? `Reported ${result.entityCheck.reportCount} time${result.entityCheck.reportCount === 1 ? "" : "s"}`
                  : "0 prior reports"}
              </span>
            </div>
          )}

          {result.matchingReports?.length > 0 && (
            <div className="mt-2 p-3 js-alert-danger rounded-lg text-xs">
              <div className="font-bold js-text-danger">
                Collective Threat Match ({result.blacklistHits || result.matchingReports.length} aggregate report(s))
              </div>
              <div className="js-text-secondary mt-1">
                Pattern flagged for: {result.matchingReports[0].fraudType} — {result.matchingReports[0].claimedCompany}. Individual reporter identities and full narratives remain private.
              </div>
            </div>
          )}

          {result.matchingCompany && (
            <div className="p-3 js-alert-success rounded-lg text-xs">
              <div className="font-bold js-text-success">Verified Corporate Profile: {result.matchingCompany.name}</div>
              <div className="mt-1 js-text-secondary">
                Official domain: <span className="font-mono js-text-success font-semibold">{result.matchingCompany.officialDomain}</span>
              </div>
              <div className="js-text-muted mt-0.5">{result.matchingCompany.officialAntiFraudStatement}</div>
            </div>
          )}

          {result.upiResult && (
            <div className="p-3 js-alert-danger rounded-lg text-xs space-y-1">
              <div className="font-bold js-text-danger flex items-center justify-between gap-2">
                <span>{result.upiResult.verdictTitle}</span>
                <span className="font-mono text-[11px] tabular-nums">
                  {result.upiResult.reportCount} report(s)
                </span>
              </div>
              <div className="js-text-secondary">{result.upiResult.explanation}</div>
              <div className="js-text-success font-medium">{result.upiResult.recommendedAction}</div>
            </div>
          )}

          {onSelectQueryForFullScan && (
            <div className="pt-2 border-t js-divider flex justify-end">
              <button
                type="button"
                onClick={() => onSelectQueryForFullScan(result.query)}
                className="text-xs font-semibold js-text-brand hover:underline flex items-center space-x-1"
              >
                <span>Run Full AI Recruitment Trust Report on this Case</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
