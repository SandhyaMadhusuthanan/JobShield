import React, { useState, useRef } from "react";
import { useLanguage } from "../context/LanguageContext";
import { detectPressureAndUrgency } from "../utils/pressureDetector";
import {
  UploadCloud,
  FileText,
  MessageSquare,
  Mail,
  Building,
  Phone,
  Sparkles,
  Loader2,
  X,
  ShieldCheck,
  CheckCircle2,
  Flame,
} from "lucide-react";

interface Props {
  onAnalyze: (data: {
    text?: string;
    imageBase64?: string;
    imageMimeType?: string;
    companyName?: string;
    roleTitle?: string;
    recruiterEmail?: string;
    recruiterPhone?: string;
    channelType?: string;
  }) => Promise<void>;
  isLoading: boolean;
}

export const VerificationInputStudio: React.FC<Props> = ({ onAnalyze, isLoading }) => {
  const { renderText } = useLanguage();
  const [activeTab, setActiveTab] = useState<"screenshot" | "message" | "offer_letter" | "custom_form">("screenshot");
  const [rawText, setRawText] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [recruiterEmail, setRecruiterEmail] = useState("");
  const [recruiterPhone, setRecruiterPhone] = useState("");
  const [channelType, setChannelType] = useState("WhatsApp");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>("image/png");
  const [imageName, setImageName] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (file: File) => {
    if (!file) return;
    setImageName(file.name);
    setImageMimeType(file.type || "image/png");

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setSelectedImage(result);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAnalyze({
      text: rawText,
      imageBase64: selectedImage || undefined,
      imageMimeType: selectedImage ? imageMimeType : undefined,
      companyName,
      roleTitle,
      recruiterEmail,
      recruiterPhone,
      channelType,
    });
  };

  const loadPreset = (presetType: "tcs_scam" | "telegram_task" | "indigo_pass" | "genuine_google") => {
    if (presetType === "tcs_scam") {
      setCompanyName("Tata Consultancy Services (TCS)");
      setRoleTitle("Junior Python Developer Trainee");
      setRecruiterEmail("tcs-talent-hr@gmail.com");
      setRecruiterPhone("+91 98450 12891");
      setChannelType("WhatsApp");
      setRawText(
        "Congratulations! You have been selected for TCS Remote Trainee position without technical round. CTC: ₹6.5 LPA. Limited seats left — pay ₹2,500 refundable laptop security deposit to UPI ID: tcs.recruit@okaxis within 2 hours or your offer will be cancelled. Please keep this strictly confidential and don't tell anyone until verification."
      );
      setSelectedImage(null);
      setActiveTab("message");
    } else if (presetType === "telegram_task") {
      setCompanyName("Amazon India Review Desk");
      setRoleTitle("Part-time Video Evaluator");
      setRecruiterEmail("recruiter_neha@freelance-amazon.org");
      setRecruiterPhone("+91 88123 90123");
      setChannelType("Telegram");
      setRawText(
        "Hi! Earn ₹3,000 to ₹8,000 daily from home. Task: Like 3 YouTube merchant videos and submit screenshots to our Telegram admin. We send ₹150 instantly via UPI. After completing 5 free tasks, pay ₹1,000 VIP recharge to unlock ₹3,500 withdrawal quota."
      );
      setSelectedImage(null);
      setActiveTab("message");
    } else if (presetType === "indigo_pass") {
      setCompanyName("IndiGo Aviation Services");
      setRoleTitle("Airport Ground Support Associate");
      setRecruiterEmail("indigo.recruitment@rediffmail.com");
      setRecruiterPhone("+91 70192 34567");
      setChannelType("SMS");
      setRawText(
        "URGENT: Direct joining in IndiGo Airport Ground Operations at Terminal 3. Salary ₹38,000/month. Final step: Transfer ₹3,750 for AAI Airport Gate Pass & Uniform measurements to account before 4:00 PM. No written exam required."
      );
      setSelectedImage(null);
      setActiveTab("message");
    } else if (presetType === "genuine_google") {
      setCompanyName("Google LLC");
      setRoleTitle("Software Engineer III — Core Infrastructure");
      setRecruiterEmail("staffing-in@google.com");
      setRecruiterPhone("+91 80 6721 8000");
      setChannelType("Email");
      setRawText(
        "Dear Candidate, Thank you for applying to Google for the Software Engineer III role (Requisition ID: 948201) via our official careers page at careers.google.com. We would like to invite you for a 45-minute technical screen on Google Meet. Google never charges fees at any stage of hiring. Please review the interview preparation guide on our official domain."
      );
      setSelectedImage(null);
      setActiveTab("message");
    }
  };

  return (
    <div id="verification-input-studio" className="js-card rounded-2xl p-6 sm:p-8">
      {/* Studio Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b js-divider">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-1.5 rounded-lg js-badge-primary">
              <Sparkles className="w-5 h-5" />
            </span>
            <h2 className="text-lg sm:text-xl font-bold js-text-primary tracking-tight">
              Recruitment Evidence Ingestion Studio
            </h2>
          </div>
          <p className="text-xs sm:text-sm js-text-muted mt-1">
            Submit anything you received: Screenshot, WhatsApp message, email, offer letter, or recruiter details.
          </p>
        </div>

        {/* 1-Click Demo Scenarios */}
        <div className="flex flex-wrap items-center gap-1.5 self-start md:self-auto">
          <span className="text-xs js-text-muted font-medium">Quick Presets:</span>
          <button
            type="button"
            onClick={() => loadPreset("tcs_scam")}
            className="px-2.5 py-1 text-xs rounded-lg js-badge-danger font-semibold hover:opacity-90 transition-opacity"
          >
            TCS ₹2.5k Deposit Scam
          </button>
          <button
            type="button"
            onClick={() => loadPreset("telegram_task")}
            className="px-2.5 py-1 text-xs rounded-lg js-badge-warning font-semibold hover:opacity-90 transition-opacity"
          >
            Telegram Task Scheme
          </button>
          <button
            type="button"
            onClick={() => loadPreset("genuine_google")}
            className="px-2.5 py-1 text-xs rounded-lg js-badge-success font-semibold hover:opacity-90 transition-opacity"
          >
            Real Google Offer
          </button>
        </div>
      </div>

      {/* Input Mode Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          id="tab-btn-screenshot"
          type="button"
          onClick={() => setActiveTab("screenshot")}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
            activeTab === "screenshot" ? "js-nav-item-active" : "js-surface-inset js-text-secondary hover:border-[var(--border-strong)]"
          }`}
        >
          <UploadCloud className="w-4 h-4" />
          <span>Upload Screenshot / Offer Letter</span>
        </button>

        <button
          id="tab-btn-message"
          type="button"
          onClick={() => setActiveTab("message")}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
            activeTab === "message" ? "js-nav-item-active" : "js-surface-inset js-text-secondary hover:border-[var(--border-strong)]"
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Paste Message / Email / Chat Log</span>
        </button>

        <button
          id="tab-btn-details"
          type="button"
          onClick={() => setActiveTab("custom_form")}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
            activeTab === "custom_form" ? "js-nav-item-active" : "js-surface-inset js-text-secondary hover:border-[var(--border-strong)]"
          }`}
        >
          <Building className="w-4 h-4" />
          <span>Recruiter &amp; Company Details</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {/* TAB 1: Screenshot & Document Upload */}
        {activeTab === "screenshot" && (
          <div className="space-y-4">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                selectedImage
                  ? "border-[var(--success-border)] js-alert-success"
                  : "js-border js-surface-inset hover:border-[var(--primary-color)]"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileUpload(e.target.files[0]);
                  }
                }}
              />

              {selectedImage ? (
                <div className="space-y-3">
                  <div className="relative inline-block">
                    <img
                      src={selectedImage}
                      alt="Uploaded recruitment evidence"
                      className="max-h-64 rounded-lg shadow-md border js-border mx-auto"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedImage(null);
                        setImageName("");
                      }}
                      className="absolute -top-2 -right-2 p-1 js-btn-danger rounded-full shadow-lg"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-xs js-text-success font-medium flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Evidence Attached: {imageName || "screenshot.png"} (Ready for Vision OCR Analysis)</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="w-12 h-12 rounded-full js-badge-primary flex items-center justify-center mx-auto">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold js-text-primary">
                      Click to upload or drag &amp; drop recruitment screenshot
                    </span>
                    <p className="text-xs js-text-muted mt-1">
                      WhatsApp chat screenshot, Telegram channel, LinkedIn DM, Offer Letter image, or Email headers (PNG, JPG, WebP)
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase js-text-muted mb-1.5">
                Additional Context / Clarifications (Optional)
              </label>
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="e.g. Recruiter asked me to pay ₹2,000 on Google Pay for registration before issuing the joining letter..."
                rows={2}
                className="w-full px-3.5 py-2.5 js-textarea rounded-xl text-sm"
              />
            </div>
          </div>
        )}

        {/* TAB 2: Text Ingestion */}
        {activeTab === "message" && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase js-text-muted mb-1.5">
                Recruitment Message Body / Email Text / Offer Description
              </label>
              <textarea
                id="raw-message-input"
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste the full WhatsApp message, Telegram message, Email body, or Job description here..."
                rows={7}
                className="w-full px-4 py-3 js-textarea rounded-xl text-sm font-mono leading-relaxed"
                required={!selectedImage}
              />
            </div>

            {(() => {
              const livePressure = detectPressureAndUrgency(rawText);
              if (!livePressure.detected) return null;
              return (
                <div className="p-3.5 rounded-xl js-alert-danger text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold js-text-danger flex items-center gap-1.5">
                      <Flame className="w-4 h-4 shrink-0" />
                      <span>
                        Live Pressure Pre-Scan: {livePressure.tactics.length} Manipulative Phrase
                        {livePressure.tactics.length > 1 ? "s" : ""} Flagged
                      </span>
                    </span>
                    <span className="font-mono text-[11px] js-text-danger font-bold tabular-nums">
                      Score: {livePressure.score}/100
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {livePressure.tactics.map((t) => (
                      <span
                        key={t.id}
                        className="px-2 py-0.5 rounded js-badge-danger font-mono text-[11px]"
                      >
                        &ldquo;{t.phrase}&rdquo; ({t.categoryLabel})
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Structured Recruiter & Company Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          <div>
            <label className="block text-xs font-medium js-text-secondary mb-1">
              Claimed Company Name
            </label>
            <div className="relative">
              <Building className="w-4 h-4 js-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                id="input-company-name"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. TCS, Amazon, Wipro"
                className="w-full pl-9 pr-3 py-2.5 js-input rounded-xl text-xs sm:text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium js-text-secondary mb-1">
              Job Role / Designation
            </label>
            <div className="relative">
              <FileText className="w-4 h-4 js-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                id="input-role-title"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. Data Analyst, Trainee"
                className="w-full pl-9 pr-3 py-2.5 js-input rounded-xl text-xs sm:text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium js-text-secondary mb-1">
              Recruiter Email Domain
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 js-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                id="input-recruiter-email"
                value={recruiterEmail}
                onChange={(e) => setRecruiterEmail(e.target.value)}
                placeholder="e.g. recruiter@gmail.com"
                className="w-full pl-9 pr-3 py-2.5 js-input rounded-xl text-xs sm:text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium js-text-secondary mb-1">
              Recruiter Phone / Contact
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 js-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                id="input-recruiter-phone"
                value={recruiterPhone}
                onChange={(e) => setRecruiterPhone(e.target.value)}
                placeholder="e.g. +91 98450 12891"
                className="w-full pl-9 pr-3 py-2.5 js-input rounded-xl text-xs sm:text-sm"
              />
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t js-divider">
          <div className="flex items-center space-x-2 text-xs js-text-muted">
            <ShieldCheck className="w-4 h-4 js-text-success" />
            <span>AI analyzes 40+ employment fraud patterns &amp; maps relational fingerprint</span>
          </div>

          <button
            type="submit"
            id="start-verification-btn"
            disabled={isLoading || (!rawText.trim() && !selectedImage && !companyName.trim())}
            className="w-full sm:w-auto px-8 py-3.5 js-btn-primary font-bold text-sm sm:text-base rounded-xl shadow-md flex items-center justify-center space-x-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Running Deep AI Verification...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>{renderText("verifyAction", "Generate Recruitment Trust Report")}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
