export type TrustStatus = 'VERIFIED_SAFE' | 'VERIFY_BEFORE_PROCEEDING' | 'HIGH_RISK_SCAM';

export interface EvidenceItem {
  id: string;
  category: 'company_identity' | 'recruiter_email' | 'careers_page' | 'payment_fee' | 'salary_claim' | 'sensitive_data' | 'communication_channel' | 'urgency_coercion';
  label: string;
  status: 'safe' | 'warning' | 'danger' | 'neutral';
  finding: string;
  details: string;
  indicatorIcon?: string;
}

export interface VerificationStep {
  id: number;
  title: string;
  instruction: string;
  actionType: 'check_url' | 'domain_lookup' | 'independent_contact' | 'financial_safety' | 'data_protection' | 'ask_recruiter';
  actionPayload?: string;
  recommendedTemplate?: string;
  status?: 'pending' | 'completed' | 'skipped';
}

export interface FingerprintNode {
  id: string;
  type: 'company' | 'recruiter' | 'email_domain' | 'phone' | 'payment_account' | 'job_role' | 'channel';
  label: string;
  value: string;
  status: 'legitimate' | 'suspicious' | 'fraudulent' | 'unverified';
  notes?: string;
}

export interface FingerprintLink {
  source: string;
  target: string;
  relationship: string;
  isSpoofed?: boolean;
}

export interface RecruitmentFingerprint {
  nodes: FingerprintNode[];
  links: FingerprintLink[];
  summary: string;
  impersonationDetected: boolean;
  impersonationDetails?: string;
}

export interface TrustScoreFactors {
  companyAuthenticity: number; // 0 to 100
  recruiterAuthenticity: number; // 0 to 100
  jobAuthenticity: number; // 0 to 100
  processSafety: number; // 0 to 100
  companyReasoning?: string;
  recruiterReasoning?: string;
  jobReasoning?: string;
  processReasoning?: string;
}

export interface ProofVerificationItem {
  id: 'company' | 'job_vacancy' | 'recruiter' | 'email' | 'payment' | 'official_contact' | string;
  label: string;
  status: 'verified' | 'caution' | 'danger'; // 🟢 verified, 🟡 caution, 🔴 danger
  statusText: string;
  sourceOrDetail?: string;
  officialReference?: string;
}

export interface ProofOfVerification {
  items: ProofVerificationItem[];
  recommendedAction: string;
  officialSwitchboardPhone?: string;
  officialCareersUrl?: string;
}

export interface SuggestedVerifiedCompany {
  company: VerifiedCompanyProfile;
  matchScore: number;
  reason: string;
  activeOpeningsCount: number;
  matchingJobs: ApprovedJobListing[];
}

export interface CandidateResume {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  titleOrDomain: string;
  experienceYears?: string;
  skills: string[];
  education?: string;
  fileName: string;
  fileSize: string;
  fileType: string;
  fileData?: string;
  uploadedAt: string;
  summary?: string;
  portfolioUrl?: string;
  linkedinUrl?: string;
}

export interface JobApplicationSubmission {
  id: string;
  jobId: string;
  jobTitle: string;
  companyId: string;
  companyName: string;
  reqId?: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string;
  resumeFileName: string;
  appliedAt: string;
  status: 'DISPATCHED_TO_RECRUITER' | 'CONFIRMED_BY_PORTAL';
  trackingNumber: string;
  destinationRecruiter: string;
  verifiedDirectRoute: boolean;
  coverNote?: string;
  applicationReceiptUrl?: string;
}

export interface PressureTacticHighlight {
  id: string;
  phrase: string;
  sentence: string;
  category: 'time_urgency' | 'scarcity_fomo' | 'secrecy_isolation' | 'coercive_threat' | 'bypass_lure';
  categoryLabel: string;
  severity: 'high' | 'medium';
  explanation: string;
  authenticAlternative: string;
}

export interface PressureAnalysis {
  detected: boolean;
  score: number; // 0-100 manipulation intensity
  riskSummary: string;
  tactics: PressureTacticHighlight[];
  analyzedText: string;
}

export interface UpiCheckResult {
  identifier: string;
  identifierType: 'upi_id' | 'bank_account' | 'phone_vpa' | 'ifsc';
  riskLevel: 'BLACKLISTED_SCAM' | 'SUSPICIOUS_PERSONAL_HANDLE' | 'UNVERIFIED' | 'OFFICIAL_VERIFIED_MERCHANT';
  reportCount: number;
  totalAmountExtorted?: string;
  claimedBrands: string[];
  pspProvider?: string;
  handleType?: 'personal_vpa' | 'corporate_merchant' | 'unknown';
  verdictTitle: string;
  explanation: string;
  matchingIncidents: Array<{
    id: string;
    date: string;
    claimedCompany: string;
    amountDemanded: string;
    reason: string;
    channel: string;
  }>;
  recommendedAction: string;
}

export interface RecruitmentTrustReport {
  id: string;
  timestamp: string;
  targetRole: string;
  claimedCompany: string;
  realCompanyIdentified?: string;
  detectedIndustry?: string;
  suggestedVerifiedCompanies?: SuggestedVerifiedCompany[];
  trustStatus: TrustStatus;
  trustScore: number; // 0 to 100
  confidenceScore: number; // 0 to 100
  trustScoreFactors?: TrustScoreFactors;
  proofOfVerification?: ProofOfVerification;
  pressureAnalysis?: PressureAnalysis;
  extractedPaymentIds?: string[];
  summary: string;
  companyLegitimacy: 'genuine' | 'questionable' | 'non_existent' | 'impersonated';
  recruiterLegitimacy: 'verified_official' | 'unverified_personal' | 'spoofed_impersonator' | 'suspicious_third_party';
  evidenceMatrix: EvidenceItem[];
  verificationPath: VerificationStep[];
  fingerprint: RecruitmentFingerprint;
  redFlagsCount: number;
  yellowFlagsCount: number;
  greenFlagsCount: number;
  financialRiskDetected: boolean;
  demandedAmount?: string;
  demandedReason?: string;
  piiRiskDetected: boolean;
  piiDemanded?: string[];
  safeResponseScript: string;
  recommendedAction: string;
  rdapResult?: {
    domain: string;
    available: boolean;
    registrar?: string;
    registrationDate?: string;
    domainAgeDays?: number;
    isNewlyRegistered?: boolean;
    riskFlag: 'safe_established' | 'caution_new_domain' | 'high_risk_brand_new' | 'unavailable';
    summary: string;
    source: string;
  };
  careersCheckResult?: {
    checkedUrl: string;
    reachable: boolean;
    httpStatus?: number;
    roleKeywordMatched: boolean;
    matchedTerms: string[];
    hasJobPortalSignals: boolean;
    summary: string;
  };
  mcaRecord?: {
    cin: string;
    registeredName: string;
    status: string;
    roc: string;
    incorporationDate: string;
    officialDomain: string;
    verificationSource: string;
    transparencyNote: string;
  } | null;
  entityIntelligence?: Array<{
    entityId: string;
    type: string;
    maskedPreview: string;
    reportCount: number;
    source: 'firestore' | 'ledger';
  }>;
  redactionNotice?: {
    redactedCount: number;
    redactedTypes: string[];
  };
}

export interface ScamReportEntry {
  id: string;
  date: string;
  claimedCompany: string;
  role: string;
  channel: 'WhatsApp' | 'Telegram' | 'Email' | 'Job Portal' | 'SMS' | 'LinkedIn' | 'Instagram';
  recruiterContact: string;
  fraudType: string;
  feeDemanded?: string;
  reportsCount: number;
  status: TrustStatus;
  description: string;
  location?: string;
}

export interface ApprovedJobListing {
  id: string;
  reqId: string;
  title: string;
  department: string;
  location: string;
  experienceLevel: string;
  verifiedApplicationUrl: string;
  postedDate: string;
  status: 'ACTIVE_REQUISITION' | 'CLOSED';
}

export interface AuthorizedPartner {
  id: string;
  name: string;
  type: 'STAFFING_AGENCY' | 'CAMPUS_PARTNER' | 'EXECUTIVE_SEARCH' | 'BACKGROUND_VERIFIER';
  authorizedEmailDomain: string;
  validUntil: string;
  verificationBadge: boolean;
}

export interface AuthorizedRecruiter {
  id: string;
  name: string;
  title: string;
  officialEmail: string;
  department?: string;
}

export interface CompanyFraudAlert {
  id: string;
  date: string;
  impersonatorPattern: string;
  warningText: string;
}

export interface VerifiedCompanyProfile {
  id: string;
  name: string;
  logoText: string;
  industry: string;
  headquarters: string;
  officialWebsite: string;
  officialCareersUrl: string;
  officialDomain: string;
  authorizedEmailDomains: string[];
  authorizedChannels: string[];
  approvedJobListings: ApprovedJobListing[];
  authorizedPartners: AuthorizedPartner[];
  authorizedRecruiters?: AuthorizedRecruiter[];
  fraudAlertsIssued?: CompanyFraudAlert[];
  officialAntiFraudStatement: string;
  neverAsksForFees: boolean;
  officialRecruitmentContact: string;
  officialGrievanceEmail?: string;
  verifiedSince: string;
  trustBadgeId?: string;
  totalThreatsNeutralized?: number;
}

export interface RecruiterCheckResult {
  isAuthorized: boolean;
  companyName: string;
  checkedContact: string;
  matchType: 'OFFICIAL_EMAIL' | 'OFFICIAL_RECRUITER' | 'AUTHORIZED_PARTNER' | 'UNAUTHORIZED_CONTACT' | 'LOOKALIKE_FRAUD';
  partnerName?: string;
  statusMessage: string;
  guidance: string;
  authorizedEmailDomains: string[];
  approvedRequisitionMatch?: ApprovedJobListing;
}

export interface CampusTriageItem {
  id: string;
  opportunityTitle: string;
  company: string;
  roleTitle?: string;
  targetBatches?: string;
  stipendOrSalary?: string;
  demandedFee?: string;
  sourceChannel: string;
  receivedDate: string;
  status: TrustStatus;
  trustScore: number;
  redFlags: string[];
  decision: 'approved' | 'held_for_verification' | 'blocked';
  notes: string;
  recruiterEmail?: string;
  recruiterPhone?: string;
  recruiterDomain?: string;
  mcaVerified?: boolean;
  broadcastStatus?: 'broadcasted' | 'held' | 'quarantined';
  broadcastCount?: number;
  verifiedBadgeId?: string;
  proofOfVerification?: ProofOfVerification;
  trustScoreFactors?: TrustScoreFactors;
}

export interface EvidenceLockerPaymentRequest {
  demanded: boolean;
  amount?: string;
  reason?: string;
  upiOrAccount?: string;
}

export interface EvidenceLockerEntry {
  id: string;
  caseNumber: string;
  timestamp: string;
  claimedCompany: string;
  roleTitle: string;
  recruiterPhone?: string;
  recruiterEmail?: string;
  recruiterWebsite?: string;
  channel: 'WhatsApp' | 'Telegram' | 'Email' | 'SMS' | 'LinkedIn' | 'Instagram' | 'Job Portal' | 'Other';
  jobDescription?: string;
  offerLetterText?: string;
  paymentRequest: EvidenceLockerPaymentRequest;
  screenshotBase64?: string;
  screenshotFileName?: string;
  trustScore: number;
  trustStatus: TrustStatus;
  trustScoreFactors?: TrustScoreFactors;
  proofOfVerification?: ProofOfVerification;
  flaggedReasons: string[];
  notes?: string;
  evidenceSource: 'ai_scan' | 'manual_entry' | 'sms_gateway';
  reportId?: string;
}
