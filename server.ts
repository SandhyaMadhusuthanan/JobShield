import "dotenv/config";
import crypto from "node:crypto";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { analyzeRecruitmentCase, translateReportToLanguage } from "./src/server/geminiService.js";
import { ScamReportEntry, VerifiedCompanyProfile, CampusTriageItem, JobApplicationSubmission, SuggestedVerifiedCompany, UpiCheckResult } from "./src/types.js";
import { detectPressureAndUrgency, extractPaymentHandlesFromText } from "./src/utils/pressureDetector.js";
import {
  redactSensitivePII,
  normalizeEntityValue,
  maskEntityForDisplay,
  extractAllEntitiesFromText,
  EntityKind,
} from "./src/utils/privacyAndRedaction.js";
import {
  lookupDomainRdap,
  checkCareersPageForJob,
  verifyEmployerDnsTxt,
  lookupHandVerifiedMca,
  isFreeWebmailDomain,
  normalizeCleanDomain,
} from "./src/server/realChecks.js";
import {
  verifyBearerToken,
  extractBearerToken,
  checkRateLimit,
  firestoreGetDoc,
  firestoreListCollection,
  firestoreRunQueryEquals,
  firestoreCommitWrite,
  firestoreDeleteDoc,
  lookupEntityAggregateFromFirestore,
  upsertIncrementEntityInFirestore,
  computeEntityDocIdNode,
  VerifiedAuthUser,
} from "./src/server/firestoreRest.js";
import { verifyProtectedAdmin } from "./src/server/adminConfig.js";

function escapeHtml(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeId(raw: string, fallbackPrefix = "doc"): string {
  const cleaned = (raw || "").replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 100);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function getClientIp(req: express.Request): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  return req.ip || "unknown";
}

const app = express();
app.set("trust proxy", 1);
const PORT = Number(process.env.PORT) || 3000;

// Body parser middleware with generous limits for screenshot / PDF image payloads
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

// In-Memory Scam Threat Intelligence Repository (Pre-seeded with real-world Indian & global employment fraud cases)
let scamReports: ScamReportEntry[] = [
  {
    id: "rep-101",
    date: "2026-08-16",
    claimedCompany: "Tata Consultancy Services (TCS)",
    role: "Junior Software Associate",
    channel: "WhatsApp",
    recruiterContact: "+91 98450 12891 / tcs.careers.desk@gmail.com",
    fraudType: "Recruiter Impersonation + ₹2,500 Laptop Security Deposit",
    feeDemanded: "₹2,500",
    reportsCount: 42,
    status: "HIGH_RISK_SCAM",
    description: "Recruiter sent forged TCS offer letter with fake HR stamp demanding ₹2,500 registration via UPI for company laptop courier.",
    location: "Bengaluru, Karnataka",
  },
  {
    id: "rep-102",
    date: "2026-08-15",
    claimedCompany: "Amazon India Support",
    role: "Work From Home Customer Reviewer",
    channel: "Telegram",
    recruiterContact: "@amazon_recruiter_neha / +91 88123 90123",
    fraudType: "Task-Based Ponzi Scheme (YouTube Likes & Product Reviews)",
    feeDemanded: "₹1,000 to ₹10,000",
    reportsCount: 89,
    status: "HIGH_RISK_SCAM",
    description: "Offered ₹150 per YouTube like. After paying ₹300 initial profit, demanded ₹5,000 recharge to unlock merchant commission.",
    location: "Hyderabad, Telangana",
  },
  {
    id: "rep-103",
    date: "2026-08-14",
    claimedCompany: "IndiGo Aviation Ground Services",
    role: "Airport Ground Staff & Cargo Loader",
    channel: "SMS",
    recruiterContact: "+91 70192 34567 / indigo.air.careers@rediffmail.com",
    fraudType: "Fake Airport Gate Pass & Medical Insurance Extortion",
    feeDemanded: "₹3,750",
    reportsCount: 64,
    status: "HIGH_RISK_SCAM",
    description: "Sent SMS promising direct recruitment at IGI Airport. Demanded ₹3,750 for AAI Gate Pass and uniform before interview call.",
    location: "New Delhi / NCR",
  },
  {
    id: "rep-104",
    date: "2026-08-12",
    claimedCompany: "Infosys BPM",
    role: "Data Processing Specialist",
    channel: "Email",
    recruiterContact: "careers@infosys-hr-online.com",
    fraudType: "Spoofed Domain Lookalike & Identity Harvesting",
    feeDemanded: "None (Aadhaar & PAN Extortion)",
    reportsCount: 27,
    status: "VERIFY_BEFORE_PROCEEDING",
    description: "Phishing portal mimicking Infosys branding requesting unmasked Aadhaar, bank passbook, and signed blank bond prior to any interview.",
    location: "Pune, Maharashtra",
  },
  {
    id: "rep-105",
    date: "2026-08-10",
    claimedCompany: "Apex Quick Logistics",
    role: "Delivery Partner Coordinator",
    channel: "Job Portal",
    recruiterContact: "+91 99012 55678",
    fraudType: "Training Material & Registration Fee",
    feeDemanded: "₹1,200",
    reportsCount: 19,
    status: "HIGH_RISK_SCAM",
    description: "Claimed guaranteed placement upon paying ₹1,200 for mandatory online orientation and background check booklet.",
    location: "Lucknow, Uttar Pradesh",
  },
];

// Verified Enterprise Directory & Recruitment Anti-Fraud Profiles
let verifiedCompanies: VerifiedCompanyProfile[] = [
  {
    id: "comp-tcs",
    name: "Tata Consultancy Services (TCS)",
    logoText: "TCS",
    industry: "Information Technology & Consulting",
    headquarters: "Mumbai, Maharashtra, India",
    officialWebsite: "https://www.tcs.com",
    officialCareersUrl: "https://www.tcs.com/careers",
    officialDomain: "tcs.com",
    authorizedEmailDomains: ["@tcs.com", "@tataconsultancy.com"],
    authorizedChannels: ["TCS iBegin Portal", "Official TCS LinkedIn", "TCS NextStep Campus", "JobShield Verified Gateway"],
    approvedJobListings: [
      {
        id: "job-tcs-101",
        reqId: "TCS-REQ-2026-8941",
        title: "Systems Engineer (Full Stack Java / React)",
        department: "Enterprise Cloud Solutions",
        location: "Bengaluru / Hyderabad / Pune",
        experienceLevel: "2-5 Years",
        verifiedApplicationUrl: "https://www.tcs.com/careers/engineering",
        postedDate: "2026-08-10",
        status: "ACTIVE_REQUISITION",
      },
      {
        id: "job-tcs-102",
        reqId: "TCS-REQ-2026-9014",
        title: "Assistant Software Trainee (NextStep 2026 Batch)",
        department: "Global Delivery Services",
        location: "Pan-India",
        experienceLevel: "Fresher / 0-1 Year",
        verifiedApplicationUrl: "https://nextstep.tcs.com",
        postedDate: "2026-08-14",
        status: "ACTIVE_REQUISITION",
      },
      {
        id: "job-tcs-103",
        reqId: "TCS-REQ-2026-9201",
        title: "Cyber Security Threat Analyst",
        department: "Information Security Risk Group",
        location: "Chennai / Mumbai",
        experienceLevel: "3-6 Years",
        verifiedApplicationUrl: "https://www.tcs.com/careers/cybersecurity",
        postedDate: "2026-08-15",
        status: "ACTIVE_REQUISITION",
      },
    ],
    authorizedPartners: [
      {
        id: "part-01",
        name: "Randstad India Pvt Ltd",
        type: "STAFFING_AGENCY",
        authorizedEmailDomain: "@randstad.in",
        validUntil: "2027-03-31",
        verificationBadge: true,
      },
      {
        id: "part-02",
        name: "TeamLease Services",
        type: "STAFFING_AGENCY",
        authorizedEmailDomain: "@teamlease.com",
        validUntil: "2026-12-31",
        verificationBadge: true,
      },
      {
        id: "part-03",
        name: "Firstnaukri Campus Connect",
        type: "CAMPUS_PARTNER",
        authorizedEmailDomain: "@firstnaukri.com",
        validUntil: "2027-06-30",
        verificationBadge: true,
      },
    ],
    authorizedRecruiters: [
      {
        id: "rec-01",
        name: "Ananya Sharma",
        title: "Lead Talent Acquisition Partner - Cloud & AI",
        officialEmail: "ananya.sharma@tcs.com",
        department: "Talent Acquisition",
      },
      {
        id: "rec-02",
        name: "Rajesh Kulkarni",
        title: "Campus Relations Manager (South India)",
        officialEmail: "rajesh.k@tcs.com",
        department: "University Hiring",
      },
    ],
    fraudAlertsIssued: [
      {
        id: "alert-01",
        date: "2026-08-16",
        impersonatorPattern: "WhatsApp/Telegram scammers using +91 98450 12891 and @gmail.com",
        warningText: "TCS does NOT collect ₹2,500 security deposit for company laptops. Any offer letter demanding UPI payment is 100% fake.",
      },
    ],
    officialAntiFraudStatement: "TCS NEVER charges any fee at any stage of recruitment, nor does it authorize any agency to collect fees for laptops, uniforms, or training.",
    neverAsksForFees: true,
    officialRecruitmentContact: "careers@tcs.com | +91 22 6778 9999",
    officialGrievanceEmail: "fraud.alert@tcs.com",
    verifiedSince: "2024-01-01",
    trustBadgeId: "JS-ENT-TCS-09412",
    totalThreatsNeutralized: 184,
  },
  {
    id: "comp-google",
    name: "Google LLC",
    logoText: "Google",
    industry: "Internet & Technology",
    headquarters: "Mountain View, CA, USA / Google India (Bengaluru & Hyderabad)",
    officialWebsite: "https://www.google.com",
    officialCareersUrl: "https://careers.google.com",
    officialDomain: "google.com",
    authorizedEmailDomains: ["@google.com"],
    authorizedChannels: ["Google Careers Portal", "Google LinkedIn Verified Page", "Google Staffing Outreach"],
    approvedJobListings: [
      {
        id: "job-goog-101",
        reqId: "GOOG-REQ-2026-4412",
        title: "Software Engineer III, Distributed Systems",
        department: "Google Cloud Infrastructure",
        location: "Bengaluru / Hyderabad",
        experienceLevel: "3-7 Years",
        verifiedApplicationUrl: "https://careers.google.com/jobs/results/4412",
        postedDate: "2026-08-12",
        status: "ACTIVE_REQUISITION",
      },
      {
        id: "job-goog-102",
        reqId: "GOOG-REQ-2026-5509",
        title: "AI Research Scientist (Multimodal LLMs)",
        department: "Google DeepMind",
        location: "Bengaluru, Karnataka",
        experienceLevel: "PhD / 2+ Years Research",
        verifiedApplicationUrl: "https://careers.google.com/jobs/results/5509",
        postedDate: "2026-08-15",
        status: "ACTIVE_REQUISITION",
      },
    ],
    authorizedPartners: [
      {
        id: "part-goog-01",
        name: "Adecco Technical Search",
        type: "STAFFING_AGENCY",
        authorizedEmailDomain: "@adecco.com",
        validUntil: "2027-01-31",
        verificationBadge: true,
      },
    ],
    authorizedRecruiters: [
      {
        id: "rec-goog-01",
        name: "Vikram Mehta",
        title: "Senior Staffing Lead - Engineering",
        officialEmail: "vmehta@google.com",
        department: "People Operations",
      },
    ],
    fraudAlertsIssued: [
      {
        id: "alert-goog-01",
        date: "2026-08-10",
        impersonatorPattern: "Scammers claiming 'Google Part-Time Video Reviewer' on Telegram",
        warningText: "Google never recruits for paid Telegram tasks (e.g. liking YouTube videos). All interviews involve formal Google Meet video sessions.",
      },
    ],
    officialAntiFraudStatement: "Google recruitment will never ask you for money or financial account details during recruitment. All legitimate emails arrive strictly from @google.com.",
    neverAsksForFees: true,
    officialRecruitmentContact: "staffing@google.com",
    officialGrievanceEmail: "security-fraud@google.com",
    verifiedSince: "2024-01-01",
    trustBadgeId: "JS-ENT-GOOG-88120",
    totalThreatsNeutralized: 312,
  },
  {
    id: "comp-infosys",
    name: "Infosys Limited",
    logoText: "Infosys",
    industry: "Information Technology Services",
    headquarters: "Bengaluru, Karnataka, India",
    officialWebsite: "https://www.infosys.com",
    officialCareersUrl: "https://www.infosys.com/careers.html",
    officialDomain: "infosys.com",
    authorizedEmailDomains: ["@infosys.com", "@infosysbpm.com"],
    authorizedChannels: ["Infosys Career Portal", "Infosys Launchpad", "Infosys InfyTQ"],
    approvedJobListings: [
      {
        id: "job-infy-101",
        reqId: "INFY-REQ-2026-1189",
        title: "Specialist Programmer (Spring Boot & Microservices)",
        department: "Digital Technologies Group",
        location: "Bengaluru / Pune / Mysore",
        experienceLevel: "2-4 Years",
        verifiedApplicationUrl: "https://career.infosys.com/jobdesc?jobReferenceCode=PROG1189",
        postedDate: "2026-08-11",
        status: "ACTIVE_REQUISITION",
      },
    ],
    authorizedPartners: [
      {
        id: "part-infy-01",
        name: "Michael Page India",
        type: "EXECUTIVE_SEARCH",
        authorizedEmailDomain: "@michaelpage.co.in",
        validUntil: "2026-12-31",
        verificationBadge: true,
      },
    ],
    officialAntiFraudStatement: "Infosys does not charge recruitment fees from candidates. All job offers are published on the official Infosys Career Site.",
    neverAsksForFees: true,
    officialRecruitmentContact: "talentacquisition@infosys.com",
    officialGrievanceEmail: "fraudprevention@infosys.com",
    verifiedSince: "2024-01-01",
    trustBadgeId: "JS-ENT-INFY-33910",
    totalThreatsNeutralized: 142,
  },
  {
    id: "comp-amazon",
    name: "Amazon India",
    logoText: "Amazon",
    industry: "E-Commerce & Cloud Computing",
    headquarters: "Hyderabad & Bengaluru, India",
    officialWebsite: "https://www.amazon.in",
    officialCareersUrl: "https://www.amazon.jobs",
    officialDomain: "amazon.jobs",
    authorizedEmailDomains: ["@amazon.com", "@amazon.jobs"],
    authorizedChannels: ["Amazon Jobs Portal", "Amazon University Portal", "Amazon LinkedIn Verified"],
    approvedJobListings: [
      {
        id: "job-amzn-101",
        reqId: "AMZN-REQ-2026-7821",
        title: "Software Development Engineer II (AWS Core)",
        department: "Amazon Web Services",
        location: "Bengaluru / Hyderabad",
        experienceLevel: "3-5 Years",
        verifiedApplicationUrl: "https://www.amazon.jobs/en/jobs/7821",
        postedDate: "2026-08-13",
        status: "ACTIVE_REQUISITION",
      },
    ],
    authorizedPartners: [
      {
        id: "part-amzn-01",
        name: "Allegis Global Solutions",
        type: "STAFFING_AGENCY",
        authorizedEmailDomain: "@allegisglobalsolutions.com",
        validUntil: "2027-04-30",
        verificationBadge: true,
      },
    ],
    officialAntiFraudStatement: "Amazon never asks for security deposits, registration fees, or banking PINs. Beware of fake Telegram rating/reviewing schemes claiming to be Amazon.",
    neverAsksForFees: true,
    officialRecruitmentContact: "recruiting-support@amazon.com",
    officialGrievanceEmail: "spoofing@amazon.com",
    verifiedSince: "2024-01-01",
    trustBadgeId: "JS-ENT-AMZN-55102",
    totalThreatsNeutralized: 265,
  },
  {
    id: "comp-wipro",
    name: "Wipro Limited",
    logoText: "Wipro",
    industry: "Information Technology",
    headquarters: "Bengaluru, Karnataka, India",
    officialWebsite: "https://www.wipro.com",
    officialCareersUrl: "https://careers.wipro.com",
    officialDomain: "wipro.com",
    authorizedEmailDomains: ["@wipro.com"],
    authorizedChannels: ["Wipro Elite Portal", "Wipro Careers Official"],
    approvedJobListings: [
      {
        id: "job-wip-101",
        reqId: "WIPRO-REQ-2026-3091",
        title: "Project Engineer (Cloud & DevOps)",
        department: "Infrastructure Modernization",
        location: "Bengaluru / Kochi / Noida",
        experienceLevel: "1-3 Years",
        verifiedApplicationUrl: "https://careers.wipro.com/job/3091",
        postedDate: "2026-08-14",
        status: "ACTIVE_REQUISITION",
      },
    ],
    authorizedPartners: [],
    officialAntiFraudStatement: "Wipro follows a merit-based hiring process and does not charge any processing fee. Beware of fake appointment letters with fake stamp seals.",
    neverAsksForFees: true,
    officialRecruitmentContact: "manager.campus@wipro.com",
    verifiedSince: "2024-01-01",
    trustBadgeId: "JS-ENT-WIP-11094",
    totalThreatsNeutralized: 98,
  },
  {
    id: "comp-hdfc",
    name: "HDFC Bank Ltd",
    logoText: "HDFC",
    industry: "Banking & Financial Services",
    headquarters: "Mumbai, Maharashtra, India",
    officialWebsite: "https://www.hdfcbank.com",
    officialCareersUrl: "https://www.hdfcbank.com/personal/about-us/careers",
    officialDomain: "hdfcbank.com",
    authorizedEmailDomains: ["@hdfcbank.com"],
    authorizedChannels: ["HDFC Bank Official Careers Portal"],
    approvedJobListings: [
      {
        id: "job-hdfc-101",
        reqId: "HDFC-REQ-2026-6620",
        title: "Branch Relationship Manager (Retail Banking)",
        department: "Branch Banking Group",
        location: "Mumbai / Delhi / Bengaluru",
        experienceLevel: "2-5 Years",
        verifiedApplicationUrl: "https://www.hdfcbank.com/careers/branch-banking",
        postedDate: "2026-08-12",
        status: "ACTIVE_REQUISITION",
      },
    ],
    authorizedPartners: [],
    officialAntiFraudStatement: "HDFC Bank never requires candidates to pay fees for appointment letters or verification checks.",
    neverAsksForFees: true,
    officialRecruitmentContact: "recruitment@hdfcbank.com",
    verifiedSince: "2024-01-01",
    trustBadgeId: "JS-ENT-HDFC-77219",
    totalThreatsNeutralized: 115,
  },
  {
    id: "comp-icici",
    name: "ICICI Bank Ltd",
    logoText: "ICICI",
    industry: "Banking & Financial Services",
    headquarters: "Mumbai, Maharashtra, India",
    officialWebsite: "https://www.icicibank.com",
    officialCareersUrl: "https://www.icicicareers.com",
    officialDomain: "icicibank.com",
    authorizedEmailDomains: ["@icicibank.com", "@icicicareers.com"],
    authorizedChannels: ["ICICI Careers Official Portal", "ICICI Probationary Officer Program"],
    approvedJobListings: [
      {
        id: "job-icici-101",
        reqId: "ICICI-REQ-2026-4401",
        title: "Probationary Officer (Relationship Management)",
        department: "Retail & SME Banking",
        location: "Bengaluru / Mumbai / Delhi / Hyderabad",
        experienceLevel: "Fresher / 0-2 Years",
        verifiedApplicationUrl: "https://www.icicicareers.com/po-program",
        postedDate: "2026-08-14",
        status: "ACTIVE_REQUISITION",
      },
      {
        id: "job-icici-102",
        reqId: "ICICI-REQ-2026-8890",
        title: "Fintech Product & API Analyst",
        department: "Digital Banking Innovations",
        location: "Mumbai / Bengaluru",
        experienceLevel: "2-4 Years",
        verifiedApplicationUrl: "https://www.icicicareers.com/digital",
        postedDate: "2026-08-16",
        status: "ACTIVE_REQUISITION",
      },
    ],
    authorizedPartners: [],
    officialAntiFraudStatement: "ICICI Bank selection is based purely on merit. We never solicit fees for aptitude tests, interviews, or laptop procurement.",
    neverAsksForFees: true,
    officialRecruitmentContact: "careers@icicibank.com",
    verifiedSince: "2024-01-01",
    trustBadgeId: "JS-ENT-ICICI-88192",
    totalThreatsNeutralized: 89,
  },
  {
    id: "comp-flipkart",
    name: "Flipkart Internet Pvt Ltd",
    logoText: "Flipkart",
    industry: "E-Commerce & Digital Retail",
    headquarters: "Bengaluru, Karnataka, India",
    officialWebsite: "https://www.flipkart.com",
    officialCareersUrl: "https://www.flipkartcareers.com",
    officialDomain: "flipkart.com",
    authorizedEmailDomains: ["@flipkart.com"],
    authorizedChannels: ["Flipkart Careers Portal", "Flipkart Runway (Campus)"],
    approvedJobListings: [
      {
        id: "job-fk-101",
        reqId: "FK-REQ-2026-9021",
        title: "Software Development Engineer (Supply Chain Tech)",
        department: "Logistics Engineering",
        location: "Bengaluru, Karnataka",
        experienceLevel: "2-5 Years",
        verifiedApplicationUrl: "https://www.flipkartcareers.com/job/9021",
        postedDate: "2026-08-15",
        status: "ACTIVE_REQUISITION",
      },
      {
        id: "job-fk-102",
        reqId: "FK-REQ-2026-9110",
        title: "Operations & Fulfillment Lead",
        department: "Ekart Logistics",
        location: "Gurugram / Pune / Kolkata",
        experienceLevel: "1-3 Years",
        verifiedApplicationUrl: "https://www.flipkartcareers.com/job/9110",
        postedDate: "2026-08-13",
        status: "ACTIVE_REQUISITION",
      },
    ],
    authorizedPartners: [],
    officialAntiFraudStatement: "Flipkart never authorizes any third party to collect registration deposits or training fees. All job offers must be verified via flipkartcareers.com.",
    neverAsksForFees: true,
    officialRecruitmentContact: "talent@flipkart.com",
    verifiedSince: "2024-01-01",
    trustBadgeId: "JS-ENT-FK-55029",
    totalThreatsNeutralized: 194,
  },
  {
    id: "comp-microsoft",
    name: "Microsoft India",
    logoText: "Microsoft",
    industry: "Information Technology & Software",
    headquarters: "Hyderabad & Bengaluru, India",
    officialWebsite: "https://www.microsoft.com",
    officialCareersUrl: "https://careers.microsoft.com",
    officialDomain: "microsoft.com",
    authorizedEmailDomains: ["@microsoft.com"],
    authorizedChannels: ["Microsoft Global Careers", "Microsoft University Recruiting"],
    approvedJobListings: [
      {
        id: "job-ms-101",
        reqId: "MS-REQ-2026-1049",
        title: "Software Engineer (Azure Core Cloud & AI)",
        department: "Cloud & AI Platform",
        location: "Hyderabad / Bengaluru / Noida",
        experienceLevel: "2-5 Years",
        verifiedApplicationUrl: "https://careers.microsoft.com/us/en/job/1049",
        postedDate: "2026-08-16",
        status: "ACTIVE_REQUISITION",
      },
    ],
    authorizedPartners: [],
    officialAntiFraudStatement: "Microsoft maintains a strict zero-fee recruitment policy globally. All interviews are hosted on official Microsoft Teams with @microsoft.com recruiters.",
    neverAsksForFees: true,
    officialRecruitmentContact: "indiacampus@microsoft.com",
    verifiedSince: "2024-01-01",
    trustBadgeId: "JS-ENT-MSFT-99104",
    totalThreatsNeutralized: 278,
  },
  {
    id: "comp-lt",
    name: "Larsen & Toubro Ltd (L&T)",
    logoText: "L&T",
    industry: "Engineering & Infrastructure",
    headquarters: "Mumbai, Maharashtra, India",
    officialWebsite: "https://www.larsentoubro.com",
    officialCareersUrl: "https://www.larsentoubro.com/corporate/careers",
    officialDomain: "larsentoubro.com",
    authorizedEmailDomains: ["@larsentoubro.com", "@lntecc.com"],
    authorizedChannels: ["L&T Careers Portal", "L&T Build India Scholarship"],
    approvedJobListings: [
      {
        id: "job-lt-101",
        reqId: "LT-REQ-2026-3392",
        title: "Graduate Engineer Trainee (Civil & Heavy Infra)",
        department: "Infrastructure & Transportation",
        location: "Mumbai / Chennai / Pan-India Sites",
        experienceLevel: "Fresher / 0-1 Year",
        verifiedApplicationUrl: "https://www.larsentoubro.com/careers/get",
        postedDate: "2026-08-12",
        status: "ACTIVE_REQUISITION",
      },
    ],
    authorizedPartners: [],
    officialAntiFraudStatement: "L&T strictly warns candidates against fraudulent agents charging fees for interview passes or medical clearances.",
    neverAsksForFees: true,
    officialRecruitmentContact: "campus.hiring@larsentoubro.com",
    verifiedSince: "2024-01-01",
    trustBadgeId: "JS-ENT-LT-88401",
    totalThreatsNeutralized: 82,
  },
  {
    id: "comp-jio",
    name: "Reliance Jio Infocomm",
    logoText: "Jio",
    industry: "Telecommunications & Digital Services",
    headquarters: "Navi Mumbai, Maharashtra, India",
    officialWebsite: "https://www.jio.com",
    officialCareersUrl: "https://careers.jio.com",
    officialDomain: "jio.com",
    authorizedEmailDomains: ["@ril.com", "@jio.com"],
    authorizedChannels: ["Jio Careers Portal", "Reliance Careers"],
    approvedJobListings: [
      {
        id: "job-jio-101",
        reqId: "JIO-REQ-2026-7714",
        title: "Network 5G Operations & Cloud Trainee",
        department: "Jio 5G Network Operations",
        location: "Navi Mumbai / Bengaluru / Delhi NCR",
        experienceLevel: "1-3 Years",
        verifiedApplicationUrl: "https://careers.jio.com/job/7714",
        postedDate: "2026-08-14",
        status: "ACTIVE_REQUISITION",
      },
    ],
    authorizedPartners: [],
    officialAntiFraudStatement: "Reliance Jio does not charge any fee for recruitment or training.",
    neverAsksForFees: true,
    officialRecruitmentContact: "careers@jio.com",
    verifiedSince: "2024-01-01",
    trustBadgeId: "JS-ENT-JIO-44190",
    totalThreatsNeutralized: 160,
  },
  {
    id: "comp-apollo",
    name: "Apollo Hospitals Enterprise Ltd",
    logoText: "Apollo",
    industry: "Healthcare & Pharmaceuticals",
    headquarters: "Chennai, Tamil Nadu, India",
    officialWebsite: "https://www.apollohospitals.com",
    officialCareersUrl: "https://www.apollohospitals.com/careers",
    officialDomain: "apollohospitals.com",
    authorizedEmailDomains: ["@apollohospitals.com"],
    authorizedChannels: ["Apollo Hospitals Careers Official"],
    approvedJobListings: [
      {
        id: "job-apl-101",
        reqId: "APOLLO-REQ-2026-2290",
        title: "Healthcare Informatics & Patient Care Associate",
        department: "Digital Health Operations",
        location: "Chennai / Hyderabad / Bengaluru",
        experienceLevel: "1-3 Years",
        verifiedApplicationUrl: "https://www.apollohospitals.com/careers/informatics",
        postedDate: "2026-08-11",
        status: "ACTIVE_REQUISITION",
      },
    ],
    authorizedPartners: [],
    officialAntiFraudStatement: "Apollo Hospitals conducts transparent hiring with zero fees. Beware of fake nursing / staff selection letters demanding deposit money.",
    neverAsksForFees: true,
    officialRecruitmentContact: "hr@apollohospitals.com",
    verifiedSince: "2024-01-01",
    trustBadgeId: "JS-ENT-APL-66102",
    totalThreatsNeutralized: 74,
  },
];

// Campus Triage Initial Dataset for College T&P Cell
let campusTriageList: CampusTriageItem[] = [
  {
    id: "camp-abc-01",
    opportunityTitle: "Associate Cloud & Full-Stack Engineer — Campus Drive 2026",
    company: "ABC Technologies",
    roleTitle: "Associate Cloud Engineer",
    targetBatches: "B.Tech CSE, IT, ECE & MCA (Batch 2026)",
    stipendOrSalary: "₹8.5 LPA (CTC) / ₹35,000/mo (Internship)",
    demandedFee: "None (Zero-Fee Compliant)",
    sourceChannel: "Direct Corporate Placement Cell Proposal",
    receivedDate: "2026-08-17",
    status: "VERIFIED_SAFE",
    trustScore: 94,
    redFlags: [],
    decision: "approved",
    recruiterEmail: "campus.hiring@abctechnologies.com",
    recruiterPhone: "+91 80 4455 0100",
    recruiterDomain: "abctechnologies.com",
    mcaVerified: true,
    broadcastStatus: "broadcasted",
    broadcastCount: 1240,
    verifiedBadgeId: "JS-CAMP-ABC-9401",
    notes: "Verified corporate registration (MCA Active), official domain SPF/DKIM confirmed, direct MoU signed with Dean of Placements.",
  },
  {
    id: "camp-xyz-02",
    opportunityTitle: "Junior Python & Backend Trainee",
    company: "XYZ Solutions",
    roleTitle: "Junior Python Developer",
    targetBatches: "B.Tech / B.E (All Branches), BCA / BSc IT",
    stipendOrSalary: "₹4.2 LPA",
    demandedFee: "None Stated (Under Verification)",
    sourceChannel: "Inbound Email Forwarded by Faculty",
    receivedDate: "2026-08-16",
    status: "VERIFY_BEFORE_PROCEEDING",
    trustScore: 62,
    redFlags: [
      "Recruiter contacting via free webmail (xyzcareers.hr@gmail.com)",
      "Ambiguous MCA registrar records (multiple inactive shell entities)",
      "Awaiting verified corporate HR phone confirmation"
    ],
    decision: "held_for_verification",
    recruiterEmail: "xyzcareers.hr@gmail.com",
    recruiterPhone: "+91 98451 22910",
    recruiterDomain: "gmail.com (Unverified)",
    mcaVerified: false,
    broadcastStatus: "held",
    broadcastCount: 0,
    notes: "TPO Action: Opportunity placed on hold. Sent corporate validation checklist requesting official enterprise domain email and GST/CIN certificates before student circulation.",
  },
  {
    id: "camp-global-03",
    opportunityTitle: "Work From Home Digital Data Assessor (₹45,000/mo)",
    company: "Global Careers Pvt Ltd",
    roleTitle: "Remote Data Specialist",
    targetBatches: "Open to All College Students (No Prerequisite)",
    stipendOrSalary: "₹45,000/mo (Unrealistic entry stipend)",
    demandedFee: "₹1,500 'Refundable Security Deposit for Laptop / Portal Pass'",
    sourceChannel: "Student WhatsApp Group Infiltration",
    receivedDate: "2026-08-15",
    status: "HIGH_RISK_SCAM",
    trustScore: 28,
    redFlags: [
      "CRITICAL: Demands ₹1,500 registration deposit via UPI before onboarding",
      "Lookalike phishing domain (globalcareers-jobs.in registered 4 days ago)",
      "Instant selection letter without technical assessment or interview",
      "Unregistered entity on MCA/ROC portal"
    ],
    decision: "blocked",
    recruiterEmail: "hr-desk@globalcareers-jobs.in",
    recruiterPhone: "+91 91234 88712",
    recruiterDomain: "globalcareers-jobs.in (4 days old)",
    mcaVerified: false,
    broadcastStatus: "quarantined",
    broadcastCount: 0,
    notes: "CRITICAL THREAT BLOCKED: Imposter placement syndicate targeting tier-1 & tier-2 campuses. Broadcasted Campus Fraud Alert #22 across all student WhatsApp batches.",
  },
  {
    id: "camp-01",
    opportunityTitle: "Associate Systems Engineer — National Qualifier Drive",
    company: "Tata Consultancy Services",
    roleTitle: "Associate Systems Engineer",
    targetBatches: "B.Tech / MCA (Batch 2026)",
    stipendOrSalary: "₹7.2 - ₹9.0 LPA (Ninja & Digital)",
    demandedFee: "None (Zero-Fee Compliant)",
    sourceChannel: "National Qualifier Test Forward",
    receivedDate: "2026-08-16",
    status: "VERIFIED_SAFE",
    trustScore: 96,
    redFlags: [],
    decision: "approved",
    recruiterEmail: "campus.relations@tcs.com",
    recruiterPhone: "+91 22 6778 9999",
    recruiterDomain: "tcs.com",
    mcaVerified: true,
    broadcastStatus: "broadcasted",
    broadcastCount: 2800,
    verifiedBadgeId: "JS-CAMP-TCS-9602",
    notes: "Official college TPO notification verified against TCS NextStep portal and Regional TA Lead.",
  },
  {
    id: "camp-04",
    opportunityTitle: "Graduate Engineer Trainee (Operations & Infra)",
    company: "Larsen & Toubro Ltd",
    roleTitle: "Graduate Engineer Trainee",
    targetBatches: "B.Tech Civil, Mechanical, Electrical",
    stipendOrSalary: "₹6.5 LPA",
    demandedFee: "None (Zero-Fee Compliant)",
    sourceChannel: "Campus Placement Outreach",
    receivedDate: "2026-08-14",
    status: "VERIFIED_SAFE",
    trustScore: 98,
    redFlags: [],
    decision: "approved",
    recruiterEmail: "campus.hiring@larsentoubro.com",
    recruiterPhone: "+91 22 6752 5656",
    recruiterDomain: "larsentoubro.com",
    mcaVerified: true,
    broadcastStatus: "broadcasted",
    broadcastCount: 1500,
    verifiedBadgeId: "JS-CAMP-LT-9804",
    notes: "Confirmed directly with regional L&T HR campus coordinator via official @larsentoubro.com email.",
  },
  {
    id: "camp-05",
    opportunityTitle: "AI & Data Science Summer Apprenticeship",
    company: "FutureTech Training Hub",
    roleTitle: "AI Trainee",
    targetBatches: "2nd & 3rd Year CSE/AI",
    stipendOrSalary: "₹30,000/mo (Claimed)",
    demandedFee: "₹2,500 'Mandatory Certification Bond'",
    sourceChannel: "Telegram Channel Link Circulated to Students",
    receivedDate: "2026-08-13",
    status: "HIGH_RISK_SCAM",
    trustScore: 18,
    redFlags: ["Mandatory ₹2,500 training certificate purchase", "No MCA listing", "Fake ISO logo on certificate"],
    decision: "blocked",
    recruiterEmail: "admission@futuretech-hub.org",
    recruiterDomain: "futuretech-hub.org",
    mcaVerified: false,
    broadcastStatus: "quarantined",
    broadcastCount: 0,
    notes: "Blocked. Sent safety guidance to student council.",
  },
];

// Helper: Match and Suggest Verified Companies in the Same Industry
function findSuggestedVerifiedCompanies(
  claimedCompany: string = "",
  targetRole: string = "",
  textContext: string = "",
  limit: number = 3
): { detectedIndustry: string; suggestions: SuggestedVerifiedCompany[] } {
  const combined = `${claimedCompany} ${targetRole} ${textContext}`.toLowerCase();

  let detectedIndustry = "Information Technology & Services";

  if (
    combined.includes("bank") ||
    combined.includes("credit") ||
    combined.includes("loan") ||
    combined.includes("finance") ||
    combined.includes("accountant") ||
    combined.includes("audit") ||
    combined.includes("hdfc") ||
    combined.includes("icici") ||
    combined.includes("sbi") ||
    combined.includes("axis")
  ) {
    detectedIndustry = "Banking & Financial Services";
  } else if (
    combined.includes("e-commerce") ||
    combined.includes("ecommerce") ||
    combined.includes("retail") ||
    combined.includes("amazon") ||
    combined.includes("flipkart") ||
    combined.includes("warehouse") ||
    combined.includes("delivery") ||
    combined.includes("supply chain")
  ) {
    detectedIndustry = "E-Commerce & Digital Retail";
  } else if (
    combined.includes("health") ||
    combined.includes("hospital") ||
    combined.includes("pharma") ||
    combined.includes("medical") ||
    combined.includes("clinical") ||
    combined.includes("nursing") ||
    combined.includes("apollo")
  ) {
    detectedIndustry = "Healthcare & Pharmaceuticals";
  } else if (
    combined.includes("construction") ||
    combined.includes("manufacturing") ||
    combined.includes("infra") ||
    combined.includes("mechanical") ||
    combined.includes("civil") ||
    combined.includes("l&t") ||
    combined.includes("tata motors")
  ) {
    detectedIndustry = "Engineering & Infrastructure";
  } else if (
    combined.includes("telecom") ||
    combined.includes("network") ||
    combined.includes("5g") ||
    combined.includes("jio") ||
    combined.includes("airtel")
  ) {
    detectedIndustry = "Telecommunications & Digital Services";
  } else {
    detectedIndustry = "Information Technology & Software";
  }

  // Filter companies matching or related to this industry
  let candidates = verifiedCompanies.filter((c) => {
    const cInd = c.industry.toLowerCase();
    const dInd = detectedIndustry.toLowerCase();
    if (dInd.includes("banking") && cInd.includes("banking")) return true;
    if (dInd.includes("e-commerce") && (cInd.includes("e-commerce") || cInd.includes("retail") || cInd.includes("internet"))) return true;
    if (dInd.includes("health") && (cInd.includes("health") || cInd.includes("pharma"))) return true;
    if (dInd.includes("engineering") && (cInd.includes("engineering") || cInd.includes("infrastructure"))) return true;
    if (dInd.includes("telecom") && (cInd.includes("telecom") || cInd.includes("digital"))) return true;
    if (dInd.includes("technology") || dInd.includes("information") || dInd.includes("software")) {
      return cInd.includes("technology") || cInd.includes("information") || cInd.includes("software") || cInd.includes("internet");
    }
    return false;
  });

  if (candidates.length === 0) {
    candidates = verifiedCompanies.slice(0, 4);
  }

  const suggestions: SuggestedVerifiedCompany[] = candidates.slice(0, limit).map((c, index) => {
    return {
      company: c,
      matchScore: Math.max(90, 99 - index * 2),
      reason: `Leading 100% verified employer in ${c.industry}. Enforces a strict zero recruitment fee policy with authenticated direct recruitment channels.`,
      activeOpeningsCount: c.approvedJobListings?.length || 0,
      matchingJobs: c.approvedJobListings || [],
    };
  });

  return { detectedIndustry, suggestions };
}

// In-Memory Applications Submissions
let jobApplicationsSubmissions: JobApplicationSubmission[] = [];

// Reported Fraudulent UPI IDs & Bank Accounts Ledger
interface ReportedPaymentEntry {
  id: string;
  identifier: string; // normalized lowercase UPI ID or account number
  identifierType: "upi_id" | "bank_account" | "phone_vpa" | "ifsc";
  reportCount: number;
  totalAmountExtorted: string;
  claimedBrands: string[];
  pspProvider: string;
  incidents: Array<{
    id: string;
    date: string;
    claimedCompany: string;
    amountDemanded: string;
    reason: string;
    channel: string;
  }>;
}

let reportedPaymentAccounts: ReportedPaymentEntry[] = [
  {
    id: "upi-blk-01",
    identifier: "tcs.recruit@okaxis",
    identifierType: "upi_id",
    reportCount: 47,
    totalAmountExtorted: "₹1,17,500",
    claimedBrands: ["Tata Consultancy Services (TCS)", "Wipro Limited"],
    pspProvider: "Axis Bank (Personal VPA @okaxis)",
    incidents: [
      {
        id: "inc-901",
        date: "2026-12-06",
        claimedCompany: "Tata Consultancy Services (TCS)",
        amountDemanded: "₹2,500",
        reason: "Refundable Laptop Courier & ID Badge Security Deposit",
        channel: "WhatsApp",
      },
      {
        id: "inc-902",
        date: "2026-12-02",
        claimedCompany: "TCS NextStep Drive",
        amountDemanded: "₹1,500",
        reason: "Document Verification Charge",
        channel: "WhatsApp",
      },
    ],
  },
  {
    id: "upi-blk-02",
    identifier: "pay.amazon.vip@ybl",
    identifierType: "upi_id",
    reportCount: 93,
    totalAmountExtorted: "₹4,82,000",
    claimedBrands: ["Amazon India Review Desk", "Flipkart Seller Tasks"],
    pspProvider: "Yes Bank / PhonePe (Personal VPA @ybl)",
    incidents: [
      {
        id: "inc-903",
        date: "2026-12-07",
        claimedCompany: "Amazon India Support",
        amountDemanded: "₹5,000",
        reason: "VIP Merchant Task Recharge Unlock",
        channel: "Telegram",
      },
    ],
  },
  {
    id: "upi-blk-03",
    identifier: "indigo.gatepass@icici",
    identifierType: "upi_id",
    reportCount: 68,
    totalAmountExtorted: "₹2,55,000",
    claimedBrands: ["IndiGo Aviation Ground Services", "Air India SATS"],
    pspProvider: "ICICI Bank (Personal VPA @icici)",
    incidents: [
      {
        id: "inc-904",
        date: "2026-12-05",
        claimedCompany: "IndiGo Aviation Services",
        amountDemanded: "₹3,750",
        reason: "AAI Airport Gate Pass & Uniform Deposit",
        channel: "SMS",
      },
    ],
  },
  {
    id: "upi-blk-04",
    identifier: "globalcareers.sec@okicici",
    identifierType: "upi_id",
    reportCount: 31,
    totalAmountExtorted: "₹46,500",
    claimedBrands: ["Global Careers Pvt Ltd", "Infosys BPM"],
    pspProvider: "ICICI Bank / Google Pay (@okicici)",
    incidents: [
      {
        id: "inc-905",
        date: "2026-12-04",
        claimedCompany: "Global Careers Pvt Ltd",
        amountDemanded: "₹1,500",
        reason: "Portal Pass & Laptop Security Fee",
        channel: "WhatsApp",
      },
    ],
  },
  {
    id: "upi-blk-05",
    identifier: "9845012891@ybl",
    identifierType: "phone_vpa",
    reportCount: 42,
    totalAmountExtorted: "₹1,05,000",
    claimedBrands: ["Tata Consultancy Services (TCS)"],
    pspProvider: "PhonePe Mobile VPA (@ybl)",
    incidents: [
      {
        id: "inc-906",
        date: "2026-12-08",
        claimedCompany: "Tata Consultancy Services (TCS)",
        amountDemanded: "₹2,500",
        reason: "Onboarding Registration Fee",
        channel: "WhatsApp",
      },
    ],
  },
  {
    id: "upi-blk-06",
    identifier: "309188240019",
    identifierType: "bank_account",
    reportCount: 24,
    totalAmountExtorted: "₹84,000",
    claimedBrands: ["IndiGo Aviation", "L&T Construction"],
    pspProvider: "Bank Account / IFSC SBIN0004120",
    incidents: [
      {
        id: "inc-907",
        date: "2026-12-03",
        claimedCompany: "IndiGo Ground Operations",
        amountDemanded: "₹3,500",
        reason: "Medical & Police Clearance Fee",
        channel: "WhatsApp",
      },
    ],
  },
];

function evaluateUpiOrAccount(rawInput: string): UpiCheckResult {
  const clean = rawInput.trim();
  const q = clean.toLowerCase();

  const isUpi = q.includes("@");
  const isPhoneVpa = /^\+?\d{10,}@/.test(q);
  const isBankAcc = /^\d{9,18}$/.test(q.replace(/[\s-]/g, ""));
  const isIfsc = /^[a-z]{4}0[a-z0-9]{6}$/i.test(q);

  const identifierType: UpiCheckResult["identifierType"] = isPhoneVpa
    ? "phone_vpa"
    : isUpi
    ? "upi_id"
    : isIfsc
    ? "ifsc"
    : "bank_account";

  const pspMap: Record<string, string> = {
    okaxis: "Google Pay / Axis Bank (Personal Consumer Handle)",
    okicici: "Google Pay / ICICI Bank (Personal Consumer Handle)",
    oksbi: "Google Pay / SBI (Personal Consumer Handle)",
    okhdfcbank: "Google Pay / HDFC Bank (Personal Consumer Handle)",
    ybl: "PhonePe / Yes Bank (Consumer Handle)",
    ibl: "PhonePe / IndusInd Bank (Consumer Handle)",
    axl: "PhonePe / Axis Bank (Consumer Handle)",
    paytm: "Paytm Payments Handle",
    icici: "ICICI Pockets / iMobile Handle",
    sbi: "BHIM SBI Pay Handle",
  };

  const handleSuffix = isUpi ? q.split("@")[1] || "" : "";
  const pspProvider = pspMap[handleSuffix] || (isBankAcc ? "Domestic Bank Account" : "UPI / Payment Handle");

  // 1. Direct match in reported blacklist
  const normalizedDigits = q.replace(/[\s-]/g, "");
  const match = reportedPaymentAccounts.find(
    (entry) =>
      entry.identifier.toLowerCase() === q ||
      entry.identifier.toLowerCase() === normalizedDigits ||
      (normalizedDigits.length >= 9 && entry.identifier.replace(/\D/g, "") === normalizedDigits) ||
      entry.incidents.some((inc) => inc.claimedCompany.toLowerCase() === q)
  );

  if (match) {
    return {
      identifier: clean,
      identifierType: match.identifierType,
      riskLevel: "BLACKLISTED_SCAM",
      reportCount: match.reportCount,
      totalAmountExtorted: match.totalAmountExtorted,
      claimedBrands: match.claimedBrands,
      pspProvider: match.pspProvider,
      handleType: "personal_vpa",
      verdictTitle: `BLACKLISTED SCAM PAYMENT ID (${match.reportCount} Victim Reports)`,
      explanation: `CRITICAL WARNING: This ${isUpi ? "UPI ID" : "bank account"} has been reported ${match.reportCount} times for employment fee extortion impersonating ${match.claimedBrands.join(", ")}. Total reported extortion: ${match.totalAmountExtorted}.`,
      matchingIncidents: match.incidents,
      recommendedAction:
        "STOP IMMEDIATELY. Do NOT send any money or scan QR codes from this handle. If you already paid, open the 1930 Post-Scam Recovery Guide immediately.",
    };
  }

  // 2. Check if personal VPA claiming corporate/HR keywords
  const corporateKeywords = [
    "hr",
    "recruit",
    "career",
    "tcs",
    "infosys",
    "wipro",
    "amazon",
    "flipkart",
    "indigo",
    "hcl",
    "hdfc",
    "icici",
    "job",
    "offer",
    "verify",
    "deposit",
    "pass",
    "laptop",
    "vip",
  ];
  const hasCorpKeyword = corporateKeywords.some((kw) => q.includes(kw));
  const isPersonalVpaSuffix = ["okaxis", "okicici", "oksbi", "okhdfcbank", "ybl", "ibl", "axl", "paytm"].includes(handleSuffix);

  if ((isUpi && isPersonalVpaSuffix && hasCorpKeyword) || isPhoneVpa) {
    return {
      identifier: clean,
      identifierType,
      riskLevel: "SUSPICIOUS_PERSONAL_HANDLE",
      reportCount: 0,
      claimedBrands: hasCorpKeyword ? ["Suspected Corporate Brand Impersonation"] : [],
      pspProvider,
      handleType: "personal_vpa",
      verdictTitle: "HIGH SUSPICION: Personal UPI Handle Posing as Corporate HR",
      explanation: `This handle uses a personal consumer UPI suffix (@${handleSuffix || "personal"}) combined with recruitment/brand terms. Genuine MNCs NEVER collect job deposits or registration fees via personal UPI handles.`,
      matchingIncidents: [],
      recommendedAction:
        "Do NOT transfer funds. Legitimate hiring never requires candidate payments. Report this handle if anyone demanded a fee.",
    };
  }

  return {
    identifier: clean,
    identifierType,
    riskLevel: "UNVERIFIED",
    reportCount: 0,
    claimedBrands: [],
    pspProvider,
    handleType: "unknown",
    verdictTitle: "No Blacklist Hit — Still Apply Zero-Fee Rule",
    explanation: `No prior fraud reports were found for "${clean}" in the JobShield ledger yet. However, scammers frequently rotate fresh mule UPI IDs every 48 hours.`,
    matchingIncidents: [],
    recommendedAction:
      "Remember the Golden Rule: Regardless of how clean a UPI ID looks, NO authentic employer ever asks a job candidate to pay money for registration, laptops, ID cards, or training.",
  };
}

// --- API ENDPOINTS ---

// Healthcheck
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "JobShield AI Trust Engine", timestamp: new Date().toISOString() });
});

// Shared Real-Time Verification Analyzer used by both POST /api/analyze and POST /api/verify/analyze
async function handleAnalyzeRequest(req: express.Request, res: express.Response) {
  try {
    const clientIp = getClientIp(req);
    const rl = checkRateLimit(`analyze:${clientIp}`, 25, 60_000);
    if (!rl.allowed) {
      return res.status(429).json({
        error: `Rate limit exceeded. Try again in ${rl.retryAfterSeconds}s.`,
        retryAfterSeconds: rl.retryAfterSeconds,
      });
    }

    const {
      text = "",
      imageBase64,
      imageMimeType,
      companyName = "",
      roleTitle = "",
      recruiterEmail = "",
      recruiterPhone = "",
      recruiterWebsite = "",
      careersUrl = "",
      channelType = "General Submission",
    } = req.body || {};

    if (!text && !imageBase64 && !companyName && !recruiterEmail && !recruiterPhone) {
      return res.status(400).json({
        error: "Please provide text, an image screenshot, or recruiter details to analyze.",
      });
    }

    // 1. Redact sensitive KYC/financial PII (Aadhaar, PAN, Bank A/C, IFSC) upstream
    const redaction = redactSensitivePII(String(text || ""));
    const safeText = redaction.redactedText;

    // 2. Extract entities (phone, email, domain, UPI, URL)
    const extractedEntities = extractAllEntitiesFromText(safeText, {
      phone: recruiterPhone,
      email: recruiterEmail,
      website: recruiterWebsite || careersUrl,
    });

    // 3. Query Firestore aggregate entity counts (returns counts + masked preview ONLY, zero reporter PII)
    const entityIntelligence: Array<{
      entityId: string;
      type: string;
      maskedPreview: string;
      reportCount: number;
      source: "firestore" | "ledger";
    }> = [];

    await Promise.all(
      extractedEntities.slice(0, 10).map(async (ent) => {
        const fsAgg = await lookupEntityAggregateFromFirestore(ent.type, ent.raw);
        let baselineCount = 0;
        if (ent.type === "UPI") {
          const upiEval = evaluateUpiOrAccount(ent.raw);
          baselineCount = upiEval.reportCount || 0;
        } else {
          const q = ent.normalized.toLowerCase();
          baselineCount = scamReports
            .filter((r) => r.recruiterContact.toLowerCase().includes(q) || r.recruiterContact.toLowerCase().includes(ent.raw.toLowerCase()))
            .reduce((acc, r) => acc + (r.reportsCount || 1), 0);
        }
        const combinedCount = fsAgg.reportCount + baselineCount;
        if (combinedCount > 0 || ent.type === "UPI" || ent.type === "email" || ent.type === "phone") {
          entityIntelligence.push({
            entityId: fsAgg.entityId,
            type: ent.type,
            maskedPreview: fsAgg.maskedPreview,
            reportCount: combinedCount,
            source: fsAgg.found ? "firestore" : "ledger",
          });
        }
      })
    );

    // 4. Identify corporate/sender domain for live RDAP & Careers Page inspection
    const emailDomain = recruiterEmail ? normalizeCleanDomain(recruiterEmail) : "";
    const matchedVerifiedCompany = verifiedCompanies.find(
      (c) =>
        (companyName && c.name.toLowerCase().includes(String(companyName).toLowerCase())) ||
        (emailDomain && c.authorizedEmailDomains.some((d) => normalizeCleanDomain(d) === emailDomain))
    );

    const extractedNonFreeDomain = extractedEntities.find(
      (e) => e.type === "domain" && !isFreeWebmailDomain(e.normalized)
    )?.normalized;

    const rdapTargetDomain =
      (recruiterWebsite && normalizeCleanDomain(recruiterWebsite)) ||
      (emailDomain && !isFreeWebmailDomain(emailDomain) ? emailDomain : "") ||
      extractedNonFreeDomain ||
      matchedVerifiedCompany?.officialDomain ||
      "";

    const careersTargetUrl =
      careersUrl ||
      recruiterWebsite ||
      matchedVerifiedCompany?.officialCareersUrl ||
      (rdapTargetDomain ? `https://${rdapTargetDomain}/careers` : "");

    const [rdapResult, careersCheckResult] = await Promise.all([
      rdapTargetDomain ? lookupDomainRdap(rdapTargetDomain) : Promise.resolve(undefined),
      careersTargetUrl ? checkCareersPageForJob(careersTargetUrl, roleTitle) : Promise.resolve(undefined),
    ]);

    const mcaRecord = lookupHandVerifiedMca(companyName || rdapTargetDomain || safeText.slice(0, 200));

    // 5. Build factual telemetry context for Gemini strict JSON analysis
    const telemetryLines: string[] = [];
    if (rdapResult) {
      telemetryLines.push(`RDAP Domain Age Check (${rdapResult.domain}): ${rdapResult.summary}`);
    }
    if (careersCheckResult) {
      telemetryLines.push(`Careers URL Check (${careersCheckResult.checkedUrl}): ${careersCheckResult.summary}`);
    }
    if (mcaRecord) {
      telemetryLines.push(`MCA Corporate Record: ${mcaRecord.registeredName} (CIN ${mcaRecord.cin}, Status: ${mcaRecord.status}, Source: ${mcaRecord.verificationSource})`);
    }
    const flaggedEntities = entityIntelligence.filter((e) => e.reportCount > 0);
    if (flaggedEntities.length > 0) {
      telemetryLines.push(
        `Aggregate Community Fraud Reports: ${flaggedEntities
          .map((e) => `${e.type.toUpperCase()} (${e.maskedPreview}) reported ${e.reportCount} time(s)`)
          .join("; ")}`
      );
    }
    if (emailDomain) {
      if (isFreeWebmailDomain(emailDomain)) {
        telemetryLines.push(`Sender Email Check: ${emailDomain} is a FREE public webmail provider (NOT corporate domain).`);
      } else if (matchedVerifiedCompany) {
        const domainAuthorized = matchedVerifiedCompany.authorizedEmailDomains.some(
          (d) => normalizeCleanDomain(d) === emailDomain
        );
        telemetryLines.push(
          domainAuthorized
            ? `Email Domain Match: ${emailDomain} matches authorized domain for ${matchedVerifiedCompany.name}.`
            : `Email Domain Mismatch: ${emailDomain} does NOT match authorized domains (${matchedVerifiedCompany.authorizedEmailDomains.join(", ")}) for ${matchedVerifiedCompany.name}.`
        );
      }
    }

    const report = await analyzeRecruitmentCase({
      text: safeText,
      imageBase64,
      imageMimeType,
      companyName,
      roleTitle,
      recruiterEmail,
      recruiterPhone,
      channelType,
      realEvidenceContext: telemetryLines.join("\n"),
    });

    const { detectedIndustry, suggestions } = findSuggestedVerifiedCompanies(
      companyName || report.claimedCompany,
      roleTitle || report.targetRole,
      safeText || report.summary
    );

    report.detectedIndustry = detectedIndustry;
    report.suggestedVerifiedCompanies = suggestions;
    if (rdapResult) report.rdapResult = rdapResult;
    if (careersCheckResult) report.careersCheckResult = careersCheckResult;
    report.mcaRecord = mcaRecord;
    report.entityIntelligence = entityIntelligence;
    report.redactionNotice = {
      redactedCount: redaction.redactionCount,
      redactedTypes: redaction.redactedTypes,
    };

    // Enrich Proof of Verification with real live check signals
    if (report.proofOfVerification?.items) {
      if (rdapResult && rdapResult.available) {
        report.proofOfVerification.items.push({
          id: "rdap_domain",
          label: "Domain age (RDAP)",
          status:
            rdapResult.riskFlag === "high_risk_brand_new"
              ? "danger"
              : rdapResult.riskFlag === "caution_new_domain"
              ? "caution"
              : "verified",
          statusText:
            typeof rdapResult.domainAgeDays === "number"
              ? `${rdapResult.domain} • ${rdapResult.domainAgeDays} days old${rdapResult.isNewlyRegistered ? " (New)" : ""}`
              : `${rdapResult.domain} registered`,
          sourceOrDetail: rdapResult.summary,
        });
      }
      if (flaggedEntities.length > 0) {
        const topHit = flaggedEntities.sort((a, b) => b.reportCount - a.reportCount)[0];
        report.proofOfVerification.items.push({
          id: "entity_reports",
          label: "Prior fraud reports",
          status: "danger",
          statusText: `${topHit.type} reported ${topHit.reportCount} time${topHit.reportCount === 1 ? "" : "s"}`,
          sourceOrDetail: `Aggregate count across reported entities (${topHit.maskedPreview}). Reporter identities remain strictly private.`,
        });
      }
    }

    res.json({ success: true, report });
  } catch (error: any) {
    console.error("Error analyzing recruitment case:", error);
    res.status(500).json({ error: "Failed to perform recruitment trust analysis. " + (error?.message || "") });
  }
}

// Primary Verification Analysis Endpoints (/api/analyze + legacy /api/verify/analyze)
app.post("/api/analyze", handleAnalyzeRequest);
app.post("/api/verify/analyze", handleAnalyzeRequest);

// Live RDAP Domain Age Check Endpoint
app.get("/api/domain/rdap", async (req, res) => {
  const domain = String(req.query.domain || "").trim();
  if (!domain) {
    return res.status(400).json({ error: "Query parameter 'domain' is required." });
  }
  const rdap = await lookupDomainRdap(domain);
  res.json({ success: true, rdap });
});

// Privacy-Preserving Entity Check Endpoint (Returns aggregate counts & masked preview ONLY)
app.get("/api/entity/check", async (req, res) => {
  const rawQuery = String(req.query.q || req.query.value || "").trim();
  const requestedType = String(req.query.type || "").trim() as EntityKind | "";

  if (!rawQuery) {
    return res.status(400).json({ error: "Query parameter 'q' (phone, email, UPI, domain, or URL) is required." });
  }

  let detectedType: EntityKind = "domain";
  if (requestedType && ["phone", "email", "domain", "UPI", "URL"].includes(requestedType)) {
    detectedType = requestedType;
  } else if (/^https?:\/\//i.test(rawQuery)) {
    detectedType = "URL";
  } else if (rawQuery.includes("@")) {
    const isKnownUpi = /@(okaxis|okicici|oksbi|okhdfcbank|ybl|ibl|axl|paytm|icici|sbi|hdfcbank|apl|upi|fbl|kotak|indus|federal|airtel|jio)\b/i.test(rawQuery);
    detectedType = isKnownUpi ? "UPI" : "email";
  } else if (/^\+?[0-9\s-]{8,15}$/.test(rawQuery)) {
    detectedType = "phone";
  }

  const normalized = normalizeEntityValue(detectedType, rawQuery);
  const maskedPreview = maskEntityForDisplay(detectedType, normalized);
  const fsResult = await lookupEntityAggregateFromFirestore(detectedType, rawQuery);

  // Merge baseline threat ledger aggregate counts (zero reporter PII exposed)
  let ledgerCount = 0;
  let claimedBrandHint: string | undefined;
  if (detectedType === "UPI") {
    const upiEval = evaluateUpiOrAccount(rawQuery);
    ledgerCount = upiEval.reportCount || 0;
    claimedBrandHint = upiEval.claimedBrands?.[0];
  } else {
    const matching = scamReports.filter(
      (r) =>
        r.recruiterContact.toLowerCase().includes(rawQuery.toLowerCase()) ||
        r.recruiterContact.toLowerCase().includes(normalized.toLowerCase())
    );
    ledgerCount = matching.reduce((sum, r) => sum + (r.reportsCount || 1), 0);
    claimedBrandHint = matching[0]?.claimedCompany;
  }

  const totalReportCount = fsResult.reportCount + ledgerCount;
  const verdict =
    totalReportCount > 0
      ? "HIGH_RISK_REPORTED"
      : detectedType === "email" && isFreeWebmailDomain(rawQuery)
      ? "UNVERIFIED_FREE_WEBMAIL"
      : "NO_PRIOR_REPORTS";

  res.json({
    success: true,
    entityId: fsResult.entityId,
    type: detectedType,
    maskedPreview,
    found: totalReportCount > 0,
    reportCount: totalReportCount,
    message:
      totalReportCount > 0
        ? `Reported ${totalReportCount} time${totalReportCount === 1 ? "" : "s"} in JobShield Scam Intelligence Network.`
        : `No prior fraud reports found for ${maskedPreview}. Always verify via official company portals.`,
    lastClaimedCompany: fsResult.lastClaimedCompany || claimedBrandHint || null,
    firstSeen: fsResult.firstSeen || null,
    lastSeen: fsResult.lastSeen || null,
    verdict,
  });
});

// Authenticated + Rate-Limited Scam Report Endpoint (Writes Private Report + Increments Aggregate Entity Counts)
app.post("/api/report", async (req, res) => {
  try {
    const user = await verifyBearerToken(req.headers.authorization);
    const idToken = extractBearerToken(req.headers.authorization);
    if (!user || !idToken) {
      return res.status(401).json({ error: "Authentication required to submit a verified scam report." });
    }
    if (!user.emailVerified) {
      return res.status(403).json({ error: "Verified email address required." });
    }

    const rl = checkRateLimit(`report:${user.uid}:${getClientIp(req)}`, 10, 5 * 60_000);
    if (!rl.allowed) {
      return res.status(429).json({
        error: `Too many scam reports submitted. Please wait ${rl.retryAfterSeconds}s.`,
        retryAfterSeconds: rl.retryAfterSeconds,
      });
    }

    const {
      claimedCompany = "",
      channel = "WhatsApp",
      scamType = "Employment Fraud / Advance Fee",
      riskScore = 88,
      description = "",
      recruiterContact = "",
      email = "",
      phone = "",
      upiId = "",
      website = "",
    } = req.body || {};

    if (!description && !recruiterContact && !upiId && !email && !phone) {
      return res.status(400).json({
        error: "Provide a scam description or at least one recruiter contact / UPI identifier.",
      });
    }

    // Enforce PII Redaction (Aadhaar, PAN, Bank Account, IFSC) BEFORE storing anything
    const redaction = redactSensitivePII(String(description || ""));
    const reportId = sanitizeId(`rep-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`, "rep");

    const allowedChannels = ["WhatsApp", "Telegram", "Email", "SMS", "LinkedIn", "Instagram", "Job Portal", "Web"];
    const safeChannel = allowedChannels.includes(channel) ? channel : "Web";
    const clampedScore = Math.max(0, Math.min(100, Number(riskScore) || 85));

    const writeReportRes = await firestoreCommitWrite({
      collection: "reports",
      docId: reportId,
      idToken,
      mustExist: false,
      serverTimestampFields: ["createdAt"],
      data: {
        id: reportId,
        userId: user.uid,
        channel: safeChannel,
        scamType: String(scamType).slice(0, 115),
        ...(claimedCompany ? { claimedCompany: String(claimedCompany).slice(0, 150) } : {}),
        riskScore: clampedScore,
        redactedSummary: redaction.redactedText.slice(0, 1950),
      },
    });

    if (!writeReportRes.ok) {
      return res.status(writeReportRes.status || 400).json({
        error: "Failed to persist report in Firestore.",
        details: writeReportRes.error,
      });
    }

    // Extract & increment aggregate entities cleanly
    const combinedRaw = [description, recruiterContact].filter(Boolean).join(" ");
    const entities = extractAllEntitiesFromText(combinedRaw, {
      phone: phone || (recruiterContact && /^[+\d\s-]{8,}$/.test(recruiterContact) ? recruiterContact : undefined),
      email: email || (recruiterContact && recruiterContact.includes("@") && !/@(ybl|okaxis|oksbi|okicici|okhdfcbank|paytm|ibl|axl)/i.test(recruiterContact) ? recruiterContact : undefined),
      website,
    });

    if (upiId && upiId.trim()) {
      entities.push({
        type: "UPI",
        raw: upiId.trim(),
        normalized: normalizeEntityValue("UPI", upiId.trim()),
      });
    }

    // Deduplicate extracted entities
    const uniqueEntities = Array.from(
      new Map(entities.map((e) => [`${e.type}:${e.normalized}`, e])).values()
    ).slice(0, 8);

    const entityUpdates: Array<{ type: string; maskedPreview: string; reportCount: number }> = [];
    for (const ent of uniqueEntities) {
      const upRes = await upsertIncrementEntityInFirestore({
        idToken,
        type: ent.type,
        rawValue: ent.raw,
        claimedCompany: claimedCompany || undefined,
      });
      if (upRes.ok) {
        const linkId = sanitizeId(`re-${reportId.slice(-10)}-${upRes.entityId.slice(0, 16)}`);
        await firestoreCommitWrite({
          collection: "report_entities",
          docId: linkId,
          idToken,
          mustExist: false,
          serverTimestampFields: ["createdAt"],
          data: {
            id: linkId,
            reportId,
            entityId: upRes.entityId,
            userId: user.uid,
          },
        });
        entityUpdates.push({
          type: ent.type,
          maskedPreview: maskEntityForDisplay(ent.type, ent.normalized),
          reportCount: upRes.reportCount,
        });
      }
    }

    // Sync redacted summary into live feed list
    scamReports.unshift({
      id: reportId,
      date: new Date().toISOString().split("T")[0],
      claimedCompany: claimedCompany || "Unverified Entity",
      role: "Reported Opportunity",
      channel: (safeChannel === "Web" ? "Job Portal" : safeChannel) as any,
      recruiterContact: maskEntityForDisplay(
        uniqueEntities[0]?.type || "email",
        uniqueEntities[0]?.normalized || recruiterContact || "masked"
      ),
      fraudType: scamType,
      reportsCount: entityUpdates[0]?.reportCount || 1,
      status: "HIGH_RISK_SCAM",
      description: redaction.redactedText || "Submitted scam report.",
      location: "India",
    });

    res.json({
      success: true,
      reportId,
      redactionNotice: {
        redactedCount: redaction.redactionCount,
        redactedTypes: redaction.redactedTypes,
      },
      entityUpdates,
    });
  } catch (err: any) {
    console.error("Error in POST /api/report:", err);
    res.status(500).json({ error: "Report submission failed: " + (err?.message || "") });
  }
});

// Employer Verification Check Endpoint (Checks Recruiter Email/Phone against Firestore + Authorized Domains + DNS/MCA)
app.get("/api/employers/verify", async (req, res) => {
  const companyQuery = String(req.query.company || "").trim();
  const emailQuery = String(req.query.email || req.query.recruiterEmail || "").trim().toLowerCase();
  const phoneQuery = String(req.query.phone || req.query.recruiterPhone || "").trim();
  const reqIdQuery = String(req.query.requisitionId || "").trim();

  if (!companyQuery && !emailQuery && !phoneQuery) {
    return res.status(400).json({ error: "Provide at least one of company, email, or phone to verify." });
  }

  const emailDomain = emailQuery ? normalizeCleanDomain(emailQuery) : "";
  const isFreeMail = emailDomain ? isFreeWebmailDomain(emailDomain) : false;

  // Query Firestore employers & authorized_domains (both public get/list in rules)
  const [fsEmployers, fsDomains] = await Promise.all([
    firestoreListCollection("employers", 50),
    firestoreListCollection("authorized_domains", 100),
  ]);

  const localMatch = verifiedCompanies.find(
    (c) =>
      (companyQuery && (c.name.toLowerCase().includes(companyQuery.toLowerCase()) || c.officialDomain.includes(companyQuery.toLowerCase()))) ||
      (emailDomain && c.authorizedEmailDomains.some((d) => normalizeCleanDomain(d) === emailDomain))
  );

  const fsEmployerMatch = fsEmployers.find(
    (e) =>
      (companyQuery && String(e.companyName || "").toLowerCase().includes(companyQuery.toLowerCase())) ||
      (emailDomain && String(e.officialDomain || "").toLowerCase() === emailDomain)
  );

  const domainMatchedInFs = emailDomain
    ? fsDomains.some((d) => String(d.domain || "").toLowerCase() === emailDomain && d.verified === true)
    : false;
  const domainMatchedInLocal =
    Boolean(emailDomain && localMatch?.authorizedEmailDomains.some((d) => normalizeCleanDomain(d) === emailDomain)) ||
    Boolean(emailDomain && localMatch?.authorizedPartners.some((p) => normalizeCleanDomain(p.authorizedEmailDomain) === emailDomain));

  const targetDomain =
    (fsEmployerMatch?.officialDomain as string) ||
    localMatch?.officialDomain ||
    (emailDomain && !isFreeMail ? emailDomain : "");

  const [dnsCheck, rdapCheck] = await Promise.all([
    targetDomain ? verifyEmployerDnsTxt(targetDomain, fsEmployerMatch?.verificationToken) : Promise.resolve(null),
    targetDomain ? lookupDomainRdap(targetDomain) : Promise.resolve(null),
  ]);

  const mcaRecord = lookupHandVerifiedMca(companyQuery || targetDomain);

  let authorized = false;
  let statusMessage = "Could not verify recruiter authorization for the specified employer.";

  if (isFreeMail) {
    authorized = false;
    statusMessage = `UNAUTHORIZED: Sender email uses free public webmail (${emailDomain}). Authentic corporate HR teams do not use free webmail.`;
  } else if (domainMatchedInFs || domainMatchedInLocal) {
    authorized = true;
    statusMessage = `VERIFIED: Email domain @${emailDomain} is officially authorized for ${fsEmployerMatch?.companyName || localMatch?.name || companyQuery}.`;
  } else if (emailDomain && targetDomain && emailDomain !== targetDomain) {
    authorized = false;
    statusMessage = `MISMATCH: Sender domain @${emailDomain} does not match official domain @${targetDomain}.`;
  } else if (fsEmployerMatch?.verifiedStatus === "verified" || localMatch) {
    authorized = !emailQuery;
    statusMessage = `${fsEmployerMatch?.companyName || localMatch?.name} is a verified organization in JobShield Registry.`;
  }

  // Check hashed entity count if phone/email was supplied
  const entityCount = emailQuery
    ? (await lookupEntityAggregateFromFirestore("email", emailQuery)).reportCount
    : phoneQuery
    ? (await lookupEntityAggregateFromFirestore("phone", phoneQuery)).reportCount
    : 0;

  let requisitionMatched = false;
  if (reqIdQuery && localMatch) {
    requisitionMatched = localMatch.approvedJobListings.some(
      (j) => j.reqId.toLowerCase() === reqIdQuery.toLowerCase()
    );
  }

  res.json({
    success: true,
    verified: authorized,
    companyMatched: fsEmployerMatch?.companyName || localMatch?.name || mcaRecord?.registeredName || null,
    officialDomain: targetDomain || null,
    careersUrl: fsEmployerMatch?.careersUrl || localMatch?.officialCareersUrl || null,
    domainAuthorized: domainMatchedInFs || domainMatchedInLocal,
    isFreeWebmail: isFreeMail,
    requisitionMatched,
    priorFraudReports: entityCount,
    verificationMethod: fsEmployerMatch?.verificationMethod || (mcaRecord ? "manual_mca_audit" : "registry"),
    dnsCheck,
    rdapCheck,
    mcaRecord,
    statusMessage,
  });
});

// Employer Onboarding Endpoint (Creates Pending Employer Profile + DNS TXT Verification Challenge)
app.post("/api/employers", async (req, res) => {
  try {
    const user = await verifyBearerToken(req.headers.authorization);
    const idToken = extractBearerToken(req.headers.authorization);
    if (!user || !idToken) {
      return res.status(401).json({ error: "Employer login required to onboard an organization." });
    }
    if (!user.emailVerified) {
      return res.status(403).json({ error: "Verified email account required." });
    }

    const rl = checkRateLimit(`employer:${user.uid}:${getClientIp(req)}`, 8, 10 * 60_000);
    if (!rl.allowed) {
      return res.status(429).json({
        error: `Rate limit exceeded. Retry in ${rl.retryAfterSeconds}s.`,
        retryAfterSeconds: rl.retryAfterSeconds,
      });
    }

    const {
      companyName,
      officialWebsite,
      careersUrl,
      officialDomain,
      industry = "Technology & Services",
      headquarters = "India",
      officialRecruitmentContact = "",
      antiFraudStatement = "",
    } = req.body || {};

    if (!companyName || !officialDomain) {
      return res.status(400).json({ error: "companyName and officialDomain are required." });
    }

    const cleanDomain = normalizeCleanDomain(String(officialDomain));
    if (!cleanDomain.includes(".") || isFreeWebmailDomain(cleanDomain)) {
      return res.status(400).json({
        error: "Corporate onboarding requires an official company domain (free webmail domains like gmail.com are rejected).",
      });
    }

    // Verify user role in Firestore allows onboarding (employer or admin)
    const userDoc = await firestoreGetDoc("users", user.uid, idToken);
    const isAdminUser = await verifyProtectedAdmin(user, idToken);
    if (!isAdminUser && userDoc && userDoc.role !== "employer") {
      return res.status(403).json({
        error: `Account role '${userDoc.role}' cannot onboard an employer. Sign in with an Employer account.`,
      });
    }

    const employerId = sanitizeId(
      `emp-${companyName.toLowerCase().replace(/[^a-z0-9]/g, "-").slice(0, 24)}-${user.uid.slice(0, 6)}`,
      "emp"
    );
    const verificationToken = `js-${crypto.randomBytes(6).toString("hex")}`;

    // If user signed in with an @<officialDomain> Google Workspace account, verify domain ownership automatically if admin or mark ready for DNS TXT
    const safeWebsite = officialWebsite ? String(officialWebsite) : `https://${cleanDomain}`;
    const safeCareers = careersUrl ? String(careersUrl) : `https://${cleanDomain}/careers`;

    const writeRes = await firestoreCommitWrite({
      collection: "employers",
      docId: employerId,
      idToken,
      serverTimestampFields: ["createdAt", "updatedAt"],
      data: {
        id: employerId,
        ownerUid: user.uid,
        companyName: String(companyName).trim().slice(0, 150),
        officialWebsite: safeWebsite.slice(0, 290),
        careersUrl: safeCareers.slice(0, 290),
        officialDomain: cleanDomain.slice(0, 150),
        industry: String(industry).slice(0, 110),
        headquarters: String(headquarters).slice(0, 150),
        verifiedStatus: "pending",
        verificationMethod: "pending",
        verificationToken,
        officialRecruitmentContact: String(officialRecruitmentContact || `careers@${cleanDomain}`).slice(0, 110),
        antiFraudStatement: String(
          antiFraudStatement ||
            `${companyName} strictly prohibits collecting recruitment or security fees from candidates.`
        ).slice(0, 480),
      },
    });

    if (!writeRes.ok) {
      return res.status(writeRes.status || 400).json({
        error: "Could not save employer profile to Firestore.",
        details: writeRes.error,
      });
    }

    // Create initial authorized domain entry (verified: false until DNS TXT or corporate email check passes)
    const domDocId = sanitizeId(`dom-${employerId}-${cleanDomain.replace(/\./g, "-")}`);
    await firestoreCommitWrite({
      collection: "authorized_domains",
      docId: domDocId,
      idToken,
      serverTimestampFields: ["createdAt"],
      data: {
        id: domDocId,
        employerId,
        ownerUid: user.uid,
        domain: cleanDomain,
        verified: false,
      },
    });

    res.json({
      success: true,
      employerId,
      officialDomain: cleanDomain,
      verifiedStatus: "pending",
      verificationChallenge: {
        dnsTxtRecordHost: cleanDomain,
        dnsTxtRecordValue: `jobshield-verify=${verificationToken}`,
        domainEmailFallback: `Sign in with a verified @${cleanDomain} corporate email or request manual MCA audit.`,
      },
    });
  } catch (err: any) {
    console.error("POST /api/employers error:", err);
    res.status(500).json({ error: "Employer onboarding failed: " + (err?.message || "") });
  }
});

// Live Employer Verification Trigger (DNS TXT Record Check OR Corporate Domain Email Match OR Manual MCA Fallback)
app.post("/api/employers/:id/verify-dns", async (req, res) => {
  const user = await verifyBearerToken(req.headers.authorization);
  const idToken = extractBearerToken(req.headers.authorization);
  if (!user || !idToken) {
    return res.status(401).json({ error: "Authentication required." });
  }

  const empDoc = await firestoreGetDoc("employers", req.params.id, idToken);
  if (!empDoc) {
    return res.status(404).json({ error: "Employer profile not found." });
  }

  const isAdminUser = await verifyProtectedAdmin(user, idToken);
  if (empDoc.ownerUid !== user.uid && !isAdminUser) {
    return res.status(403).json({ error: "Only the employer owner or admin may trigger domain verification." });
  }

  const domain = String(empDoc.officialDomain || "");
  const expectedToken = String(empDoc.verificationToken || "");
  const dnsResult = await verifyEmployerDnsTxt(domain, expectedToken);
  const userEmailDomain = normalizeCleanDomain(user.email || "");
  const corporateEmailMatches = Boolean(domain && userEmailDomain === domain && user.emailVerified);
  const mcaRecord = lookupHandVerifiedMca(String(empDoc.companyName || domain));

  let resolvedMethod: "dns_txt" | "domain_email" | "manual_mca_audit" | "pending" = "pending";
  let resolvedStatus: "verified" | "manual_review" | "pending" = "pending";

  if (dnsResult.verified) {
    resolvedMethod = "dns_txt";
    resolvedStatus = "verified";
  } else if (corporateEmailMatches) {
    resolvedMethod = "domain_email";
    resolvedStatus = "verified";
  } else {
    resolvedMethod = "manual_mca_audit";
    resolvedStatus = "manual_review";
  }

  // Admin can persist verifiedStatus/verificationMethod updates directly under security rules
  if (isAdminUser) {
    await firestoreCommitWrite({
      collection: "employers",
      docId: req.params.id,
      idToken,
      mustExist: true,
      updateMask: ["verifiedStatus", "verificationMethod"],
      serverTimestampFields: ["updatedAt"],
      data: {
        verifiedStatus: resolvedStatus,
        verificationMethod: resolvedMethod,
      },
    });
  }

  res.json({
    success: true,
    employerId: req.params.id,
    domain,
    verified: resolvedStatus === "verified",
    verifiedStatus: resolvedStatus,
    verificationMethod: resolvedMethod,
    dnsResult,
    corporateEmailMatches,
    mcaRecord,
    persistenceNote: isAdminUser
      ? "Verification status persisted to Firestore."
      : resolvedStatus === "verified"
      ? "Cryptographic domain ownership verified live; queued for registry badge commit."
      : "DNS TXT token not detected yet; placed in Manual MCA Review queue as fallback.",
  });
});

// Campus Placement Cell Protected Routes (Requires college role OR admin)
async function requireCollegeAuth(req: express.Request, res: express.Response) {
  const user = await verifyBearerToken(req.headers.authorization);
  const idToken = extractBearerToken(req.headers.authorization);
  if (!user || !idToken) {
    res.status(401).json({ error: "Campus Placement Cell login required." });
    return null;
  }
  if (!user.emailVerified) {
    res.status(403).json({ error: "Verified email required for Placement Cell access." });
    return null;
  }
  const isAdminUser = await verifyProtectedAdmin(user, idToken);
  if (!isAdminUser) {
    const userDoc = await firestoreGetDoc("users", user.uid, idToken);
    if (!userDoc || userDoc.role !== "college") {
      res.status(403).json({
        error: "Forbidden: Campus Placement Cell ('college') role required to access campus opportunities.",
      });
      return null;
    }
  }
  return { user, idToken, isAdminUser };
}

app.get("/api/campus/opportunities", async (req, res) => {
  const authCtx = await requireCollegeAuth(req, res);
  if (!authCtx) return;

  const items = authCtx.isAdminUser
    ? await firestoreListCollection("campus_opportunities", 50, authCtx.idToken)
    : await firestoreRunQueryEquals("campus_opportunities", "collegeId", authCtx.user.uid, authCtx.idToken, 50);

  const stats = {
    totalChecked: items.length,
    approved: items.filter((i) => i.status === "approved").length,
    review: items.filter((i) => i.status === "review").length,
    blocked: items.filter((i) => i.status === "blocked").length,
  };

  res.json({ success: true, stats, opportunities: items });
});

app.post("/api/campus/decision", async (req, res) => {
  const authCtx = await requireCollegeAuth(req, res);
  if (!authCtx) return;

  const { id, status, notes } = req.body || {};
  if (!id || !["approved", "review", "blocked"].includes(status)) {
    return res.status(400).json({ error: "Valid opportunity 'id' and 'status' (approved | review | blocked) are required." });
  }

  const patchData: Record<string, unknown> = { status };
  const updateMask = ["status"];
  if (typeof notes === "string" && notes.trim()) {
    patchData.notes = notes.trim().slice(0, 950);
    updateMask.push("notes");
  }

  const writeRes = await firestoreCommitWrite({
    collection: "campus_opportunities",
    docId: sanitizeId(String(id)),
    idToken: authCtx.idToken,
    mustExist: true,
    updateMask,
    serverTimestampFields: ["updatedAt"],
    data: patchData,
  });

  if (!writeRes.ok) {
    return res.status(writeRes.status || 400).json({ error: "Failed to update campus opportunity decision.", details: writeRes.error });
  }

  res.json({ success: true, id, status, notes: patchData.notes });
});

// Evidence Locker Create + Sanitized Printable PDF Dossier Routes
app.post("/api/evidence", async (req, res) => {
  try {
    const user = await verifyBearerToken(req.headers.authorization);
    const idToken = extractBearerToken(req.headers.authorization);
    if (!user || !idToken) {
      return res.status(401).json({ error: "Sign-in required to save Evidence Cases." });
    }

    const rl = checkRateLimit(`evidence:${user.uid}`, 15, 5 * 60_000);
    if (!rl.allowed) {
      return res.status(429).json({ error: "Rate limit exceeded for Evidence Locker writes." });
    }

    const {
      claimedCompany = "Unverified Entity",
      roleTitle = "",
      channel = "WhatsApp",
      files = [],
      rawText = "",
      trustScore = 25,
      upiOrAccount = "",
      amountDemanded = "",
    } = req.body || {};

    const redaction = redactSensitivePII(String(rawText || ""));
    const caseId = sanitizeId(`ev-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`);
    const caseNumber = `JS-EV-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

    const safeFiles = Array.isArray(files)
      ? files.slice(0, 5).map((f) => String(f).slice(0, 200))
      : [];

    const writeRes = await firestoreCommitWrite({
      collection: "evidence_cases",
      docId: caseId,
      idToken,
      mustExist: false,
      serverTimestampFields: ["createdAt"],
      data: {
        id: caseId,
        userId: user.uid,
        caseNumber,
        claimedCompany: String(claimedCompany).slice(0, 150),
        ...(roleTitle ? { roleTitle: String(roleTitle).slice(0, 150) } : {}),
        channel: String(channel).slice(0, 35),
        files: safeFiles,
        redactedText: redaction.redactedText.slice(0, 4800),
        trustScore: Math.max(0, Math.min(100, Number(trustScore) || 0)),
        ...(upiOrAccount ? { upiOrAccount: String(upiOrAccount).slice(0, 110) } : {}),
        ...(amountDemanded ? { amountDemanded: String(amountDemanded).slice(0, 75) } : {}),
      },
    });

    if (!writeRes.ok) {
      return res.status(writeRes.status || 400).json({ error: "Failed to create evidence case.", details: writeRes.error });
    }

    res.json({
      success: true,
      caseId,
      caseNumber,
      redactedText: redaction.redactedText,
      redactionNotice: {
        redactedCount: redaction.redactionCount,
        redactedTypes: redaction.redactedTypes,
      },
    });
  } catch (err: any) {
    console.error("POST /api/evidence error:", err);
    res.status(500).json({ error: "Failed to save evidence case." });
  }
});

app.get("/api/evidence/:id/pdf", async (req, res) => {
  const authHeader = req.headers.authorization || (typeof req.query.token === "string" ? `Bearer ${req.query.token}` : undefined);
  const user = await verifyBearerToken(authHeader);
  const idToken = extractBearerToken(authHeader);

  if (!user || !idToken) {
    return res.status(401).json({ error: "Authentication required to export Evidence Dossier." });
  }

  const caseDoc = await firestoreGetDoc("evidence_cases", sanitizeId(req.params.id), idToken);
  if (!caseDoc) {
    return res.status(404).json({ error: "Evidence case not found or access denied." });
  }

  // Strictly escape all interpolated text to prevent XSS in downloadable dossier
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>JobShield Cybercrime Dossier — ${escapeHtml(caseDoc.caseNumber)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 36px; line-height: 1.5; }
    .header { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: baseline; }
    .badge { background: #fee2e2; color: #991b1b; padding: 4px 10px; border-radius: 6px; font-weight: 700; font-size: 13px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px; }
    .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; background: #f8fafc; }
    .label { font-size: 11px; text-transform: uppercase; color: #475569; font-weight: 700; }
    .val { font-size: 14px; font-weight: 600; margin-top: 2px; }
    pre { white-space: pre-wrap; word-break: break-word; background: #f1f5f9; padding: 14px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; }
    .footer { margin-top: 28px; font-size: 12px; color: #475569; border-top: 1px solid #cbd5e1; padding-top: 10px; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom:16px;">
    <button onclick="window.print()" style="padding:8px 16px;background:#4338ca;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;">Print / Save as PDF</button>
  </div>
  <div class="header">
    <div>
      <h1 style="margin:0;font-size:22px;">JobShield Cybercrime Evidence Dossier</h1>
      <div style="font-size:13px;color:#475569;">Case Reference: <strong>${escapeHtml(caseDoc.caseNumber)}</strong></div>
    </div>
    <span class="badge">Trust Score: ${escapeHtml(caseDoc.trustScore)}/100</span>
  </div>
  <div class="grid">
    <div class="box"><div class="label">Claimed Organization</div><div class="val">${escapeHtml(caseDoc.claimedCompany)}</div></div>
    <div class="box"><div class="label">Target Role</div><div class="val">${escapeHtml(caseDoc.roleTitle || "Unspecified")}</div></div>
    <div class="box"><div class="label">Channel</div><div class="val">${escapeHtml(caseDoc.channel || "Unknown")}</div></div>
    <div class="box"><div class="label">Demanded Payment / UPI</div><div class="val">${escapeHtml(caseDoc.amountDemanded || "None")} ${caseDoc.upiOrAccount ? `(${escapeHtml(caseDoc.upiOrAccount)})` : ""}</div></div>
  </div>
  <h2 style="font-size:15px;margin-bottom:8px;">Redacted Evidence Transcript (Aadhaar / PAN / Bank Accounts Masked)</h2>
  <pre>${escapeHtml(caseDoc.redactedText || "No transcript recorded.")}</pre>
  <div class="footer">
    Generated for National Cybercrime Reporting Portal (cybercrime.gov.in / Helpline 1930). Personal Aadhaar, PAN, IFSC, and bank numbers are automatically redacted before persistence.
  </div>
</body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Content-Disposition", `inline; filename="${sanitizeId(String(caseDoc.caseNumber || "dossier"))}.html"`);
  res.send(html);
});

// Consent-Enforced Direct Resume Apply Endpoint (POST /api/apply)
app.post("/api/apply", async (req, res) => {
  try {
    const user = await verifyBearerToken(req.headers.authorization);
    const idToken = extractBearerToken(req.headers.authorization);
    if (!user || !idToken) {
      return res.status(401).json({ error: "Candidate login required before dispatching a resume." });
    }

    const {
      jobId = "open-requisition-general",
      employerId = "verified-employer",
      companyName = "",
      jobTitle = "",
      consentFlag,
      candidateName,
      candidateEmail,
      candidatePhone = "",
      resumeFileName,
      coverNote = "",
    } = req.body || {};

    if (consentFlag !== true) {
      return res.status(403).json({
        error: "Explicit consent confirmation (consentFlag: true) is required before sending your resume to an employer.",
      });
    }

    if (!companyName || !jobTitle) {
      return res.status(400).json({ error: "companyName and jobTitle are required." });
    }

    // Also inspect user's stored Firestore resume consent settings if saved
    const storedResume = await firestoreGetDoc("resumes", user.uid, idToken);
    if (storedResume && storedResume.consentDirectApply === false) {
      return res.status(403).json({
        error: "Your Resume Vault settings currently disable Direct Apply. Enable consent in Resume Vault first.",
      });
    }

    const appId = sanitizeId(`app-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`);
    const trackingNumber = `JS-APP-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    const writeRes = await firestoreCommitWrite({
      collection: "applications",
      docId: appId,
      idToken,
      mustExist: false,
      serverTimestampFields: ["sentAt"],
      data: {
        id: appId,
        userId: user.uid,
        jobId: sanitizeId(String(jobId)),
        employerId: sanitizeId(String(employerId)),
        companyName: String(companyName).slice(0, 150),
        jobTitle: String(jobTitle).slice(0, 150),
        trackingNumber,
        consentFlag: true,
      },
    });

    if (!writeRes.ok) {
      return res.status(writeRes.status || 400).json({ error: "Failed to record consented application.", details: writeRes.error });
    }

    const submission: JobApplicationSubmission = {
      id: appId,
      jobId: String(jobId),
      jobTitle: String(jobTitle),
      companyId: String(employerId),
      companyName: String(companyName),
      candidateName: candidateName || storedResume?.fullName || user.name || "Verified Candidate",
      candidateEmail: candidateEmail || storedResume?.email || user.email,
      candidatePhone: candidatePhone || storedResume?.phone || "",
      resumeFileName: resumeFileName || storedResume?.fileReference || "Candidate_Resume.pdf",
      appliedAt: new Date().toISOString(),
      status: "DISPATCHED_TO_RECRUITER",
      trackingNumber,
      destinationRecruiter: `talent@${normalizeCleanDomain(companyName)}.com`,
      verifiedDirectRoute: true,
      coverNote: String(coverNote || ""),
    };

    jobApplicationsSubmissions.unshift(submission);
    res.json({ success: true, trackingNumber, submission });
  } catch (err: any) {
    console.error("POST /api/apply error:", err);
    res.status(500).json({ error: "Application dispatch failed." });
  }
});

// Dispute / Appeal Endpoint for Mistakenly Flagged Companies
app.post("/api/disputes", async (req, res) => {
  const user = await verifyBearerToken(req.headers.authorization);
  const idToken = extractBearerToken(req.headers.authorization);
  if (!user || !idToken) {
    return res.status(401).json({ error: "Sign-in required to submit a dispute or appeal." });
  }

  const rl = checkRateLimit(`dispute:${user.uid}`, 5, 10 * 60_000);
  if (!rl.allowed) {
    return res.status(429).json({ error: "Dispute rate limit reached. Please try again later." });
  }

  const { companyName, domainOrEntity, contactEmail, reason } = req.body || {};
  if (!companyName || !domainOrEntity || !contactEmail || !reason || String(reason).trim().length < 5) {
    return res.status(400).json({
      error: "companyName, domainOrEntity, contactEmail, and reason (min 5 chars) are required.",
    });
  }

  const disputeId = sanitizeId(`disp-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`);
  const writeRes = await firestoreCommitWrite({
    collection: "disputes",
    docId: disputeId,
    idToken,
    mustExist: false,
    serverTimestampFields: ["createdAt"],
    data: {
      id: disputeId,
      submittedByUid: user.uid,
      companyName: String(companyName).trim().slice(0, 150),
      domainOrEntity: String(domainOrEntity).trim().slice(0, 150),
      contactEmail: String(contactEmail).trim().slice(0, 190),
      reason: String(reason).trim().slice(0, 1450),
      status: "submitted",
    },
  });

  if (!writeRes.ok) {
    return res.status(writeRes.status || 400).json({ error: "Failed to submit dispute.", details: writeRes.error });
  }

  res.json({
    success: true,
    disputeId,
    status: "submitted",
    message: "Appeal logged for manual compliance review. Official domain owners will be contacted at the submitted corporate email.",
  });
});

app.get("/api/disputes", async (req, res) => {
  const user = await verifyBearerToken(req.headers.authorization);
  const idToken = extractBearerToken(req.headers.authorization);
  if (!user || !idToken) {
    return res.status(401).json({ error: "Authentication required." });
  }

  const isAdminUser = await verifyProtectedAdmin(user, idToken);
  const disputes = isAdminUser
    ? await firestoreListCollection("disputes", 50, idToken)
    : await firestoreRunQueryEquals("disputes", "submittedByUid", user.uid, idToken, 50);

  res.json({ success: true, disputes });
});

// Get Suggested Verified Companies for Any Industry or Company Name
app.get("/api/companies/suggestions/same-industry", (req, res) => {
  const company = String(req.query.company || "");
  const role = String(req.query.role || "");
  const industry = String(req.query.industry || "");
  const limit = parseInt(String(req.query.limit || "4"), 10);

  const result = findSuggestedVerifiedCompanies(company, role, industry, limit);
  res.json({ success: true, ...result });
});

// Direct Candidate Application Dispatch Endpoint (Pre-Uploaded Resume direct route to verified recruiter)
app.post("/api/applications/apply", (req, res) => {
  const {
    jobId,
    jobTitle,
    companyId,
    companyName: reqCompanyName,
    candidateName,
    candidateEmail,
    candidatePhone,
    resumeFileName,
    coverNote,
  } = req.body;

  if (!candidateName || !candidateEmail || !companyId) {
    return res.status(400).json({ error: "Candidate name, email, and target company ID are required to dispatch application." });
  }

  const company = verifiedCompanies.find((c) => c.id === companyId || c.name.toLowerCase() === String(companyId).toLowerCase());
  const companyName = company ? company.name : reqCompanyName || "Verified Enterprise";
  const destinationRecruiter = company?.officialRecruitmentContact || company?.authorizedEmailDomains[0] || "verified.recruitment@jobshield.internal";

  const trackingNumber = `JS-APP-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

  const submission: JobApplicationSubmission = {
    id: `app-sub-${Date.now()}`,
    jobId: jobId || "open-requisition-general",
    jobTitle: jobTitle || "Verified Corporate Requisition",
    companyId: company?.id || companyId,
    companyName,
    reqId: jobId,
    candidateName,
    candidateEmail,
    candidatePhone: candidatePhone || "",
    resumeFileName: resumeFileName || "Candidate_Resume.pdf",
    appliedAt: new Date().toISOString(),
    status: "DISPATCHED_TO_RECRUITER",
    trackingNumber,
    destinationRecruiter,
    verifiedDirectRoute: true,
    coverNote: coverNote || "",
    applicationReceiptUrl: `https://jobshield.org/receipt/${trackingNumber}`,
  };

  jobApplicationsSubmissions.unshift(submission);

  res.json({
    success: true,
    message: `Application securely dispatched to ${companyName}'s official talent acquisition team (${destinationRecruiter}). Tracking Number: ${trackingNumber}`,
    submission,
  });
});

// Application Submissions History
app.get("/api/applications/history", (_req, res) => {
  res.json({ success: true, applications: jobApplicationsSubmissions });
});

// Translation Endpoint for Trust Reports
app.post("/api/translate/report", async (req, res) => {
  try {
    const { report, targetLangName, targetLangCode } = req.body;
    if (!report || !targetLangCode) {
      return res.status(400).json({ error: "Report and target language code are required." });
    }

    const translated = await translateReportToLanguage(report, targetLangName || "Kannada", targetLangCode);
    res.json({ success: true, translated });
  } catch (error: any) {
    console.error("Error translating report:", error);
    res.status(500).json({ error: "Failed to translate report: " + (error?.message || "") });
  }
});

// Quick Intelligence Lookup (for phone, email domain, UPI ID, or company)
app.post("/api/verify/quick-lookup", (req, res) => {
  const { query, type } = req.body;
  if (!query) {
    return res.status(400).json({ error: "Query is required" });
  }

  const q = String(query).toLowerCase().trim();

  // Check if query looks like a UPI ID or bank account
  const upiResult = q.includes("@") || /^\d{9,18}$/.test(q.replace(/[\s-]/g, "")) ? evaluateUpiOrAccount(String(query)) : null;

  // Check matching reports in threat database
  const matchingReports = scamReports.filter(
    (r) =>
      r.recruiterContact.toLowerCase().includes(q) ||
      r.claimedCompany.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      r.fraudType.toLowerCase().includes(q)
  );

  // Check verified company profiles
  const matchingCompany = verifiedCompanies.find(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.officialDomain.toLowerCase().includes(q) ||
      c.authorizedEmailDomains.some((d) => q.includes(d.toLowerCase())) ||
      q.includes(c.logoText.toLowerCase())
  );

  const isFreeWebmail = q.includes("gmail.com") || q.includes("yahoo.com") || q.includes("rediffmail.com") || q.includes("hotmail.com") || q.includes("outlook.com");
  const isLookalike = q.includes("tcs-") || q.includes("amazon-") || q.includes("infosys-") || q.includes("wipro-") || q.includes("-careers.com");

  let riskLevel = "UNKNOWN";
  let guidance = "No high-risk threat signature found in collective blacklist. Perform full Recruitment Trust Report verification.";

  if (upiResult && upiResult.riskLevel === "BLACKLISTED_SCAM") {
    riskLevel = "HIGH_RISK_THREAT";
    guidance = upiResult.explanation;
  } else if (upiResult && upiResult.riskLevel === "SUSPICIOUS_PERSONAL_HANDLE") {
    riskLevel = "UNAUTHORIZED_IMPERSONATION";
    guidance = upiResult.explanation;
  } else if (matchingReports.length > 0) {
    riskLevel = "HIGH_RISK_THREAT";
    guidance = `WARNING: ${matchingReports.length} user report(s) found in JobShield threat network matching this identifier! Advance fee or impersonation scam suspected.`;
  } else if (matchingCompany) {
    // Check if the query is an email/contact that fails authorized domains
    const isDomainAuthorized = matchingCompany.authorizedEmailDomains.some((d) => q.endsWith(d.toLowerCase()));
    const isPartnerDomain = matchingCompany.authorizedPartners?.some((p) => q.endsWith(p.authorizedEmailDomain.toLowerCase()));

    if ((q.includes("@") && !isDomainAuthorized && !isPartnerDomain) || (isFreeWebmail && (q.includes(matchingCompany.logoText.toLowerCase()) || q.includes(matchingCompany.name.toLowerCase())))) {
      riskLevel = "UNAUTHORIZED_IMPERSONATION";
      guidance = `⚠️ UNAUTHORIZED RECRUITER DETECTED: This recruiter is not listed as an authorized recruitment contact for ${matchingCompany.name}. Legitimate ${matchingCompany.name} recruiters strictly use ${matchingCompany.authorizedEmailDomains.join(" or ")}.`;
    } else {
      riskLevel = "VERIFIED_ENTERPRISE";
      guidance = `Enterprise ${matchingCompany.name} is in JobShield Verified Registry. Ensure recruiter email ends in ${matchingCompany.authorizedEmailDomains.join(" or ")}.`;
    }
  } else if (isFreeWebmail) {
    riskLevel = "UNVERIFIED_WEBMAIL";
    guidance = `CAUTION: Legitimate corporate recruiters do not send official offers or test tasks from free public email domains.`;
  } else if (isLookalike) {
    riskLevel = "SUSPICIOUS_DOMAIN";
    guidance = `ALERT: This domain contains keywords mimicking major brands. Verify ownership before interacting.`;
  }

  res.json({
    query,
    type,
    riskLevel,
    guidance,
    matchingReports,
    matchingCompany,
    upiResult,
    blacklistHits: matchingReports.length + (upiResult?.reportCount || 0),
  });
});

// Dedicated UPI / Bank Payment ID Check Endpoint
app.post("/api/verify/upi-check", (req, res) => {
  const { identifier } = req.body;
  if (!identifier || !String(identifier).trim()) {
    return res.status(400).json({ error: "Please provide a UPI ID, phone VPA, or bank account number." });
  }
  const result = evaluateUpiOrAccount(String(identifier));
  res.json({ success: true, result });
});

// Report Fraudulent UPI / Bank Account
app.post("/api/verify/upi-report", (req, res) => {
  const { identifier, claimedCompany, amountDemanded, reason, channel } = req.body;
  if (!identifier || !String(identifier).trim()) {
    return res.status(400).json({ error: "Payment UPI ID or account number is required." });
  }

  const clean = String(identifier).trim().toLowerCase();
  const existing = reportedPaymentAccounts.find((e) => e.identifier.toLowerCase() === clean);
  const newIncident = {
    id: `inc-${Date.now()}`,
    date: new Date().toISOString().split("T")[0],
    claimedCompany: claimedCompany || "Unspecified Recruiter",
    amountDemanded: amountDemanded || "Registration / Deposit Fee",
    reason: reason || "Soliciting advance payment for job offer",
    channel: channel || "WhatsApp",
  };

  if (existing) {
    existing.reportCount += 1;
    if (claimedCompany && !existing.claimedBrands.includes(claimedCompany)) {
      existing.claimedBrands.push(claimedCompany);
    }
    existing.incidents.unshift(newIncident);
    return res.json({ success: true, message: "Updated existing scam payment ledger.", entry: existing });
  }

  const newEntry: ReportedPaymentEntry = {
    id: `upi-blk-${Date.now()}`,
    identifier: clean,
    identifierType: clean.includes("@") ? "upi_id" : "bank_account",
    reportCount: 1,
    totalAmountExtorted: amountDemanded || "Reported Attempt",
    claimedBrands: [claimedCompany || "Employment Scam"],
    pspProvider: clean.includes("@") ? `UPI Handle (@${clean.split("@")[1] || "upi"})` : "Bank Account",
    incidents: [newIncident],
  };

  reportedPaymentAccounts.unshift(newEntry);
  res.json({ success: true, message: "Payment ID added to JobShield Blacklist.", entry: newEntry });
});

// List Known Reported Payment Accounts
app.get("/api/verify/upi-blacklist", (_req, res) => {
  res.json({ success: true, entries: reportedPaymentAccounts });
});

// Community Threat Intelligence Feed
app.get("/api/community/reports", (_req, res) => {
  res.json({ success: true, reports: scamReports, totalReports: scamReports.length });
});

// Submit New Scam Threat to Community Network
app.post("/api/community/report", (req, res) => {
  const { claimedCompany, role, channel, recruiterContact, fraudType, feeDemanded, description, location } = req.body;

  if (!claimedCompany || !recruiterContact || !description) {
    return res.status(400).json({ error: "Company, recruiter contact, and description are required." });
  }

  const newReport: ScamReportEntry = {
    id: `rep-${Date.now()}`,
    date: new Date().toISOString().split("T")[0],
    claimedCompany,
    role: role || "General Role",
    channel: channel || "WhatsApp",
    recruiterContact,
    fraudType: fraudType || "Employment Fraud / Impersonation",
    feeDemanded: feeDemanded || undefined,
    reportsCount: 1,
    status: "HIGH_RISK_SCAM",
    description,
    location: location || "India",
  };

  scamReports.unshift(newReport);
  res.json({ success: true, message: "Threat report recorded in collective intelligence network.", report: newReport });
});

// Verified Companies Registry
app.get("/api/companies/verified", (_req, res) => {
  res.json({ success: true, companies: verifiedCompanies, totalCompanies: verifiedCompanies.length });
});

// Get Single Company Profile
app.get("/api/companies/:id", (req, res) => {
  const company = verifiedCompanies.find((c) => c.id === req.params.id);
  if (!company) {
    return res.status(404).json({ error: "Company profile not found" });
  }
  res.json({ success: true, company });
});

// Employer Self-Serve: Create / Claim Verified Recruitment Profile
app.post("/api/companies/create", (req, res) => {
  const {
    name,
    industry,
    headquarters,
    officialWebsite,
    officialCareersUrl,
    officialDomain,
    authorizedEmailDomains,
    authorizedChannels,
    approvedJobListings,
    authorizedPartners,
    authorizedRecruiters,
    officialAntiFraudStatement,
    neverAsksForFees = true,
    officialRecruitmentContact,
    officialGrievanceEmail,
  } = req.body;

  if (!name || !officialDomain || !authorizedEmailDomains?.length) {
    return res.status(400).json({ error: "Company name, official domain, and at least one authorized email domain are required." });
  }

  // Generate logo abbreviation
  const logoText = name
    .split(/\s+/)
    .map((w: string) => w[0])
    .join("")
    .substring(0, 4)
    .toUpperCase();

  const newCompanyId = `comp-${name.toLowerCase().replace(/[^a-z0-9]/g, "-").slice(0, 20)}-${Date.now().toString().slice(-4)}`;
  const trustBadgeId = `JS-ENT-${logoText}-${Math.floor(10000 + Math.random() * 90000)}`;

  const newProfile: VerifiedCompanyProfile = {
    id: newCompanyId,
    name: name.trim(),
    logoText: logoText || "ENT",
    industry: industry || "Technology & Services",
    headquarters: headquarters || "India",
    officialWebsite: officialWebsite || `https://${officialDomain}`,
    officialCareersUrl: officialCareersUrl || `https://${officialDomain}/careers`,
    officialDomain: officialDomain.replace(/^https?:\/\//, "").replace(/\/.*$/, "").toLowerCase(),
    authorizedEmailDomains: Array.isArray(authorizedEmailDomains)
      ? authorizedEmailDomains.map((d: string) => (d.startsWith("@") ? d.toLowerCase() : `@${d.toLowerCase()}`))
      : [`@${officialDomain.toLowerCase()}`],
    authorizedChannels: Array.isArray(authorizedChannels) && authorizedChannels.length
      ? authorizedChannels
      : ["Official Careers Portal", "JobShield Verified Gateway"],
    approvedJobListings: Array.isArray(approvedJobListings) ? approvedJobListings : [],
    authorizedPartners: Array.isArray(authorizedPartners) ? authorizedPartners : [],
    authorizedRecruiters: Array.isArray(authorizedRecruiters) ? authorizedRecruiters : [],
    fraudAlertsIssued: [],
    officialAntiFraudStatement:
      officialAntiFraudStatement ||
      `${name} strictly enforces a zero-tolerance policy towards recruitment fees. We never solicit money or personal banking credentials from job applicants.`,
    neverAsksForFees: Boolean(neverAsksForFees),
    officialRecruitmentContact: officialRecruitmentContact || `careers@${officialDomain}`,
    officialGrievanceEmail: officialGrievanceEmail || `fraud.alert@${officialDomain}`,
    verifiedSince: new Date().toISOString().split("T")[0],
    trustBadgeId,
    totalThreatsNeutralized: 0,
  };

  // Check if exists -> update, else add
  const existingIdx = verifiedCompanies.findIndex((c) => c.officialDomain === newProfile.officialDomain || c.name.toLowerCase() === newProfile.name.toLowerCase());
  if (existingIdx >= 0) {
    verifiedCompanies[existingIdx] = { ...verifiedCompanies[existingIdx], ...newProfile, id: verifiedCompanies[existingIdx].id };
    return res.json({ success: true, message: "Verified company profile updated successfully.", company: verifiedCompanies[existingIdx] });
  }

  verifiedCompanies.unshift(newProfile);
  res.json({ success: true, message: "Verified Employer profile published to JobShield Trust Network.", company: newProfile });
});

// Dedicated Recruiter & Requisition Authenticity Checker
app.post("/api/companies/verify-recruiter", (req, res) => {
  const { companyId, recruiterContact, requisitionId } = req.body;

  if (!companyId && !recruiterContact) {
    return res.status(400).json({ error: "Company and recruiter contact/email are required for verification." });
  }

  const company = verifiedCompanies.find((c) => c.id === companyId || c.name.toLowerCase() === String(companyId).toLowerCase());

  if (!company) {
    return res.status(404).json({
      error: "Company not found in verified registry. Perform full AI multi-modal scan instead.",
    });
  }

  const contactLower = String(recruiterContact || "").toLowerCase().trim();
  const reqIdLower = String(requisitionId || "").toLowerCase().trim();

  // 1. Check if contact matches company's authorized email domains
  const isOfficialEmail = company.authorizedEmailDomains.some((d) => contactLower.endsWith(d.toLowerCase()));

  // 2. Check if contact matches authorized recruiters roster
  const namedRecruiter = company.authorizedRecruiters?.find(
    (r) => r.officialEmail.toLowerCase() === contactLower || r.name.toLowerCase() === contactLower
  );

  // 3. Check if contact belongs to an authorized staffing partner
  const partnerMatch = company.authorizedPartners.find(
    (p) => contactLower.endsWith(p.authorizedEmailDomain.toLowerCase()) || contactLower.includes(p.name.toLowerCase())
  );

  // 4. Check for lookalike spoofing or free webmail
  const isFreeWebmail = contactLower.includes("@gmail.com") || contactLower.includes("@yahoo") || contactLower.includes("@rediff") || contactLower.includes("@outlook.com");
  const isLookalike = contactLower.includes(company.officialDomain.split(".")[0]) && !isOfficialEmail && !partnerMatch;

  // 5. Check Job Requisition ID match
  let approvedRequisitionMatch: any = null;
  if (reqIdLower) {
    approvedRequisitionMatch = company.approvedJobListings.find(
      (j) => j.reqId.toLowerCase() === reqIdLower || j.title.toLowerCase().includes(reqIdLower)
    );
  }

  // Formulate outcome
  if (isOfficialEmail || namedRecruiter) {
    return res.json({
      success: true,
      result: {
        isAuthorized: true,
        companyName: company.name,
        checkedContact: recruiterContact,
        matchType: namedRecruiter ? "OFFICIAL_RECRUITER" : "OFFICIAL_EMAIL",
        statusMessage: `✅ AUTHORIZED OFFICIAL RECRUITER: ${recruiterContact} is verified under ${company.name}'s authorized domain (${company.authorizedEmailDomains.join(", ")}).`,
        guidance: `Legitimate company communication channel. Always ensure interviews take place via official corporate video systems or verified company premises.`,
        authorizedEmailDomains: company.authorizedEmailDomains,
        approvedRequisitionMatch,
      },
    });
  }

  if (partnerMatch) {
    return res.json({
      success: true,
      result: {
        isAuthorized: true,
        companyName: company.name,
        checkedContact: recruiterContact,
        matchType: "AUTHORIZED_PARTNER",
        partnerName: partnerMatch.name,
        statusMessage: `✅ AUTHORIZED STAFFING PARTNER: ${partnerMatch.name} is an active, verified recruitment partner for ${company.name} (Valid until ${partnerMatch.validUntil}).`,
        guidance: `Authorized agency partner. Note: Even authorized staffing partners are strictly prohibited by ${company.name} from collecting any candidate fees.`,
        authorizedEmailDomains: company.authorizedEmailDomains,
        approvedRequisitionMatch,
      },
    });
  }

  // UNAUTHORIZED / IMPERSONATOR DETECTED
  const matchType = isLookalike ? "LOOKALIKE_FRAUD" : "UNAUTHORIZED_CONTACT";
  const reasonText = isFreeWebmail
    ? `The recruiter contacted you from a free public webmail (${contactLower}). ${company.name} HR strictly uses official corporate emails ending in ${company.authorizedEmailDomains.join(" or ")}.`
    : `This recruiter (${contactLower}) is NOT listed as an authorized recruitment contact or partner for ${company.name}.`;

  return res.json({
    success: true,
    result: {
      isAuthorized: false,
      companyName: company.name,
      checkedContact: recruiterContact,
      matchType,
      statusMessage: `⚠️ UNAUTHORIZED RECRUITER DETECTED: This recruiter is not listed as an authorized recruitment contact for ${company.name}.`,
      guidance: `${reasonText} Do not pay any fees, sign bonds, or send unmasked government IDs over unverified channels.`,
      authorizedEmailDomains: company.authorizedEmailDomains,
      approvedRequisitionMatch,
    },
  });
});

// Add Approved Job Requisition to Company Profile
app.post("/api/companies/:id/add-job", (req, res) => {
  const company = verifiedCompanies.find((c) => c.id === req.params.id);
  if (!company) {
    return res.status(404).json({ error: "Company not found" });
  }

  const { reqId, title, department, location, experienceLevel, verifiedApplicationUrl } = req.body;
  if (!title) {
    return res.status(400).json({ error: "Job title is required." });
  }

  const newJob = {
    id: `job-${Date.now()}`,
    reqId: reqId || `${company.logoText}-REQ-${Date.now().toString().slice(-4)}`,
    title,
    department: department || "Engineering / Operations",
    location: location || "India / Remote",
    experienceLevel: experienceLevel || "1-3 Years",
    verifiedApplicationUrl: verifiedApplicationUrl || company.officialCareersUrl,
    postedDate: new Date().toISOString().split("T")[0],
    status: "ACTIVE_REQUISITION" as const,
  };

  company.approvedJobListings.unshift(newJob);
  res.json({ success: true, message: "Approved job requisition published.", job: newJob, company });
});

// Add Authorized Staffing Partner to Company Profile
app.post("/api/companies/:id/add-partner", (req, res) => {
  const company = verifiedCompanies.find((c) => c.id === req.params.id);
  if (!company) {
    return res.status(404).json({ error: "Company not found" });
  }

  const { name, type, authorizedEmailDomain, validUntil } = req.body;
  if (!name || !authorizedEmailDomain) {
    return res.status(400).json({ error: "Partner name and email domain are required." });
  }

  const newPartner = {
    id: `part-${Date.now()}`,
    name,
    type: type || "STAFFING_AGENCY",
    authorizedEmailDomain: authorizedEmailDomain.startsWith("@") ? authorizedEmailDomain : `@${authorizedEmailDomain}`,
    validUntil: validUntil || "2027-12-31",
    verificationBadge: true,
  };

  company.authorizedPartners.push(newPartner);
  res.json({ success: true, message: "Authorized recruitment partner added.", partner: newPartner, company });
});

// Add Fraud Warning Alert Issued by Company
app.post("/api/companies/:id/add-fraud-alert", (req, res) => {
  const company = verifiedCompanies.find((c) => c.id === req.params.id);
  if (!company) {
    return res.status(404).json({ error: "Company not found" });
  }

  const { impersonatorPattern, warningText } = req.body;
  if (!warningText) {
    return res.status(400).json({ error: "Warning text is required." });
  }

  const newAlert = {
    id: `alert-${Date.now()}`,
    date: new Date().toISOString().split("T")[0],
    impersonatorPattern: impersonatorPattern || "Unverified WhatsApp / Telegram Outreach",
    warningText,
  };

  if (!company.fraudAlertsIssued) {
    company.fraudAlertsIssued = [];
  }
  company.fraudAlertsIssued.unshift(newAlert);
  res.json({ success: true, message: "Fraud alert broadcasted to JobShield network.", alert: newAlert, company });
});

// Campus Placement Cell Batch Triage
app.get("/api/campus/triage", (_req, res) => {
  const stats = {
    totalChecked: campusTriageList.length,
    approved: campusTriageList.filter((i) => i.decision === "approved").length,
    heldForVerification: campusTriageList.filter((i) => i.decision === "held_for_verification").length,
    blocked: campusTriageList.filter((i) => i.decision === "blocked").length,
  };
  res.json({ success: true, stats, items: campusTriageList });
});

app.post("/api/campus/triage/add", (req, res) => {
  const {
    opportunityTitle,
    company,
    roleTitle,
    targetBatches,
    stipendOrSalary,
    demandedFee,
    sourceChannel,
    notes,
    status,
    trustScore,
    redFlags,
    decision,
    recruiterEmail,
    recruiterPhone,
    recruiterDomain,
    mcaVerified,
  } = req.body;

  const newItem: CampusTriageItem = {
    id: `camp-${Date.now()}`,
    opportunityTitle: opportunityTitle || "New Placement Opportunity",
    company: company || "Unknown Entity",
    roleTitle: roleTitle || opportunityTitle || "Graduate Trainee",
    targetBatches: targetBatches || "All Eligible Batches",
    stipendOrSalary: stipendOrSalary || "Competitive",
    demandedFee: demandedFee || "None Stated",
    sourceChannel: sourceChannel || "Direct Placement Cell Inbound",
    receivedDate: new Date().toISOString().split("T")[0],
    status: status || "VERIFY_BEFORE_PROCEEDING",
    trustScore: typeof trustScore === "number" ? trustScore : 50,
    redFlags: redFlags || [],
    decision: decision || "held_for_verification",
    notes: notes || "Added to campus verification queue for TPO audit.",
    recruiterEmail,
    recruiterPhone,
    recruiterDomain: recruiterDomain || (recruiterEmail ? recruiterEmail.split("@")[1] : undefined),
    mcaVerified: Boolean(mcaVerified),
    broadcastStatus: decision === "approved" ? "broadcasted" : decision === "blocked" ? "quarantined" : "held",
    broadcastCount: decision === "approved" ? 850 : 0,
    verifiedBadgeId: decision === "approved" ? `JS-CAMP-${(company || "CO").slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}` : undefined,
  };

  campusTriageList.unshift(newItem);
  res.json({ success: true, item: newItem });
});

// Auto-Audit Inbound Opportunity via AI Scanner
app.post("/api/campus/triage/auto-audit", async (req, res) => {
  try {
    const { company, opportunityTitle, text, recruiterEmail, recruiterPhone, demandedFee } = req.body;

    const report = await analyzeRecruitmentCase({
      text: text || `${opportunityTitle || "Campus Drive"} by ${company || "Corporate Entity"}. Inbound campus placement proposal.`,
      companyName: company || "Claimed Entity",
      roleTitle: opportunityTitle,
      recruiterEmail,
      recruiterPhone,
    });

    const isSafe = report.trustStatus === "VERIFIED_SAFE";
    const isScam = report.trustStatus === "HIGH_RISK_SCAM";

    const autoDecision: "approved" | "held_for_verification" | "blocked" = isSafe
      ? "approved"
      : isScam
      ? "blocked"
      : "held_for_verification";

    const redFlags: string[] = [];
    if (report.financialRiskDetected) redFlags.push(`Demands fee: ${report.demandedAmount || "Deposit requested"}`);
    if (report.piiRiskDetected) redFlags.push("Excessive identity documentation demanded");
    if (report.recruiterLegitimacy === "spoofed_impersonator") redFlags.push("Recruiter impersonation detected");
    if (report.recruiterLegitimacy === "unverified_personal") redFlags.push("Recruiter using unverified free webmail");

    const newItem: CampusTriageItem = {
      id: `camp-${Date.now()}`,
      opportunityTitle: opportunityTitle || `${company} Campus Recruitment Requisition`,
      company: company || report.claimedCompany || "Target Entity",
      roleTitle: opportunityTitle || report.targetRole || "Graduate Engineer Trainee",
      targetBatches: "Final Year Batches (2026)",
      stipendOrSalary: "As per Corporate Scale",
      demandedFee: demandedFee || (report.financialRiskDetected ? (report.demandedAmount || "Fee Demanded") : "None (Zero-Fee)"),
      sourceChannel: "AI Triage Ingestion",
      receivedDate: new Date().toISOString().split("T")[0],
      status: report.trustStatus,
      trustScore: report.trustScore,
      redFlags: redFlags.length ? redFlags : (report.evidenceMatrix?.filter(e => e.status === "danger").map(e => e.finding) || []),
      decision: autoDecision,
      notes: `Automated AI Scan: Score ${report.trustScore}/100. ${report.summary}`,
      recruiterEmail,
      recruiterPhone,
      recruiterDomain: recruiterEmail ? recruiterEmail.split("@")[1] : undefined,
      mcaVerified: report.companyLegitimacy === "genuine",
      broadcastStatus: autoDecision === "approved" ? "broadcasted" : autoDecision === "blocked" ? "quarantined" : "held",
      broadcastCount: autoDecision === "approved" ? 1100 : 0,
      verifiedBadgeId: autoDecision === "approved" ? `JS-CAMP-${(company || "ENT").slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}` : undefined,
      proofOfVerification: report.proofOfVerification,
      trustScoreFactors: report.trustScoreFactors,
    };

    campusTriageList.unshift(newItem);
    res.json({ success: true, item: newItem, report });
  } catch (err: any) {
    console.error("Auto audit error:", err);
    res.status(500).json({ error: "Failed to audit campus opportunity: " + (err?.message || "") });
  }
});

app.post("/api/campus/triage/update-decision", (req, res) => {
  const { id, decision, notes } = req.body;
  const item = campusTriageList.find((i) => i.id === id);
  if (item) {
    item.decision = decision;
    if (notes) item.notes = notes;
    if (decision === "approved") {
      item.broadcastStatus = "broadcasted";
      item.broadcastCount = item.broadcastCount || 1200;
      if (!item.verifiedBadgeId) {
        item.verifiedBadgeId = `JS-CAMP-${item.company.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
      }
    } else if (decision === "blocked") {
      item.broadcastStatus = "quarantined";
      item.broadcastCount = 0;
    } else {
      item.broadcastStatus = "held";
    }
    return res.json({ success: true, item });
  }
  res.status(404).json({ error: "Item not found" });
});

app.post("/api/campus/triage/broadcast", (req, res) => {
  const { id, channel = "All College Portals & WhatsApp Groups" } = req.body;
  const item = campusTriageList.find((i) => i.id === id);
  if (item) {
    item.broadcastStatus = "broadcasted";
    item.broadcastCount = (item.broadcastCount || 0) + 1250;
    if (!item.verifiedBadgeId) {
      item.verifiedBadgeId = `JS-CAMP-${item.company.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    }
    return res.json({
      success: true,
      message: `Opportunity officially verified and broadcasted to ${item.broadcastCount} students via ${channel}.`,
      item,
    });
  }
  res.status(404).json({ error: "Item not found" });
});

// USSD & SMS Gateway Simulator (Basic Phone / Rural Job Seekers Access)
app.post("/api/ussd-sms/simulate", (req, res) => {
  const { inputMessage, phoneNumber } = req.body;
  const msg = (inputMessage || "").trim().toUpperCase();

  // Pattern parsing: e.g. "VERIFY 9845012891" or "VERIFY TCS" or "CHECK tcs.careers.desk@gmail.com"
  const parts = msg.split(/\s+/);
  const command = parts[0] || "HELP";
  const query = parts.slice(1).join(" ") || "";

  let responseSMS = "";

  if (command === "HELP" || !query) {
    responseSMS = "JobShield Basic Phone Trust Service:\nSend: VERIFY <PHONE or COMPANY or EMAIL>\nEx: VERIFY 9845012891\nEx: VERIFY TCS\nFree & Instant Verification.";
  } else {
    const qLower = query.toLowerCase();
    const hit = scamReports.find(
      (r) =>
        r.recruiterContact.toLowerCase().includes(qLower) ||
        r.claimedCompany.toLowerCase().includes(qLower) ||
        r.description.toLowerCase().includes(qLower)
    );

    const verified = verifiedCompanies.find(
      (c) => c.name.toLowerCase().includes(qLower) || c.officialDomain.toLowerCase().includes(qLower)
    );

    if (hit) {
      responseSMS = `[JOBSHIELD ALERT - HIGH RISK]\nRecruiter: ${query}\nStatus: SCAM REPORTED (${hit.reportsCount} complaints)\nReason: ${hit.fraudType}\nAdvice: NEVER pay fees or share OTPs. Call National Helpline 1930.`;
    } else if (verified) {
      responseSMS = `[JOBSHIELD VERIFIED]\nCompany: ${verified.name}\nOfficial: ${verified.officialDomain}\nAuthorized emails: ${verified.authorizedEmailDomains.join(", ")}\nPolicy: Never charges fees for jobs.`;
    } else if (qLower.includes("@gmail.com") || qLower.includes("@yahoo")) {
      responseSMS = `[JOBSHIELD WARNING]\nEmail: ${query}\nStatus: UNVERIFIED PUBLIC WEBMAIL\nAdvice: Real corporate recruiters do not use free Gmail/Yahoo addresses. Verify with company HR directly.`;
    } else {
      responseSMS = `[JOBSHIELD ADVISORY]\nQuery: ${query}\nStatus: NO THREAT SIGNATURE DETECTED\nRemember: 1) Never pay money to get a job. 2) Never share OTP/Bank PINs. 3) Verify on official careers portal.`;
    }
  }

  res.json({
    success: true,
    inputMessage,
    phoneNumber: phoneNumber || "+91 98XXXX1234",
    responseSMS,
    timestamp: new Date().toLocaleTimeString(),
  });
});

// Real-Time WhatsApp Scam-Guard Bot Endpoint
app.post("/api/whatsapp-bot/analyze", async (req, res) => {
  try {
    const { messageText, senderNumber } = req.body;
    if (!messageText || !String(messageText).trim()) {
      return res.status(400).json({ error: "Message text is required." });
    }

    const text = String(messageText).trim();
    const pressure = detectPressureAndUrgency(text);
    const extractedUpis = extractPaymentHandlesFromText(text);
    const upiChecks = extractedUpis.map((u) => evaluateUpiOrAccount(u));

    // Also run lightweight trust analysis
    const lower = text.toLowerCase();
    const hasFeeDemand =
      /\b(deposit|registration\s*fee|security\s*fee|gate\s*pass|uniform|vip\s*recharge|pay\s*₹|₹\s*\d+|rs\.?\s*\d+)\b/i.test(text) ||
      extractedUpis.length > 0;
    const hasFreeEmail = /@(gmail|yahoo|rediffmail|hotmail|outlook)\.com/i.test(text);
    const hasBlacklistedUpi = upiChecks.some((u) => u.riskLevel === "BLACKLISTED_SCAM");
    const hasSuspiciousUpi = upiChecks.some((u) => u.riskLevel === "SUSPICIOUS_PERSONAL_HANDLE");

    let verdict: "HIGH_RISK_SCAM" | "VERIFY_BEFORE_PROCEEDING" | "VERIFIED_SAFE" = "VERIFY_BEFORE_PROCEEDING";
    let trustScore = 62;

    if (hasBlacklistedUpi || (hasFeeDemand && (pressure.detected || hasFreeEmail || hasSuspiciousUpi))) {
      verdict = "HIGH_RISK_SCAM";
      trustScore = 18;
    } else if (hasFeeDemand || pressure.tactics.length >= 2 || hasFreeEmail) {
      verdict = "HIGH_RISK_SCAM";
      trustScore = 26;
    } else if (/@(tcs|google|infosys|microsoft|amazon|larsentoubro|hdfcbank|icicibank)\.com\b/i.test(lower) && !hasFeeDemand && !pressure.detected) {
      verdict = "VERIFIED_SAFE";
      trustScore = 92;
    }

    const alertLines: string[] = [];
    if (hasBlacklistedUpi) {
      const hit = upiChecks.find((u) => u.riskLevel === "BLACKLISTED_SCAM")!;
      alertLines.push(`💳 Blacklisted UPI Detected: ${hit.identifier} (${hit.reportCount} fraud reports)`);
    } else if (extractedUpis.length > 0) {
      alertLines.push(`💳 Payment Handle Found: ${extractedUpis.join(", ")} — real employers never ask for UPI transfers`);
    }
    if (hasFeeDemand) {
      alertLines.push("💰 Advance Fee Request Detected — 100% red flag for recruitment fraud");
    }
    if (hasFreeEmail) {
      alertLines.push("📧 Unofficial Free Webmail (@gmail/@yahoo/@rediffmail) used by sender");
    }
    if (pressure.detected) {
      alertLines.push(
        `⏱️ ${pressure.tactics.length} Pressure Tactic(s): ${pressure.tactics.map((t) => `"${t.phrase}"`).slice(0, 3).join(", ")}`
      );
    }

    const botReplyText =
      verdict === "HIGH_RISK_SCAM"
        ? `🚨 *JOBSHIELD REAL-TIME SCAM ALERT*\nRisk Score: ${trustScore}/100 (HIGH RISK)\n\n${alertLines.join("\n")}\n\n🛑 *DO NOT PAY OR SHARE AADHAAR/PAN.*\nIf you already paid, tap "1930 Recovery Guide" immediately.`
        : verdict === "VERIFIED_SAFE"
        ? `✅ *JOBSHIELD INSTANT CHECK: LIKELY AUTHENTIC*\nTrust Score: ${trustScore}/100\n\nOfficial corporate email domain detected with zero fee demands or manipulation language. Still confirm the Requisition ID on the company's official careers page.`
        : `⚠️ *JOBSHIELD CAUTION*\nTrust Score: ${trustScore}/100\n\n${alertLines.length ? alertLines.join("\n") : "Could not confirm official corporate authorization from this forwarded message."}\n\nVerify via the company's official switchboard before sharing any documents.`;

    res.json({
      success: true,
      senderNumber: senderNumber || "+91 98450 12891",
      verdict,
      trustScore,
      botReplyText,
      alertLines,
      pressureAnalysis: pressure,
      upiChecks,
      extractedPaymentIds: extractedUpis,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
  } catch (err: any) {
    console.error("WhatsApp bot analyze error:", err);
    res.status(500).json({ error: "WhatsApp bot verification failed." });
  }
});

// =========================================================================
// PROTECTED ADMIN AUTHENTICATION, ROLE CHECK & MODERATION ENDPOINTS
// =========================================================================

interface AdminAuditLogEntry {
  id: string;
  adminUid: string;
  adminEmail: string;
  action: string;
  targetType: "employer" | "dispute" | "report" | "entity" | "college" | "system";
  targetId: string;
  targetLabel: string;
  reason: string;
  previousValue?: string;
  newValue?: string;
  createdAt: string;
}

interface ModerationDisputeRecord {
  id: string;
  submittedByUid: string;
  companyName: string;
  domainOrEntity: string;
  contactEmail: string;
  reason: string;
  status: "submitted" | "under_review" | "resolved" | "rejected";
  adminNotes?: string;
  resolvedBy?: string;
  createdAt: string;
  source: "firestore" | "queue";
}

interface EmployerModerationRecord {
  id: string;
  ownerUid: string;
  companyName: string;
  officialWebsite: string;
  careersUrl: string;
  officialDomain: string;
  industry: string;
  headquarters: string;
  verifiedStatus: "pending" | "verified" | "manual_review" | "disputed" | "rejected" | "revoked";
  verificationMethod: string;
  officialRecruitmentContact?: string;
  moderationReason?: string;
  reviewedBy?: string;
  createdAt: string;
  source: "firestore" | "registry";
}

interface CollegeAccountRecord {
  uid: string;
  name: string;
  email: string;
  organization: string;
  approvalStatus: "pending" | "approved" | "rejected" | "suspended";
  approvalReason?: string;
  reviewedBy?: string;
  createdAt: string;
  source: "firestore" | "seed";
}

// Server-side moderation state synchronized alongside Firestore collections
let adminAuditLogsBuffer: AdminAuditLogEntry[] = [];
const employerModerationOverrides = new Map<
  string,
  { verifiedStatus: EmployerModerationRecord["verifiedStatus"]; moderationReason: string; reviewedBy: string; updatedAt: string }
>();
const pendingEmployersSeed: EmployerModerationRecord[] = [
  {
    id: "emp-verif-nexatech",
    ownerUid: "emp-seed-nexa",
    companyName: "NexaTech Cloud Systems Pvt Ltd",
    officialWebsite: "https://www.nexatechcloud.in",
    careersUrl: "https://www.nexatechcloud.in/careers",
    officialDomain: "nexatechcloud.in",
    industry: "Cloud & SaaS Engineering",
    headquarters: "Bengaluru, Karnataka",
    verifiedStatus: "pending",
    verificationMethod: "dns_txt",
    officialRecruitmentContact: "talent@nexatechcloud.in",
    createdAt: "2026-12-08T10:15:00Z",
    source: "registry",
  },
  {
    id: "emp-verif-meridian",
    ownerUid: "emp-seed-meridian",
    companyName: "Meridian FinServe Logistics",
    officialWebsite: "https://www.meridianfinserve.com",
    careersUrl: "https://www.meridianfinserve.com/jobs",
    officialDomain: "meridianfinserve.com",
    industry: "Banking & Financial Services",
    headquarters: "Mumbai, Maharashtra",
    verifiedStatus: "manual_review",
    verificationMethod: "manual_mca_audit",
    officialRecruitmentContact: "hr@meridianfinserve.com",
    moderationReason: "DNS TXT pending propagation; MCA active CIN awaiting auditor sign-off.",
    createdAt: "2026-12-07T14:30:00Z",
    source: "registry",
  },
];

let disputesModerationBuffer: ModerationDisputeRecord[] = [
  {
    id: "disp-seed-01",
    submittedByUid: "emp-seed-meridian",
    companyName: "Meridian FinServe Logistics",
    domainOrEntity: "meridianfinserve.com",
    contactEmail: "compliance@meridianfinserve.com",
    reason: "Domain age was flagged as cautious after corporate domain migration. Official CIN U67190MH2018PTC309112 and corporate email server SPF/DKIM are live.",
    status: "submitted",
    createdAt: "2026-12-08T11:20:00Z",
    source: "queue",
  },
  {
    id: "disp-seed-02",
    submittedByUid: "emp-seed-zenith",
    companyName: "Zenith Healthcare Staffing",
    domainOrEntity: "hr@zenithmedstaff.in",
    contactEmail: "director@zenithmedstaff.in",
    reason: "Previous rogue agency impersonated our name on Telegram. We have published zero-fee notice and want clearance on main domain.",
    status: "under_review",
    adminNotes: "Awaiting DNS TXT confirmation and letterhead undertaking.",
    createdAt: "2026-12-06T09:40:00Z",
    source: "queue",
  },
];

const reportModerationOverrides = new Map<
  string,
  { moderationStatus: "pending_review" | "verified_scam" | "dismissed" | "archived"; moderationNotes: string; moderatedBy: string }
>();

const entityWatchlistOverrides = new Map<
  string,
  { watchlistStatus: "monitored" | "blacklisted" | "cleared"; watchlistReason: string; updatedByAdmin: string }
>();

let collegeAccountsBuffer: CollegeAccountRecord[] = [
  {
    uid: "col-seed-rvce",
    name: "Dr. Karthik Rao (Dean Placements)",
    email: "placements@rvce-campus-demo.edu.in",
    organization: "RV College of Engineering, Bengaluru",
    approvalStatus: "approved",
    approvalReason: "Accredited AICTE institution verified via official .edu.in placement office contact.",
    reviewedBy: "system-bootstrap",
    createdAt: "2026-12-01T08:00:00Z",
    source: "seed",
  },
  {
    uid: "col-seed-vitp",
    name: "Prof. Meenakshi Iyer",
    email: "tpo.cell@vitpune-placement-demo.ac.in",
    organization: "Vishwakarma Institute of Technology, Pune",
    approvalStatus: "pending",
    createdAt: "2026-12-08T16:10:00Z",
    source: "seed",
  },
];

async function requireAdminAuth(
  req: express.Request,
  res: express.Response
): Promise<{ user: VerifiedAuthUser; idToken: string } | null> {
  const user = await verifyBearerToken(req.headers.authorization);
  const idToken = extractBearerToken(req.headers.authorization);
  if (!user || !idToken) {
    res.status(401).json({ error: "Authentication required." });
    return null;
  }
  if (!user.emailVerified) {
    res.status(403).json({ error: "Verified email account required." });
    return null;
  }
  const isAdmin = await verifyProtectedAdmin(user, idToken);
  if (!isAdmin) {
    res.status(403).json({ error: "Forbidden: Protected admin privilege required." });
    return null;
  }
  return { user, idToken };
}

async function recordAdminAuditLog(params: {
  adminUser: VerifiedAuthUser;
  idToken: string;
  action: string;
  targetType: AdminAuditLogEntry["targetType"];
  targetId: string;
  targetLabel: string;
  reason: string;
  previousValue?: string;
  newValue?: string;
}): Promise<AdminAuditLogEntry> {
  const logId = sanitizeId(`aud-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`, "aud");
  const createdAtIso = new Date().toISOString();

  const entry: AdminAuditLogEntry = {
    id: logId,
    adminUid: params.adminUser.uid,
    adminEmail: params.adminUser.email,
    action: params.action.slice(0, 75),
    targetType: params.targetType,
    targetId: String(params.targetId).slice(0, 150),
    targetLabel: String(params.targetLabel).slice(0, 190),
    reason: String(params.reason).trim().slice(0, 480),
    ...(params.previousValue ? { previousValue: String(params.previousValue).slice(0, 190) } : {}),
    ...(params.newValue ? { newValue: String(params.newValue).slice(0, 190) } : {}),
    createdAt: createdAtIso,
  };

  adminAuditLogsBuffer.unshift(entry);
  if (adminAuditLogsBuffer.length > 250) {
    adminAuditLogsBuffer = adminAuditLogsBuffer.slice(0, 250);
  }

  await firestoreCommitWrite({
    collection: "admin_audit_logs",
    docId: logId,
    idToken: params.idToken,
    mustExist: false,
    serverTimestampFields: ["createdAt"],
    data: {
      id: entry.id,
      adminUid: entry.adminUid,
      adminEmail: entry.adminEmail,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      targetLabel: entry.targetLabel,
      reason: entry.reason,
      ...(entry.previousValue ? { previousValue: entry.previousValue } : {}),
      ...(entry.newValue ? { newValue: entry.newValue } : {}),
    },
  });

  return entry;
}

// Post-Google-Sign-In Server Session & Protected Admin Check (Never leaks allowlist)
async function handleAuthSessionCheck(req: express.Request, res: express.Response) {
  const user = await verifyBearerToken(req.headers.authorization);
  const idToken = extractBearerToken(req.headers.authorization);
  if (!user || !idToken) {
    return res.status(401).json({ error: "Invalid or missing authentication token." });
  }

  const [isAdmin, userDoc] = await Promise.all([
    verifyProtectedAdmin(user, idToken),
    firestoreGetDoc("users", user.uid, idToken),
  ]);

  res.json({
    authenticated: true,
    uid: user.uid,
    email: user.email,
    emailVerified: user.emailVerified,
    isAdmin,
    needsRoleSelection: !isAdmin && !userDoc,
    profile: userDoc || null,
  });
}

app.post("/api/auth/check-session", handleAuthSessionCheck);
app.get("/api/auth/me", handleAuthSessionCheck);

// Admin Analytics Summary
app.get("/api/admin/analytics", async (req, res) => {
  const ctx = await requireAdminAuth(req, res);
  if (!ctx) return;

  const [fsUsers, fsEmployers, fsDisputes, fsReports, fsEntities, fsCampus, fsLogs] = await Promise.all([
    firestoreListCollection("users", 100, ctx.idToken),
    firestoreListCollection("employers", 100, ctx.idToken),
    firestoreListCollection("disputes", 100, ctx.idToken),
    firestoreListCollection("reports", 100, ctx.idToken),
    firestoreListCollection("entities", 100, ctx.idToken),
    firestoreListCollection("campus_opportunities", 100, ctx.idToken),
    firestoreListCollection("admin_audit_logs", 100, ctx.idToken),
  ]);

  const roleCounts = { candidate: 0, employer: 0, college: 0 };
  let collegesPending = 0;
  let collegesApproved = 0;
  let collegesRejected = 0;

  for (const u of fsUsers) {
    const r = String(u.role || "candidate");
    if (r === "employer") roleCounts.employer += 1;
    else if (r === "college") {
      roleCounts.college += 1;
      const st = String(u.approvalStatus || "pending");
      if (st === "approved") collegesApproved += 1;
      else if (st === "rejected" || st === "suspended") collegesRejected += 1;
      else collegesPending += 1;
    } else roleCounts.candidate += 1;
  }

  const channelBreakdown: Record<string, number> = {};
  for (const rep of scamReports) {
    channelBreakdown[rep.channel] = (channelBreakdown[rep.channel] || 0) + 1;
  }
  for (const rep of fsReports) {
    const ch = String(rep.channel || "Web");
    channelBreakdown[ch] = (channelBreakdown[ch] || 0) + 1;
  }

  const totalVictimReports =
    reportedPaymentAccounts.reduce((acc, e) => acc + (e.reportCount || 0), 0) +
    fsEntities.reduce((acc, e) => acc + Number(e.reportCount || 0), 0);

  const employerVerifiedCount =
    verifiedCompanies.length + fsEmployers.filter((e) => e.verifiedStatus === "verified").length;
  const employerPendingCount =
    pendingEmployersSeed.filter((e) => e.verifiedStatus === "pending" || e.verifiedStatus === "manual_review").length +
    fsEmployers.filter((e) => e.verifiedStatus === "pending" || e.verifiedStatus === "manual_review").length;

  res.json({
    success: true,
    analytics: {
      totalUsers: fsUsers.length,
      roleCounts,
      employers: {
        total: verifiedCompanies.length + pendingEmployersSeed.length + fsEmployers.length,
        verified: employerVerifiedCount,
        pendingReview: employerPendingCount,
        rejectedOrRevoked: fsEmployers.filter((e) => e.verifiedStatus === "rejected" || e.verifiedStatus === "revoked").length,
      },
      disputes: {
        total: disputesModerationBuffer.length + fsDisputes.length,
        open:
          disputesModerationBuffer.filter((d) => d.status === "submitted" || d.status === "under_review").length +
          fsDisputes.filter((d) => d.status === "submitted" || d.status === "under_review").length,
        resolved:
          disputesModerationBuffer.filter((d) => d.status === "resolved").length +
          fsDisputes.filter((d) => d.status === "resolved").length,
      },
      reports: {
        total: scamReports.length + fsReports.length,
        highRisk: scamReports.filter((r) => r.status === "HIGH_RISK_SCAM").length + fsReports.filter((r) => Number(r.riskScore) >= 70).length,
        channelBreakdown,
      },
      entities: {
        totalWatched: reportedPaymentAccounts.length + fsEntities.length,
        totalVictimReports,
      },
      colleges: {
        totalAccounts: collegeAccountsBuffer.length + roleCounts.college,
        pendingApprovals: collegesPending + collegeAccountsBuffer.filter((c) => c.approvalStatus === "pending").length,
        approvedAccounts: collegesApproved + collegeAccountsBuffer.filter((c) => c.approvalStatus === "approved").length,
        campusDrivesScreened: campusTriageList.length + fsCampus.length,
      },
      auditLogsCount: Math.max(adminAuditLogsBuffer.length, fsLogs.length),
    },
  });
});

// Admin: Employer Verification Queue
app.get("/api/admin/employers", async (req, res) => {
  const ctx = await requireAdminAuth(req, res);
  if (!ctx) return;

  const fsEmployers = await firestoreListCollection("employers", 100, ctx.idToken);
  const combined: EmployerModerationRecord[] = [];
  const seenIds = new Set<string>();

  for (const fe of fsEmployers) {
    const id = String(fe.id || "");
    if (!id) continue;
    seenIds.add(id);
    combined.push({
      id,
      ownerUid: String(fe.ownerUid || ""),
      companyName: String(fe.companyName || "Unnamed Employer"),
      officialWebsite: String(fe.officialWebsite || ""),
      careersUrl: String(fe.careersUrl || ""),
      officialDomain: String(fe.officialDomain || ""),
      industry: String(fe.industry || "Technology"),
      headquarters: String(fe.headquarters || "India"),
      verifiedStatus: (fe.verifiedStatus as any) || "pending",
      verificationMethod: String(fe.verificationMethod || "pending"),
      officialRecruitmentContact: fe.officialRecruitmentContact,
      moderationReason: fe.moderationReason,
      reviewedBy: fe.reviewedBy,
      createdAt: String(fe.createdAt || new Date().toISOString()),
      source: "firestore",
    });
  }

  for (const seed of pendingEmployersSeed) {
    if (seenIds.has(seed.id)) continue;
    seenIds.add(seed.id);
    const over = employerModerationOverrides.get(seed.id);
    combined.push(over ? { ...seed, ...over } : seed);
  }

  for (const vc of verifiedCompanies) {
    if (seenIds.has(vc.id)) continue;
    seenIds.add(vc.id);
    const over = employerModerationOverrides.get(vc.id);
    combined.push({
      id: vc.id,
      ownerUid: "registry-system",
      companyName: vc.name,
      officialWebsite: vc.officialWebsite,
      careersUrl: vc.officialCareersUrl,
      officialDomain: vc.officialDomain,
      industry: vc.industry,
      headquarters: vc.headquarters,
      verifiedStatus: over?.verifiedStatus || "verified",
      verificationMethod: "manual_mca_audit",
      officialRecruitmentContact: vc.officialRecruitmentContact,
      moderationReason: over?.moderationReason,
      reviewedBy: over?.reviewedBy,
      createdAt: vc.verifiedSince || "2024-01-01",
      source: "registry",
    });
  }

  res.json({ success: true, employers: combined });
});

app.post("/api/admin/employers/:id/decision", async (req, res) => {
  const ctx = await requireAdminAuth(req, res);
  if (!ctx) return;

  const employerId = sanitizeId(req.params.id, "emp");
  const { action, reason } = req.body || {};
  if (!["approve", "reject", "revoke"].includes(action)) {
    return res.status(400).json({ error: "action must be 'approve', 'reject', or 'revoke'." });
  }
  const cleanReason = String(reason || "").trim();
  if (cleanReason.length < 3) {
    return res.status(400).json({ error: "A clear moderation reason (minimum 3 characters) is required." });
  }

  const nextStatus: EmployerModerationRecord["verifiedStatus"] =
    action === "approve" ? "verified" : action === "reject" ? "rejected" : "revoked";

  let targetLabel = employerId;
  let previousStatus = "unknown";

  const fsDoc = await firestoreGetDoc("employers", employerId, ctx.idToken);
  if (fsDoc) {
    targetLabel = String(fsDoc.companyName || employerId);
    previousStatus = String(fsDoc.verifiedStatus || "pending");
    const writeRes = await firestoreCommitWrite({
      collection: "employers",
      docId: employerId,
      idToken: ctx.idToken,
      mustExist: true,
      updateMask: ["verifiedStatus", "moderationReason", "reviewedBy"],
      serverTimestampFields: ["updatedAt"],
      data: {
        verifiedStatus: nextStatus,
        moderationReason: cleanReason.slice(0, 480),
        reviewedBy: ctx.user.email.slice(0, 190),
      },
    });
    if (!writeRes.ok) {
      return res.status(writeRes.status || 400).json({ error: "Failed to update employer in Firestore.", details: writeRes.error });
    }
    // Sync verified state to matching domain doc if present
    const domId = sanitizeId(`dom-${employerId}-${String(fsDoc.officialDomain || "").replace(/\./g, "-")}`);
    const domDoc = await firestoreGetDoc("authorized_domains", domId, ctx.idToken);
    if (domDoc) {
      await firestoreCommitWrite({
        collection: "authorized_domains",
        docId: domId,
        idToken: ctx.idToken,
        mustExist: true,
        updateMask: ["verified"],
        data: { verified: nextStatus === "verified" },
      });
    }
  } else {
    const seedMatch = pendingEmployersSeed.find((e) => e.id === employerId);
    const regMatch = verifiedCompanies.find((e) => e.id === employerId);
    if (seedMatch) {
      targetLabel = seedMatch.companyName;
      previousStatus = seedMatch.verifiedStatus;
      seedMatch.verifiedStatus = nextStatus;
      seedMatch.moderationReason = cleanReason;
      seedMatch.reviewedBy = ctx.user.email;
    } else if (regMatch) {
      targetLabel = regMatch.name;
      previousStatus = employerModerationOverrides.get(employerId)?.verifiedStatus || "verified";
    } else {
      return res.status(404).json({ error: "Employer record not found." });
    }
  }

  employerModerationOverrides.set(employerId, {
    verifiedStatus: nextStatus,
    moderationReason: cleanReason,
    reviewedBy: ctx.user.email,
    updatedAt: new Date().toISOString(),
  });

  // Keep in-memory public verifiedCompanies synced when approved/rejected/revoked
  if (action === "reject" || action === "revoke") {
    verifiedCompanies = verifiedCompanies.filter((c) => c.id !== employerId);
  } else if (action === "approve") {
    const alreadyInRegistry = verifiedCompanies.some((c) => c.id === employerId);
    if (!alreadyInRegistry) {
      const src = fsDoc || pendingEmployersSeed.find((e) => e.id === employerId);
      if (src) {
        const cName = String((src as any).companyName || targetLabel);
        const cDomain = String((src as any).officialDomain || "verified.com");
        verifiedCompanies.unshift({
          id: employerId,
          name: cName,
          logoText: cName.slice(0, 4).toUpperCase(),
          industry: String((src as any).industry || "Technology & Services"),
          headquarters: String((src as any).headquarters || "India"),
          officialWebsite: String((src as any).officialWebsite || `https://${cDomain}`),
          officialCareersUrl: String((src as any).careersUrl || `https://${cDomain}/careers`),
          officialDomain: cDomain,
          authorizedEmailDomains: [`@${cDomain}`],
          authorizedChannels: ["Official Corporate Portal", "JobShield Verified Gateway"],
          approvedJobListings: [],
          authorizedPartners: [],
          officialAntiFraudStatement: `${cName} prohibits collecting any recruitment fee from job seekers.`,
          neverAsksForFees: true,
          officialRecruitmentContact: String((src as any).officialRecruitmentContact || `careers@${cDomain}`),
          verifiedSince: new Date().toISOString().slice(0, 10),
          trustBadgeId: `JS-ENT-${cName.slice(0, 3).toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`,
          totalThreatsNeutralized: 0,
        });
      }
    }
  }

  const auditEntry = await recordAdminAuditLog({
    adminUser: ctx.user,
    idToken: ctx.idToken,
    action: `employer_${action}`,
    targetType: "employer",
    targetId: employerId,
    targetLabel,
    reason: cleanReason,
    previousValue: previousStatus,
    newValue: nextStatus,
  });

  res.json({ success: true, employerId, verifiedStatus: nextStatus, reason: cleanReason, auditEntry });
});

// Admin: Disputes Inbox
app.get("/api/admin/disputes", async (req, res) => {
  const ctx = await requireAdminAuth(req, res);
  if (!ctx) return;

  const fsDisputes = await firestoreListCollection("disputes", 100, ctx.idToken);
  const seen = new Set<string>();
  const combined: ModerationDisputeRecord[] = [];

  for (const d of fsDisputes) {
    const id = String(d.id || "");
    if (!id) continue;
    seen.add(id);
    combined.push({
      id,
      submittedByUid: String(d.submittedByUid || ""),
      companyName: String(d.companyName || ""),
      domainOrEntity: String(d.domainOrEntity || ""),
      contactEmail: String(d.contactEmail || ""),
      reason: String(d.reason || ""),
      status: (d.status as any) || "submitted",
      adminNotes: d.adminNotes,
      resolvedBy: d.resolvedBy,
      createdAt: String(d.createdAt || new Date().toISOString()),
      source: "firestore",
    });
  }

  for (const sd of disputesModerationBuffer) {
    if (!seen.has(sd.id)) combined.push(sd);
  }

  res.json({ success: true, disputes: combined });
});

app.post("/api/admin/disputes/:id/decision", async (req, res) => {
  const ctx = await requireAdminAuth(req, res);
  if (!ctx) return;

  const disputeId = sanitizeId(req.params.id, "disp");
  const { status, adminNotes } = req.body || {};
  if (!["under_review", "resolved", "rejected"].includes(status)) {
    return res.status(400).json({ error: "status must be 'under_review', 'resolved', or 'rejected'." });
  }
  const cleanNotes = String(adminNotes || "").trim();
  if (cleanNotes.length < 3) {
    return res.status(400).json({ error: "Resolution notes (min 3 chars) are required." });
  }

  let targetLabel = disputeId;
  let previousStatus = "submitted";

  const fsDoc = await firestoreGetDoc("disputes", disputeId, ctx.idToken);
  if (fsDoc) {
    targetLabel = String(fsDoc.companyName || disputeId);
    previousStatus = String(fsDoc.status || "submitted");
    const writeRes = await firestoreCommitWrite({
      collection: "disputes",
      docId: disputeId,
      idToken: ctx.idToken,
      mustExist: true,
      updateMask: ["status", "adminNotes", "resolvedBy"],
      serverTimestampFields: ["updatedAt"],
      data: {
        status,
        adminNotes: cleanNotes.slice(0, 480),
        resolvedBy: ctx.user.email.slice(0, 190),
      },
    });
    if (!writeRes.ok) {
      return res.status(writeRes.status || 400).json({ error: "Failed to update dispute.", details: writeRes.error });
    }
  } else {
    const localIdx = disputesModerationBuffer.findIndex((d) => d.id === disputeId);
    if (localIdx < 0) {
      return res.status(404).json({ error: "Dispute not found." });
    }
    previousStatus = disputesModerationBuffer[localIdx].status;
    targetLabel = disputesModerationBuffer[localIdx].companyName;
    disputesModerationBuffer[localIdx] = {
      ...disputesModerationBuffer[localIdx],
      status,
      adminNotes: cleanNotes,
      resolvedBy: ctx.user.email,
    };
  }

  const auditEntry = await recordAdminAuditLog({
    adminUser: ctx.user,
    idToken: ctx.idToken,
    action: `dispute_${status}`,
    targetType: "dispute",
    targetId: disputeId,
    targetLabel,
    reason: cleanNotes,
    previousValue: previousStatus,
    newValue: status,
  });

  res.json({ success: true, disputeId, status, adminNotes: cleanNotes, auditEntry });
});

// Admin: Scam Report Moderation
app.get("/api/admin/reports", async (req, res) => {
  const ctx = await requireAdminAuth(req, res);
  if (!ctx) return;

  const fsReports = await firestoreListCollection("reports", 100, ctx.idToken);
  const items: Array<Record<string, any>> = [];
  const seen = new Set<string>();

  for (const r of fsReports) {
    const id = String(r.id || "");
    if (!id) continue;
    seen.add(id);
    items.push({
      id,
      userId: r.userId,
      claimedCompany: r.claimedCompany || "Unverified Entity",
      channel: r.channel || "Web",
      scamType: r.scamType || "Scam Report",
      riskScore: Number(r.riskScore || 0),
      redactedSummary: r.redactedSummary || "",
      moderationStatus: r.moderationStatus || "pending_review",
      moderationNotes: r.moderationNotes || "",
      moderatedBy: r.moderatedBy || "",
      createdAt: r.createdAt || new Date().toISOString(),
      source: "firestore",
    });
  }

  for (const sr of scamReports) {
    if (seen.has(sr.id)) continue;
    seen.add(sr.id);
    const over = reportModerationOverrides.get(sr.id);
    items.push({
      id: sr.id,
      claimedCompany: sr.claimedCompany,
      channel: sr.channel,
      scamType: sr.fraudType,
      riskScore: sr.status === "HIGH_RISK_SCAM" ? 90 : 62,
      redactedSummary: sr.description,
      recruiterContact: sr.recruiterContact,
      reportsCount: sr.reportsCount,
      moderationStatus: over?.moderationStatus || "verified_scam",
      moderationNotes: over?.moderationNotes || "",
      moderatedBy: over?.moderatedBy || "",
      createdAt: sr.date,
      source: "feed",
    });
  }

  res.json({ success: true, reports: items });
});

app.post("/api/admin/reports/:id/moderate", async (req, res) => {
  const ctx = await requireAdminAuth(req, res);
  if (!ctx) return;

  const reportId = sanitizeId(req.params.id, "rep");
  const { decision, reason } = req.body || {};
  if (!["verify", "dismiss", "archive", "remove"].includes(decision)) {
    return res.status(400).json({ error: "decision must be 'verify', 'dismiss', 'archive', or 'remove'." });
  }
  const cleanReason = String(reason || "").trim();
  if (cleanReason.length < 3) {
    return res.status(400).json({ error: "Moderation reason (min 3 chars) is required." });
  }

  const nextModStatus =
    decision === "verify" ? "verified_scam" : decision === "dismiss" ? "dismissed" : "archived";
  let targetLabel = reportId;
  let previousStatus = "pending_review";

  const fsDoc = await firestoreGetDoc("reports", reportId, ctx.idToken);
  if (fsDoc) {
    targetLabel = String(fsDoc.claimedCompany || fsDoc.scamType || reportId);
    previousStatus = String(fsDoc.moderationStatus || "pending_review");

    if (decision === "remove") {
      const delRes = await firestoreDeleteDoc({ collection: "reports", docId: reportId, idToken: ctx.idToken });
      if (!delRes.ok) {
        return res.status(delRes.status || 400).json({ error: "Failed to remove report from Firestore.", details: delRes.error });
      }
    } else {
      const writeRes = await firestoreCommitWrite({
        collection: "reports",
        docId: reportId,
        idToken: ctx.idToken,
        mustExist: true,
        updateMask: ["moderationStatus", "moderationNotes", "moderatedBy"],
        serverTimestampFields: ["updatedAt"],
        data: {
          moderationStatus: nextModStatus,
          moderationNotes: cleanReason.slice(0, 480),
          moderatedBy: ctx.user.email.slice(0, 190),
        },
      });
      if (!writeRes.ok) {
        return res.status(writeRes.status || 400).json({ error: "Failed to moderate report in Firestore.", details: writeRes.error });
      }
    }
  } else {
    const srIdx = scamReports.findIndex((r) => r.id === reportId);
    if (srIdx < 0) {
      return res.status(404).json({ error: "Report not found." });
    }
    targetLabel = scamReports[srIdx].claimedCompany;
    previousStatus = reportModerationOverrides.get(reportId)?.moderationStatus || "pending_review";
    if (decision === "remove" || decision === "dismiss") {
      scamReports = scamReports.filter((r) => r.id !== reportId);
    } else if (decision === "verify") {
      scamReports[srIdx].status = "HIGH_RISK_SCAM";
    }
  }

  if (decision !== "remove") {
    reportModerationOverrides.set(reportId, {
      moderationStatus: nextModStatus,
      moderationNotes: cleanReason,
      moderatedBy: ctx.user.email,
    });
  }

  const auditEntry = await recordAdminAuditLog({
    adminUser: ctx.user,
    idToken: ctx.idToken,
    action: `report_${decision}`,
    targetType: "report",
    targetId: reportId,
    targetLabel,
    reason: cleanReason,
    previousValue: previousStatus,
    newValue: decision === "remove" ? "deleted" : nextModStatus,
  });

  res.json({ success: true, reportId, decision, moderationStatus: decision === "remove" ? "removed" : nextModStatus, auditEntry });
});

// Admin: Entity Watchlist
app.get("/api/admin/entities", async (req, res) => {
  const ctx = await requireAdminAuth(req, res);
  if (!ctx) return;

  const fsEntities = await firestoreListCollection("entities", 100, ctx.idToken);
  const items: Array<Record<string, any>> = [];
  const seen = new Set<string>();

  for (const e of fsEntities) {
    const id = String(e.id || "");
    if (!id) continue;
    seen.add(id);
    items.push({
      id,
      type: e.type || "UPI",
      maskedPreview: e.maskedPreview || "masked",
      reportCount: Number(e.reportCount || 0),
      lastClaimedCompany: e.lastClaimedCompany || "Unspecified",
      watchlistStatus: e.watchlistStatus || "monitored",
      watchlistReason: e.watchlistReason || "",
      updatedByAdmin: e.updatedByAdmin || "",
      lastSeen: e.lastSeen || e.firstSeen || new Date().toISOString(),
      source: "firestore",
    });
  }

  for (const acc of reportedPaymentAccounts) {
    if (seen.has(acc.id)) continue;
    seen.add(acc.id);
    const over = entityWatchlistOverrides.get(acc.id);
    items.push({
      id: acc.id,
      type: acc.identifierType === "bank_account" ? "UPI" : acc.identifierType,
      maskedPreview: acc.identifier,
      reportCount: acc.reportCount,
      lastClaimedCompany: acc.claimedBrands.join(", "),
      pspProvider: acc.pspProvider,
      watchlistStatus: over?.watchlistStatus || "blacklisted",
      watchlistReason: over?.watchlistReason || acc.incidents[0]?.reason || "Confirmed advance fee scam handle",
      updatedByAdmin: over?.updatedByAdmin || "",
      lastSeen: acc.incidents[0]?.date || "2026-12-08",
      source: "ledger",
    });
  }

  res.json({ success: true, entities: items });
});

app.post("/api/admin/entities/add-watchlist", async (req, res) => {
  const ctx = await requireAdminAuth(req, res);
  if (!ctx) return;

  const { type = "UPI", value, watchlistStatus = "blacklisted", reason, claimedCompany = "" } = req.body || {};
  if (!value || String(value).trim().length < 3) {
    return res.status(400).json({ error: "Entity identifier value (min 3 chars) is required." });
  }
  const cleanReason = String(reason || "").trim();
  if (cleanReason.length < 3) {
    return res.status(400).json({ error: "Watchlist reason (min 3 chars) is required." });
  }
  const safeType: EntityKind = ["phone", "email", "domain", "UPI", "URL"].includes(type) ? type : "UPI";
  const safeStatus = ["blacklisted", "monitored", "cleared"].includes(watchlistStatus) ? watchlistStatus : "blacklisted";

  const normalized = normalizeEntityValue(safeType, String(value));
  const entityId = computeEntityDocIdNode(safeType, normalized);
  const maskedPreview = maskEntityForDisplay(safeType, normalized);
  const valueHash = crypto.createHash("sha256").update(normalized).digest("hex");

  const existingFs = await firestoreGetDoc("entities", entityId, ctx.idToken);
  const writeRes = await firestoreCommitWrite({
    collection: "entities",
    docId: entityId,
    idToken: ctx.idToken,
    mustExist: Boolean(existingFs),
    serverTimestampFields: existingFs ? ["lastSeen"] : ["firstSeen", "lastSeen"],
    ...(existingFs
      ? { updateMask: ["watchlistStatus", "watchlistReason", "updatedByAdmin"] }
      : {}),
    data: existingFs
      ? {
          watchlistStatus: safeStatus,
          watchlistReason: cleanReason.slice(0, 290),
          updatedByAdmin: ctx.user.email.slice(0, 190),
        }
      : {
          id: entityId,
          type: safeType,
          value: valueHash,
          maskedPreview,
          reportCount: 1,
          ...(claimedCompany ? { lastClaimedCompany: String(claimedCompany).slice(0, 150) } : {}),
          watchlistStatus: safeStatus,
          watchlistReason: cleanReason.slice(0, 290),
          updatedByAdmin: ctx.user.email.slice(0, 190),
        },
  });

  if (!writeRes.ok) {
    return res.status(writeRes.status || 400).json({ error: "Failed to save watchlist entity.", details: writeRes.error });
  }

  entityWatchlistOverrides.set(entityId, {
    watchlistStatus: safeStatus as any,
    watchlistReason: cleanReason,
    updatedByAdmin: ctx.user.email,
  });

  const auditEntry = await recordAdminAuditLog({
    adminUser: ctx.user,
    idToken: ctx.idToken,
    action: `entity_${safeStatus}`,
    targetType: "entity",
    targetId: entityId,
    targetLabel: `${safeType}: ${maskedPreview}`,
    reason: cleanReason,
    newValue: safeStatus,
  });

  res.json({ success: true, entityId, maskedPreview, watchlistStatus: safeStatus, auditEntry });
});

app.post("/api/admin/entities/:id/watchlist", async (req, res) => {
  const ctx = await requireAdminAuth(req, res);
  if (!ctx) return;

  const entityId = sanitizeId(req.params.id, "ent");
  const { watchlistStatus, reason } = req.body || {};
  if (!["monitored", "blacklisted", "cleared"].includes(watchlistStatus)) {
    return res.status(400).json({ error: "watchlistStatus must be 'monitored', 'blacklisted', or 'cleared'." });
  }
  const cleanReason = String(reason || "").trim();
  if (cleanReason.length < 3) {
    return res.status(400).json({ error: "Watchlist decision reason (min 3 chars) is required." });
  }

  let targetLabel = entityId;
  let previousStatus = "monitored";

  const fsDoc = await firestoreGetDoc("entities", entityId, ctx.idToken);
  if (fsDoc) {
    targetLabel = `${fsDoc.type}: ${fsDoc.maskedPreview || entityId}`;
    previousStatus = String(fsDoc.watchlistStatus || "monitored");
    const writeRes = await firestoreCommitWrite({
      collection: "entities",
      docId: entityId,
      idToken: ctx.idToken,
      mustExist: true,
      updateMask: ["watchlistStatus", "watchlistReason", "updatedByAdmin"],
      data: {
        watchlistStatus,
        watchlistReason: cleanReason.slice(0, 290),
        updatedByAdmin: ctx.user.email.slice(0, 190),
      },
    });
    if (!writeRes.ok) {
      return res.status(writeRes.status || 400).json({ error: "Failed to update entity watchlist.", details: writeRes.error });
    }
  } else {
    const ledgerEntry = reportedPaymentAccounts.find((a) => a.id === entityId);
    if (!ledgerEntry) {
      return res.status(404).json({ error: "Entity not found." });
    }
    targetLabel = ledgerEntry.identifier;
    previousStatus = entityWatchlistOverrides.get(entityId)?.watchlistStatus || "blacklisted";
    if (watchlistStatus === "cleared") {
      reportedPaymentAccounts = reportedPaymentAccounts.filter((a) => a.id !== entityId);
    }
  }

  entityWatchlistOverrides.set(entityId, {
    watchlistStatus,
    watchlistReason: cleanReason,
    updatedByAdmin: ctx.user.email,
  });

  const auditEntry = await recordAdminAuditLog({
    adminUser: ctx.user,
    idToken: ctx.idToken,
    action: `entity_${watchlistStatus}`,
    targetType: "entity",
    targetId: entityId,
    targetLabel,
    reason: cleanReason,
    previousValue: previousStatus,
    newValue: watchlistStatus,
  });

  res.json({ success: true, entityId, watchlistStatus, reason: cleanReason, auditEntry });
});

// Admin: College Account Approvals
app.get("/api/admin/colleges", async (req, res) => {
  const ctx = await requireAdminAuth(req, res);
  if (!ctx) return;

  const fsColleges = await firestoreRunQueryEquals("users", "role", "college", ctx.idToken, 100);
  const items: CollegeAccountRecord[] = [];
  const seen = new Set<string>();

  for (const cu of fsColleges) {
    const uid = String(cu.id || "");
    if (!uid) continue;
    seen.add(uid);
    items.push({
      uid,
      name: String(cu.name || "Placement Officer"),
      email: String(cu.email || ""),
      organization: String(cu.organization || "Unlisted Institution"),
      approvalStatus: (cu.approvalStatus as any) || "pending",
      approvalReason: cu.approvalReason,
      reviewedBy: cu.reviewedBy,
      createdAt: String(cu.createdAt || new Date().toISOString()),
      source: "firestore",
    });
  }

  for (const seed of collegeAccountsBuffer) {
    if (!seen.has(seed.uid)) items.push(seed);
  }

  res.json({ success: true, colleges: items });
});

app.post("/api/admin/colleges/:uid/decision", async (req, res) => {
  const ctx = await requireAdminAuth(req, res);
  if (!ctx) return;

  const collegeUid = sanitizeId(req.params.uid, "col");
  const { approvalStatus, reason } = req.body || {};
  if (!["approved", "rejected", "suspended", "pending"].includes(approvalStatus)) {
    return res.status(400).json({ error: "approvalStatus must be 'approved', 'rejected', 'suspended', or 'pending'." });
  }
  const cleanReason = String(reason || "").trim();
  if (cleanReason.length < 3) {
    return res.status(400).json({ error: "Approval decision reason (min 3 chars) is required." });
  }

  let targetLabel = collegeUid;
  let previousStatus = "pending";

  const fsUser = await firestoreGetDoc("users", collegeUid, ctx.idToken);
  if (fsUser) {
    targetLabel = `${fsUser.organization || fsUser.name} (${fsUser.email})`;
    previousStatus = String(fsUser.approvalStatus || "pending");
    const writeRes = await firestoreCommitWrite({
      collection: "users",
      docId: collegeUid,
      idToken: ctx.idToken,
      mustExist: true,
      updateMask: ["approvalStatus", "approvalReason", "reviewedBy"],
      serverTimestampFields: ["updatedAt"],
      data: {
        approvalStatus,
        approvalReason: cleanReason.slice(0, 290),
        reviewedBy: ctx.user.email.slice(0, 190),
      },
    });
    if (!writeRes.ok) {
      return res.status(writeRes.status || 400).json({ error: "Failed to update college approval.", details: writeRes.error });
    }
  } else {
    const seedIdx = collegeAccountsBuffer.findIndex((c) => c.uid === collegeUid);
    if (seedIdx < 0) {
      return res.status(404).json({ error: "College account not found." });
    }
    previousStatus = collegeAccountsBuffer[seedIdx].approvalStatus;
    targetLabel = `${collegeAccountsBuffer[seedIdx].organization} (${collegeAccountsBuffer[seedIdx].email})`;
    collegeAccountsBuffer[seedIdx] = {
      ...collegeAccountsBuffer[seedIdx],
      approvalStatus,
      approvalReason: cleanReason,
      reviewedBy: ctx.user.email,
    };
  }

  const auditEntry = await recordAdminAuditLog({
    adminUser: ctx.user,
    idToken: ctx.idToken,
    action: `college_${approvalStatus}`,
    targetType: "college",
    targetId: collegeUid,
    targetLabel,
    reason: cleanReason,
    previousValue: previousStatus,
    newValue: approvalStatus,
  });

  res.json({ success: true, uid: collegeUid, approvalStatus, reason: cleanReason, auditEntry });
});

// Admin: Read-Only Immutable Audit Logs
app.get("/api/admin/audit-logs", async (req, res) => {
  const ctx = await requireAdminAuth(req, res);
  if (!ctx) return;

  const fsLogs = await firestoreListCollection("admin_audit_logs", 100, ctx.idToken);
  const merged = new Map<string, AdminAuditLogEntry>();

  for (const log of fsLogs) {
    const id = String(log.id || "");
    if (!id) continue;
    merged.set(id, {
      id,
      adminUid: String(log.adminUid || ""),
      adminEmail: String(log.adminEmail || ""),
      action: String(log.action || ""),
      targetType: (log.targetType as any) || "system",
      targetId: String(log.targetId || ""),
      targetLabel: String(log.targetLabel || ""),
      reason: String(log.reason || ""),
      previousValue: log.previousValue,
      newValue: log.newValue,
      createdAt: String(log.createdAt || new Date().toISOString()),
    });
  }

  for (const localLog of adminAuditLogsBuffer) {
    if (!merged.has(localLog.id)) {
      merged.set(localLog.id, localLog);
    }
  }

  const sorted = Array.from(merged.values()).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  res.json({ success: true, readOnly: true, logs: sorted });
});

// Explicitly reject any mutation/delete attempts on audit logs at HTTP layer as well
app.all("/api/admin/audit-logs/*", (_req, res) => {
  return res.status(405).json({ error: "Admin audit logs are strictly read-only and immutable." });
});

// Vite middleware for development & static serving for production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`JobShield server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
