import React from "react";
import { EvidenceItem } from "../types";
import { CheckCircle2, AlertTriangle, XCircle, HelpCircle, ShieldCheck, Mail, Building, CreditCard, FileText, Lock, Clock, DollarSign } from "lucide-react";

interface Props {
  evidenceList: EvidenceItem[];
}

export const EvidenceMatrixSection: React.FC<Props> = ({ evidenceList }) => {
  const getCategoryIcon = (category: EvidenceItem["category"]) => {
    switch (category) {
      case "company_identity":
        return <Building className="w-4 h-4" />;
      case "recruiter_email":
        return <Mail className="w-4 h-4" />;
      case "careers_page":
        return <FileText className="w-4 h-4" />;
      case "payment_fee":
        return <CreditCard className="w-4 h-4" />;
      case "salary_claim":
        return <DollarSign className="w-4 h-4" />;
      case "sensitive_data":
        return <Lock className="w-4 h-4" />;
      case "urgency_coercion":
        return <Clock className="w-4 h-4" />;
      default:
        return <ShieldCheck className="w-4 h-4" />;
    }
  };

  const getStatusBadge = (status: EvidenceItem["status"]) => {
    switch (status) {
      case "safe":
        return (
          <span className="js-badge-success inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-md">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Found / Verified Safe
          </span>
        );
      case "warning":
        return (
          <span className="js-badge-warning inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-md">
            <AlertTriangle className="w-3.5 h-3.5 mr-1" /> Needs Verification
          </span>
        );
      case "danger":
        return (
          <span className="js-badge-danger inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-md">
            <XCircle className="w-3.5 h-3.5 mr-1" /> High-Risk Red Flag
          </span>
        );
      default:
        return (
          <span className="js-badge-neutral inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-md">
            <HelpCircle className="w-3.5 h-3.5 mr-1" /> Unchecked
          </span>
        );
    }
  };

  const getItemSurface = (status: EvidenceItem["status"]) => {
    switch (status) {
      case "safe":
        return "js-alert-success";
      case "warning":
        return "js-alert-warning";
      case "danger":
        return "js-alert-danger";
      default:
        return "js-surface-inset";
    }
  };

  return (
    <div id="evidence-matrix-container" className="js-card rounded-xl p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b js-divider">
        <div>
          <h3 className="text-base sm:text-lg font-semibold js-text-primary flex items-center gap-2">
            Granular Evidence Matrix
          </h3>
          <p className="text-xs js-text-muted">
            Systematic evaluation of recruitment indicators across corporate identity, communication channel, fees, and data safety
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        {evidenceList.map((item) => (
          <div
            key={item.id}
            id={`evidence-${item.id}`}
            className={`p-4 rounded-xl border transition-all ${getItemSurface(item.status)}`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center space-x-2">
                <span className="js-card p-1.5 rounded-lg js-text-muted">
                  {getCategoryIcon(item.category)}
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider js-text-secondary">
                  {item.label}
                </span>
              </div>
              {getStatusBadge(item.status)}
            </div>

            <div className="text-sm font-semibold js-text-primary mt-1">
              {item.finding}
            </div>

            <p className="text-xs js-text-secondary mt-1.5 leading-relaxed">
              {item.details}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
