import React, { useState, useEffect } from "react";
import { ScamReportEntry } from "../types";
import { useAuth } from "../context/AuthContext";
import { ShieldAlert, Plus, IndianRupee, MapPin, Search, CheckCircle2 } from "lucide-react";

interface Props {
  onOpenAuthModal?: () => void;
}

export const CommunityThreatFeed: React.FC<Props> = ({ onOpenAuthModal }) => {
  const { user, getIdToken } = useAuth();
  const [reports, setReports] = useState<ScamReportEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedChannel, setSelectedChannel] = useState<string>("ALL");
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<string | null>(null);

  // Form states
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [channel, setChannel] = useState<any>("WhatsApp");
  const [contact, setContact] = useState("");
  const [fraudType] = useState("Recruiter Impersonation + Upfront Fee");
  const [fee, setFee] = useState("");
  const [desc, setDesc] = useState("");

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/community/reports");
      const data = await res.json();
      if (data.success) {
        setReports(data.reports);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleSubmitNewScam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || !contact || !desc) return;
    setSubmitFeedback(null);

    if (!user) {
      if (onOpenAuthModal) onOpenAuthModal();
      setSubmitFeedback("Sign in required to submit a rate-limited scam report.");
      return;
    }

    try {
      const token = await getIdToken();
      const res = await fetch("/api/report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          claimedCompany: company,
          channel,
          recruiterContact: contact,
          scamType: fraudType,
          riskScore: 90,
          description: `${desc}${fee ? ` | Demanded: ${fee}` : ""}`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setShowSubmitModal(false);
        setCompany("");
        setRole("");
        setContact("");
        setFee("");
        setDesc("");
        fetchReports();
        const redactedMsg = data.redactionNotice?.redactedCount
          ? ` (${data.redactionNotice.redactedCount} sensitive PII items redacted)`
          : "";
        setSubmitFeedback(`Threat report saved to Firestore${redactedMsg}. Entity aggregate counts updated.`);
      } else {
        setSubmitFeedback(data.error || "Could not submit report.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = reports.filter((r) => {
    const matchesChannel = selectedChannel === "ALL" || r.channel === selectedChannel;
    const matchesSearch =
      r.claimedCompany.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.recruiterContact.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.fraudType.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesChannel && matchesSearch;
  });

  return (
    <div id="threat-feed-container" className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Banner */}
      <div className="js-card p-6 sm:p-8 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center space-x-3">
            <span className="js-badge-danger p-2 rounded-xl">
              <ShieldAlert className="w-6 h-6" />
            </span>
            <div>
              <span className="text-xs font-mono js-text-danger uppercase tracking-wider font-bold">
                Collective Threat Intelligence
              </span>
              <h1 className="text-xl sm:text-2xl font-bold js-text-primary tracking-tight">
                Live Community Employment Scam Feed
              </h1>
            </div>
          </div>
          <p className="text-xs sm:text-sm js-text-secondary mt-2 max-w-2xl leading-relaxed">
            Real-time feed of fraudulent recruiter phone numbers, forged offer letters, Telegram Ponzi schemes, and advance fee scams reported by candidates across the network.
          </p>
        </div>

        <button
          id="report-scam-btn"
          onClick={() => setShowSubmitModal(true)}
          className="js-btn-danger px-5 py-3 text-xs sm:text-sm font-bold rounded-xl shadow-sm flex items-center space-x-2 shrink-0 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Report Fraudulent Recruiter</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {submitFeedback && (
        <div className="js-alert-success p-3.5 rounded-xl text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 js-text-success shrink-0" />
            <span className="js-text-primary">{submitFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setSubmitFeedback(null)}
            className="js-text-muted hover:underline text-xs"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="js-card p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-1.5 overflow-x-auto py-1">
          {["ALL", "WhatsApp", "Telegram", "SMS", "Email", "Job Portal"].map((ch) => (
            <button
              key={ch}
              onClick={() => setSelectedChannel(ch)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                selectedChannel === ch ? "js-nav-item-active" : "js-nav-item"
              }`}
            >
              {ch}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 js-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search phone, company..."
            className="js-input w-full pl-9 pr-3 py-1.5 rounded-lg text-xs"
          />
        </div>
      </div>

      {/* Threat Feed List */}
      {loading && filtered.length === 0 ? (
        <div className="js-card p-10 rounded-xl text-center text-xs js-text-muted">
          Loading community threat reports...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((report) => (
            <div
              key={report.id}
              id={`report-${report.id}`}
              className="js-card rounded-xl p-5 space-y-3 transition-all flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="js-badge-danger text-[11px] font-mono uppercase font-bold px-2 py-0.5 rounded-md inline-block">
                      {report.channel} Scam
                    </span>
                    <h3 className="text-base font-bold js-text-primary mt-1.5">{report.fraudType}</h3>
                  </div>
                  <span className="text-xs font-mono js-text-muted">{report.date}</span>
                </div>

                <div className="text-xs js-text-secondary">
                  <span className="js-text-muted">Claimed Company:</span>{" "}
                  <span className="font-bold js-text-primary">{report.claimedCompany}</span> ({report.role})
                </div>

                <div className="js-surface-inset p-2.5 rounded-lg font-mono text-xs js-text-danger">
                  <span className="js-text-muted">Recruiter Contact: </span>
                  {report.recruiterContact}
                </div>

                <p className="text-xs js-text-secondary leading-relaxed">{report.description}</p>
              </div>

              <div className="pt-3 border-t js-divider flex items-center justify-between text-xs">
                {report.feeDemanded ? (
                  <span className="js-text-danger font-bold flex items-center gap-1 font-mono">
                    <IndianRupee className="w-3.5 h-3.5" /> Extortion: {report.feeDemanded}
                  </span>
                ) : (
                  <span className="js-text-muted">Identity Theft / Phishing</span>
                )}

                <span className="js-text-muted flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {report.location || "India"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Report Modal */}
      {showSubmitModal && (
        <div className="js-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="js-modal-panel rounded-2xl max-w-lg w-full p-6 space-y-4">
            <h3 className="text-lg font-bold js-text-danger flex items-center gap-2">
              <ShieldAlert className="w-5 h-5" />
              Report Fraudulent Recruiter to Network
            </h3>

            <form onSubmit={handleSubmitNewScam} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium js-text-secondary mb-1">
                    Claimed Company *
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. TCS, Amazon, IndiGo"
                    className="js-input w-full px-3 py-2 rounded-lg text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium js-text-secondary mb-1">
                    Target Role
                  </label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Data Entry, Analyst"
                    className="js-input w-full px-3 py-2 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium js-text-secondary mb-1">
                    Channel *
                  </label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value)}
                    className="js-select w-full px-3 py-2 rounded-lg text-sm"
                  >
                    <option>WhatsApp</option>
                    <option>Telegram</option>
                    <option>SMS</option>
                    <option>Email</option>
                    <option>Job Portal</option>
                    <option>LinkedIn</option>
                    <option>Instagram</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium js-text-secondary mb-1">
                    Fee Demanded (if any)
                  </label>
                  <input
                    type="text"
                    value={fee}
                    onChange={(e) => setFee(e.target.value)}
                    placeholder="e.g. ₹2,500 registration"
                    className="js-input w-full px-3 py-2 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium js-text-secondary mb-1">
                  Recruiter Phone / Email / Telegram Handle *
                </label>
                <input
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="e.g. +91 98450 12891 or hr.desk@gmail.com"
                  className="js-input w-full px-3 py-2 rounded-lg text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium js-text-secondary mb-1">
                  Incident Description & Modus Operandi *
                </label>
                <textarea
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Describe how they contacted you, what forged documents they sent, and what they demanded..."
                  rows={3}
                  className="js-textarea w-full px-3 py-2 rounded-lg text-sm"
                  required
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t js-divider">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="js-btn-neutral px-4 py-2 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="js-btn-danger px-4 py-2 rounded-lg text-xs font-semibold"
                >
                  Submit Threat Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
