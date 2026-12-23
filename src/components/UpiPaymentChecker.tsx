import React, { useState } from "react";
import { UpiCheckResult } from "../types";
import { useAuth } from "../context/AuthContext";
import {
  IndianRupee,
  Search,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Flag,
  PhoneCall,
  HelpCircle,
  Plus,
} from "lucide-react";

interface Props {
  onOpenRecoveryGuide?: (prefill?: { upiOrAccount?: string; claimedCompany?: string; amountPaid?: string }) => void;
  onOpenAuthModal?: () => void;
}

export const UpiPaymentChecker: React.FC<Props> = ({ onOpenRecoveryGuide, onOpenAuthModal }) => {
  const { user, getIdToken } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UpiCheckResult | null>(null);
  const [showReportForm, setShowReportForm] = useState(false);

  const [reportCompany, setReportCompany] = useState("");
  const [reportAmount, setReportAmount] = useState("");
  const [reportReason, setReportReason] = useState("Laptop deposit / Registration fee");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportMessage, setReportMessage] = useState<string | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);

  const runCheck = async (targetIdentifier?: string) => {
    const clean = (targetIdentifier ?? identifier).trim();
    if (!clean) return;
    if (targetIdentifier) setIdentifier(clean);

    setLoading(true);
    setResult(null);
    setReportMessage(null);
    setReportError(null);

    try {
      const [upiRes, entityRes] = await Promise.all([
        fetch("/api/verify/upi-check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier: clean }),
        }),
        fetch(`/api/entity/check?q=${encodeURIComponent(clean)}&type=UPI`),
      ]);
      const data = await upiRes.json();
      const ent = await entityRes.json().catch(() => null);
      if (data.success && data.result) {
        const mergedCount = Math.max(data.result.reportCount || 0, ent?.reportCount || 0);
        setResult({
          ...data.result,
          reportCount: mergedCount,
          riskLevel:
            mergedCount > 0 && data.result.riskLevel === "UNVERIFIED"
              ? "BLACKLISTED_SCAM"
              : data.result.riskLevel,
          verdictTitle:
            mergedCount > 0 && data.result.riskLevel === "UNVERIFIED"
              ? `BLACKLISTED SCAM HANDLE (${mergedCount} Reports)`
              : data.result.verdictTitle,
        });
      }
    } catch (err) {
      console.error("UPI check error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runCheck();
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = (result?.identifier || identifier).trim();
    if (!target || !reportCompany.trim()) return;

    setReportError(null);
    if (!user) {
      if (onOpenAuthModal) onOpenAuthModal();
      setReportError("Please sign in to submit a rate-limited fraud report to Firestore.");
      return;
    }

    setReportSubmitting(true);
    try {
      const token = await getIdToken();
      const res = await fetch("/api/report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          claimedCompany: reportCompany.trim(),
          channel: "WhatsApp",
          scamType: reportReason.trim() || "UPI Advance Fee Fraud",
          riskScore: 92,
          description: `UPI payment fee request (${reportAmount.trim() || "Registration deposit"}) for ${reportCompany.trim()}.`,
          upiId: target,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const updatedCount = data.entityUpdates?.[0]?.reportCount || 1;
        setReportMessage(`Logged ${target} to Firestore Threat Entities (${updatedCount} aggregate report(s)).`);
        setShowReportForm(false);
        runCheck(target);
      } else {
        setReportError(data.error || "Could not log fraud report.");
      }
    } catch (err) {
      console.error("Failed to report UPI handle:", err);
      setReportError("Network error while logging fraud report.");
    } finally {
      setReportSubmitting(false);
    }
  };

  const sampleHandles = [
    { label: "tcs.recruit@okaxis", tag: "Reported Scam" },
    { label: "pay.amazon.vip@ybl", tag: "Task Fraud" },
    { label: "indigo.gatepass@icici", tag: "Gate Pass" },
    { label: "309188240019", tag: "Mule Bank A/C" },
    { label: "ravi.k@oksbi", tag: "Personal VPA" },
  ];

  const getVisuals = (level: UpiCheckResult["riskLevel"]) => {
    switch (level) {
      case "BLACKLISTED_SCAM":
        return {
          cardClass: "js-alert-danger",
          badgeClass: "js-badge-danger",
          icon: <ShieldAlert className="w-5 h-5 js-text-danger shrink-0" />,
        };
      case "SUSPICIOUS_PERSONAL_HANDLE":
        return {
          cardClass: "js-alert-warning",
          badgeClass: "js-badge-warning",
          icon: <AlertTriangle className="w-5 h-5 js-text-warning shrink-0" />,
        };
      case "OFFICIAL_VERIFIED_MERCHANT":
        return {
          cardClass: "js-alert-success",
          badgeClass: "js-badge-success",
          icon: <CheckCircle2 className="w-5 h-5 js-text-success shrink-0" />,
        };
      default:
        return {
          cardClass: "js-surface-inset",
          badgeClass: "js-badge-neutral",
          icon: <HelpCircle className="w-5 h-5 js-text-warning shrink-0" />,
        };
    }
  };

  return (
    <section
      id="upi-payment-checker-card"
      className="js-card rounded-2xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold js-text-primary flex items-center gap-2">
            <IndianRupee className="w-5 h-5 js-text-danger shrink-0" />
            <span>UPI &amp; Payment ID Fraud Check</span>
          </h2>
          <p className="text-xs js-text-muted mt-0.5">
            Job scams almost always end in a payment request. Check any UPI ID, mobile VPA, or bank account number before paying.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowReportForm((v) => !v)}
          className="px-3 py-1.5 rounded-lg js-btn-neutral text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <Flag className="w-3.5 h-3.5 js-text-danger" />
          <span>Report Fraudulent UPI / Bank A/C</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch gap-2">
        <div className="relative flex-1">
          <IndianRupee className="w-4 h-4 js-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="upi-check-input"
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Enter UPI ID (e.g. tcs.recruit@okaxis), phone VPA, or bank account number"
            className="w-full pl-10 pr-4 py-3 js-input rounded-xl text-sm font-mono"
          />
        </div>

        <button
          id="upi-check-submit-btn"
          type="submit"
          disabled={loading || !identifier.trim()}
          className="px-5 py-3 js-btn-primary text-sm font-semibold rounded-xl flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Checking Ledger...</span>
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              <span>Verify Payment ID</span>
            </>
          )}
        </button>
      </form>

      {/* Quick Test Chips */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="js-text-muted">Test known scam handles:</span>
        {sampleHandles.map((sample) => (
          <button
            key={sample.label}
            type="button"
            onClick={() => runCheck(sample.label)}
            className="px-2.5 py-1 rounded-lg js-btn-neutral font-mono text-[11px] flex items-center gap-1.5"
          >
            <span>{sample.label}</span>
            <span className="js-text-muted font-sans">({sample.tag})</span>
          </button>
        ))}
      </div>

      {reportMessage && (
        <div className="p-3 rounded-xl js-alert-success text-xs js-text-success flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{reportMessage}</span>
        </div>
      )}

      {reportError && (
        <div className="p-3 rounded-xl js-alert-danger text-xs js-text-danger flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{reportError}</span>
        </div>
      )}

      {/* Optional Inline Report Fraudulent UPI Form */}
      {showReportForm && (
        <form
          onSubmit={handleReportSubmit}
          className="p-4 rounded-xl js-surface-inset space-y-3"
        >
          <div className="text-xs font-bold js-text-primary flex items-center gap-1.5">
            <Plus className="w-4 h-4 js-text-danger" />
            <span>Log Scammer UPI ID or Bank Account to Community Blacklist</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="UPI ID / Bank A/C *"
              className="px-3 py-2 rounded-lg js-input text-xs font-mono"
            />
            <input
              type="text"
              required
              value={reportCompany}
              onChange={(e) => setReportCompany(e.target.value)}
              placeholder="Claimed Company (e.g. TCS) *"
              className="px-3 py-2 rounded-lg js-input text-xs"
            />
            <input
              type="text"
              value={reportAmount}
              onChange={(e) => setReportAmount(e.target.value)}
              placeholder="Amount Demanded (e.g. ₹2,500)"
              className="px-3 py-2 rounded-lg js-input text-xs"
            />
            <input
              type="text"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Stated Reason"
              className="px-3 py-2 rounded-lg js-input text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowReportForm(false)}
              className="px-3 py-1.5 rounded-lg js-btn-ghost text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={reportSubmitting}
              className="px-4 py-1.5 rounded-lg js-btn-danger text-xs font-bold"
            >
              {reportSubmitting ? "Submitting..." : "Submit to Blacklist"}
            </button>
          </div>
        </form>
      )}

      {/* Result Card */}
      {result && (() => {
        const vis = getVisuals(result.riskLevel);
        return (
          <div id="upi-check-result-card" className={`p-4 sm:p-5 rounded-xl space-y-4 ${vis.cardClass}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {vis.icon}
                <div>
                  <div className="text-sm sm:text-base font-bold js-text-primary">{result.verdictTitle}</div>
                  <div className="text-xs js-text-muted font-mono">
                    Identifier: <span className="js-text-primary">{result.identifier}</span>
                    {result.pspProvider && ` • PSP: ${result.pspProvider}`}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums ${vis.badgeClass}`}>
                  {result.reportCount > 0 ? `${result.reportCount} Scam Reports` : "Personal / Unverified Handle"}
                </span>
              </div>
            </div>

            <p className="text-xs sm:text-sm js-text-secondary leading-relaxed">{result.explanation}</p>

            {result.claimedBrands.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="js-text-muted">Impersonated Brands:</span>
                {result.claimedBrands.map((brand) => (
                  <span
                    key={brand}
                    className="px-2 py-0.5 rounded js-badge-danger font-semibold"
                  >
                    {brand}
                  </span>
                ))}
                {result.totalAmountExtorted && (
                  <span className="px-2 py-0.5 rounded js-badge-warning font-mono tabular-nums">
                    Reported Loss: {result.totalAmountExtorted}
                  </span>
                )}
              </div>
            )}

            {result.matchingIncidents.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold js-text-danger">Reported Fraud Incidents Tied to This Payment ID</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {result.matchingIncidents.map((inc) => (
                    <div key={inc.id} className="p-3 rounded-lg js-card text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold js-text-primary">{inc.claimedCompany}</span>
                        <span className="font-mono js-text-danger font-bold tabular-nums">{inc.amountDemanded}</span>
                      </div>
                      <div className="js-text-secondary">{inc.reason}</div>
                      <div className="text-[11px] js-text-muted font-mono">
                        {inc.date} • {inc.channel}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-3 border-t js-divider flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs js-text-secondary font-medium">
                <span className="js-text-success font-bold">Guidance: </span>
                {result.recommendedAction}
              </div>

              {onOpenRecoveryGuide && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenRecoveryGuide({
                      upiOrAccount: result.identifier,
                      claimedCompany: result.claimedBrands[0] || "",
                      amountPaid: result.matchingIncidents[0]?.amountDemanded || "",
                    })
                  }
                  className="px-3.5 py-2 rounded-lg js-btn-danger text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Already Paid? Open 1930 Recovery Guide</span>
                </button>
              )}
            </div>
          </div>
        );
      })()}
    </section>
  );
};
