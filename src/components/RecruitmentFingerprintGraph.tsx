import React, { useState } from "react";
import { RecruitmentFingerprint, FingerprintNode } from "../types";
import { Building2, UserX, UserCheck, Mail, Phone, CreditCard, MessageSquare, AlertTriangle, CheckCircle2, ShieldAlert, Sparkles, HelpCircle, Network } from "lucide-react";

interface Props {
  fingerprint: RecruitmentFingerprint;
  claimedCompany: string;
}

export const RecruitmentFingerprintGraph: React.FC<Props> = ({ fingerprint, claimedCompany }) => {
  const [selectedNode, setSelectedNode] = useState<FingerprintNode | null>(null);

  const getNodeIcon = (type: FingerprintNode["type"], status: FingerprintNode["status"]) => {
    switch (type) {
      case "company":
        return <Building2 className={`w-5 h-5 ${status === "legitimate" ? "js-text-success" : "js-text-warning"}`} />;
      case "recruiter":
        return status === "legitimate" ? (
          <UserCheck className="w-5 h-5 js-text-success" />
        ) : (
          <UserX className="w-5 h-5 js-text-danger" />
        );
      case "email_domain":
        return <Mail className={`w-5 h-5 ${status === "fraudulent" ? "js-text-danger" : "js-text-warning"}`} />;
      case "phone":
        return <Phone className={`w-5 h-5 ${status === "fraudulent" ? "js-text-danger" : "js-text-cyan"}`} />;
      case "payment_account":
        return <CreditCard className="w-5 h-5 js-text-danger" />;
      case "channel":
        return <MessageSquare className="w-5 h-5 js-text-brand" />;
      default:
        return <Network className="w-5 h-5 js-text-muted" />;
    }
  };

  const getNodeSurface = (status: FingerprintNode["status"]) => {
    switch (status) {
      case "legitimate":
        return "js-alert-success";
      case "fraudulent":
        return "js-alert-danger";
      case "suspicious":
        return "js-alert-warning";
      default:
        return "js-card";
    }
  };

  const getStatusBadge = (status: FingerprintNode["status"]) => {
    switch (status) {
      case "legitimate":
        return (
          <span className="js-badge-success inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded">
            <CheckCircle2 className="w-3 h-3 mr-1" /> Genuine Entity
          </span>
        );
      case "fraudulent":
        return (
          <span className="js-badge-danger inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded">
            <ShieldAlert className="w-3 h-3 mr-1" /> Spoofed / Fraudulent
          </span>
        );
      case "suspicious":
        return (
          <span className="js-badge-warning inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded">
            <AlertTriangle className="w-3 h-3 mr-1" /> Unverified / Suspicious
          </span>
        );
      default:
        return (
          <span className="js-badge-neutral inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded">
            <HelpCircle className="w-3 h-3 mr-1" /> Pending Check
          </span>
        );
    }
  };

  return (
    <div id="recruitment-fingerprint-container" className="js-card rounded-xl p-5 sm:p-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b js-divider">
        <div className="flex items-center space-x-2.5">
          <div className="js-badge-primary p-2 rounded-lg">
            <Network className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-semibold js-text-primary flex flex-wrap items-center gap-2">
              Recruitment Fingerprint Map
              {fingerprint.impersonationDetected && (
                <span className="js-badge-danger text-xs font-bold px-2.5 py-0.5 rounded-md">
                  Impersonation Identified
                </span>
              )}
            </h3>
            <p className="text-xs js-text-muted">
              Relational trust graph mapping connections between company, claimed recruiter, email domains, and payment channels
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 text-xs js-text-muted self-start sm:self-auto">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--success-color)]" /> Genuine
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--warning-color)]" /> Suspicious
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--danger-color)]" /> Spoofed/Fake
          </span>
        </div>
      </div>

      {/* Impersonation Alert Banner */}
      {fingerprint.impersonationDetected && (
        <div className="mt-4 p-3.5 js-alert-danger rounded-lg flex items-start space-x-3">
          <AlertTriangle className="w-5 h-5 js-text-danger shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm">
            <span className="font-semibold js-text-danger">The &ldquo;Real Company vs Fake Recruiter&rdquo; Discrepancy: </span>
            <span className="js-text-secondary">
              {fingerprint.impersonationDetails || `The enterprise (${claimedCompany}) is legitimate, but this recruiter contact is not verified as an authorized agent of the company.`}
            </span>
          </div>
        </div>
      )}

      {/* Interactive Relational Canvas */}
      <div className="mt-5 relative js-surface-inset rounded-xl p-5 sm:p-6 overflow-x-auto min-h-[260px] flex flex-col justify-center">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6 relative z-10">
          {fingerprint.nodes.map((node) => {
            const isSelected = selectedNode?.id === node.id;
            return (
              <div
                key={node.id}
                id={`node-${node.id}`}
                onClick={() => setSelectedNode(node)}
                className={`p-4 rounded-xl border-2 transition-all cursor-pointer hover:scale-[1.01] ${getNodeSurface(
                  node.status
                )} ${isSelected ? "ring-2 ring-[var(--primary-color)]" : ""}`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center space-x-2">
                    <div className="js-card p-1.5 rounded-lg">
                      {getNodeIcon(node.type, node.status)}
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-wider js-text-muted">
                      {node.label}
                    </span>
                  </div>
                  {getStatusBadge(node.status)}
                </div>

                <div className="text-sm sm:text-base font-bold js-text-primary truncate" title={node.value}>
                  {node.value}
                </div>

                {node.notes && (
                  <div className="mt-2 text-xs js-text-secondary line-clamp-2">
                    {node.notes}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Links / Relationship Summary */}
        <div className="mt-6 pt-4 border-t js-divider">
          <div className="text-xs font-semibold js-text-muted uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 js-text-brand" /> Discovered Relationship Connections:
          </div>
          <div className="flex flex-wrap gap-2">
            {fingerprint.links.map((link, idx) => (
              <div
                key={idx}
                className={`text-xs px-3 py-1.5 rounded-lg border flex items-center space-x-2 ${
                  link.isSpoofed ? "js-badge-danger" : "js-card"
                }`}
              >
                <span className="font-semibold js-text-primary">{link.source.replace("node-", "")}</span>
                <span className={`italic text-[11px] ${link.isSpoofed ? "js-text-danger font-bold" : "js-text-muted"}`}>
                  → {link.relationship} →
                </span>
                <span className="font-semibold js-text-primary">{link.target.replace("node-", "")}</span>
                {link.isSpoofed && (
                  <span className="js-btn-danger text-[10px] px-1.5 py-0.5 rounded uppercase font-bold">
                    Spoofed
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Selected Node Details */}
      {selectedNode && (
        <div className="mt-4 p-4 rounded-xl js-alert-primary flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold js-text-brand uppercase">Selected Entity Node Detail</div>
            <div className="text-sm font-bold js-text-primary mt-0.5">{selectedNode.label}: {selectedNode.value}</div>
            <div className="text-xs js-text-secondary mt-1">{selectedNode.notes || "No additional flags recorded on this identifier."}</div>
          </div>
          <button
            onClick={() => setSelectedNode(null)}
            className="js-btn-neutral text-xs px-2.5 py-1 rounded-lg font-medium"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
};
