import React, { useState } from "react";
import { Flag, X, CheckCircle2, Loader2, ShieldAlert, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface DisputeAppealModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCompanyName?: string;
  defaultDomainOrEntity?: string;
  onRequireAuth?: () => void;
}

export const DisputeAppealModal: React.FC<DisputeAppealModalProps> = ({
  isOpen,
  onClose,
  defaultCompanyName = "",
  defaultDomainOrEntity = "",
  onRequireAuth,
}) => {
  const { user, getIdToken } = useAuth();
  const [companyName, setCompanyName] = useState(defaultCompanyName);
  const [domainOrEntity, setDomainOrEntity] = useState(defaultDomainOrEntity);
  const [contactEmail, setContactEmail] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [disputeId, setDisputeId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      if (onRequireAuth) onRequireAuth();
      setError("Please sign in to submit an official compliance dispute.");
      return;
    }

    setSubmitting(true);
    try {
      const token = await getIdToken();
      const res = await fetch("/api/disputes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          companyName: companyName.trim(),
          domainOrEntity: domainOrEntity.trim(),
          contactEmail: contactEmail.trim(),
          reason: reason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Could not submit dispute appeal.");
      } else {
        setDisputeId(data.disputeId);
      }
    } catch (err: any) {
      setError(err?.message || "Network error submitting dispute.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 js-modal-backdrop"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl js-modal-panel overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 js-modal-header flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl js-badge-warning shrink-0">
              <Flag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold js-text-primary">
                Flagged by Mistake? Submit Compliance Dispute
              </h3>
              <p className="text-xs js-text-muted">
                Formal appeal path for companies or domains misclassified in automated checks
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg js-btn-ghost shrink-0"
            aria-label="Close dispute modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {disputeId ? (
            <div className="p-5 rounded-xl js-alert-success text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 js-text-success mx-auto" />
              <div className="text-base font-bold js-text-primary">Dispute Logged for Review</div>
              <p className="text-xs js-text-secondary">
                Appeal reference <span className="font-mono font-bold js-text-success">{disputeId}</span> has been stored in Firestore. Compliance reviewers verify official DNS/MCA proof and respond via corporate email.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg js-btn-success text-xs font-bold"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {!user && (
                <div className="p-3 rounded-xl js-alert-warning text-xs flex items-center justify-between gap-2">
                  <span className="js-text-primary">
                    Sign in with your corporate or personal account to file a traceable appeal.
                  </span>
                  {onRequireAuth && (
                    <button
                      type="button"
                      onClick={onRequireAuth}
                      className="px-2.5 py-1 rounded-lg js-btn-warning font-semibold shrink-0"
                    >
                      Sign In
                    </button>
                  )}
                </div>
              )}

              {error && (
                <div className="p-3 rounded-xl js-alert-danger text-xs js-text-danger flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold js-text-secondary mb-1">
                  Registered Company Name *
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Acme Technologies Pvt Ltd"
                  className="w-full px-3 py-2 rounded-lg js-input text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold js-text-secondary mb-1">
                    Domain or Entity Flagged *
                  </label>
                  <input
                    type="text"
                    required
                    value={domainOrEntity}
                    onChange={(e) => setDomainOrEntity(e.target.value)}
                    placeholder="e.g. careers@acme.com"
                    className="w-full px-3 py-2 rounded-lg js-input text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold js-text-secondary mb-1">
                    Official Corporate Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="compliance@acme.com"
                    className="w-full px-3 py-2 rounded-lg js-input text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold js-text-secondary mb-1">
                  Evidence &amp; Reason for Reclassification *
                </label>
                <textarea
                  required
                  rows={3}
                  minLength={5}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Provide CIN/MCA registration ID, official careers URL, or DNS TXT proof explaining why this flag is a false positive..."
                  className="w-full px-3 py-2 rounded-lg js-textarea text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t js-divider">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs js-btn-neutral font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-xs font-bold js-btn-warning flex items-center gap-1.5"
                >
                  {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                  <span>Submit Appeal</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
