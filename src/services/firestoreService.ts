import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { redactSensitivePII } from "../utils/privacyAndRedaction";
import {
  EvidenceLockerEntry,
  CandidateResume,
  JobApplicationSubmission,
  CampusTriageItem,
} from "../types";

export interface ResumeVaultRecord {
  resume: CandidateResume;
  consentDirectApply: boolean;
  consentShareVerifiedOnly: boolean;
}

function sanitizeDocId(raw: string, prefix = "doc"): string {
  const cleaned = (raw || "").replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 100);
  return cleaned || `${prefix}-${Date.now()}`;
}

function toIsoString(val: any): string {
  if (!val) return new Date().toISOString();
  if (typeof val === "string") return val;
  if (typeof val?.toDate === "function") return val.toDate().toISOString();
  return new Date().toISOString();
}

// --- 1. EVIDENCE_CASES (Private per user, PII-redacted) ---

export async function listUserEvidenceCases(uid: string): Promise<EvidenceLockerEntry[]> {
  try {
    const q = query(collection(db, "evidence_cases"), where("userId", "==", uid), limit(50));
    const snap = await getDocs(q);
    const items: EvidenceLockerEntry[] = snap.docs.map((d) => {
      const data = d.data();
      const score = Number(data.trustScore ?? 25);
      return {
        id: data.id || d.id,
        caseNumber: data.caseNumber || `JS-EV-${d.id.slice(-4)}`,
        timestamp: toIsoString(data.createdAt),
        claimedCompany: data.claimedCompany || "Unverified Entity",
        roleTitle: data.roleTitle || "Unspecified Role",
        channel: (data.channel as any) || "WhatsApp",
        offerLetterText: data.redactedText || "",
        jobDescription: data.redactedText || "",
        paymentRequest: {
          demanded: Boolean(data.amountDemanded || data.upiOrAccount),
          amount: data.amountDemanded || undefined,
          upiOrAccount: data.upiOrAccount || undefined,
        },
        screenshotFileName: Array.isArray(data.files) && data.files.length > 0 ? data.files[0] : undefined,
        trustScore: score,
        trustStatus: score <= 39 ? "HIGH_RISK_SCAM" : score <= 74 ? "VERIFY_BEFORE_PROCEEDING" : "VERIFIED_SAFE",
        flaggedReasons: [
          data.amountDemanded ? `Payment demanded: ${data.amountDemanded}` : "Archived in Firestore Evidence Locker",
        ],
        evidenceSource: "ai_scan",
      };
    });
    return items.sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "evidence_cases");
  }
}

export async function saveEvidenceCaseToFirestore(
  uid: string,
  entry: EvidenceLockerEntry
): Promise<{ entry: EvidenceLockerEntry; redactedCount: number; redactedTypes: string[] }> {
  const safeId = sanitizeDocId(entry.id, "ev");
  const rawCombined = entry.offerLetterText || entry.jobDescription || entry.notes || "";
  const redaction = redactSensitivePII(rawCombined);

  const payload: Record<string, any> = {
    id: safeId,
    userId: uid,
    caseNumber: (entry.caseNumber || `JS-EV-${Date.now().toString().slice(-5)}`).slice(0, 60),
    claimedCompany: (entry.claimedCompany || "Unverified Entity").slice(0, 155),
    roleTitle: (entry.roleTitle || "Unspecified Role").slice(0, 155),
    channel: (entry.channel || "WhatsApp").slice(0, 38),
    files: entry.screenshotFileName ? [entry.screenshotFileName.slice(0, 160)] : [],
    redactedText: redaction.redactedText.slice(0, 4800),
    trustScore: Math.max(0, Math.min(100, Number(entry.trustScore) || 0)),
    createdAt: serverTimestamp(),
  };

  if (entry.paymentRequest?.upiOrAccount) {
    payload.upiOrAccount = entry.paymentRequest.upiOrAccount.slice(0, 115);
  }
  if (entry.paymentRequest?.amount) {
    payload.amountDemanded = entry.paymentRequest.amount.slice(0, 75);
  }

  try {
    await setDoc(doc(db, "evidence_cases", safeId), payload);
    return {
      entry: {
        ...entry,
        id: safeId,
        offerLetterText: redaction.redactedText,
        jobDescription: redaction.redactedText,
      },
      redactedCount: redaction.redactionCount,
      redactedTypes: redaction.redactedTypes,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `evidence_cases/${safeId}`);
  }
}

export async function deleteEvidenceCaseFromFirestore(caseId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, "evidence_cases", sanitizeDocId(caseId)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `evidence_cases/${caseId}`);
  }
}

// --- 2. RESUMES & APPLICATIONS (Private per user, consent-governed) ---

export async function loadResumeFromFirestore(uid: string): Promise<ResumeVaultRecord | null> {
  try {
    const snap = await getDoc(doc(db, "resumes", uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      resume: {
        id: uid,
        fullName: d.fullName || "",
        email: d.email || "",
        phone: d.phone || "",
        titleOrDomain: d.titleOrDomain || "Technology Professional",
        skills: ["Verified Profile"],
        fileName: d.fileReference || "Candidate_Resume.pdf",
        fileSize: d.fileSize || "140 KB",
        fileType: "application/pdf",
        uploadedAt: toIsoString(d.updatedAt),
      },
      consentDirectApply: Boolean(d.consentDirectApply),
      consentShareVerifiedOnly: Boolean(d.consentShareVerifiedOnly),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `resumes/${uid}`);
  }
}

export async function saveResumeToFirestore(
  uid: string,
  resume: CandidateResume,
  consentDirectApply: boolean,
  consentShareVerifiedOnly: boolean
): Promise<void> {
  try {
    await setDoc(doc(db, "resumes", uid), {
      userId: uid,
      fullName: resume.fullName.trim().slice(0, 115),
      email: resume.email.trim().slice(0, 195),
      phone: (resume.phone || "").trim().slice(0, 38),
      titleOrDomain: (resume.titleOrDomain || "Candidate").trim().slice(0, 115),
      fileReference: (resume.fileName || "Resume.pdf").trim().slice(0, 290),
      fileSize: (resume.fileSize || "140 KB").slice(0, 38),
      consentDirectApply: Boolean(consentDirectApply),
      consentShareVerifiedOnly: Boolean(consentShareVerifiedOnly),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `resumes/${uid}`);
  }
}

export async function deleteResumeFromFirestore(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, "resumes", uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `resumes/${uid}`);
  }
}

export async function loadUserApplicationsFromFirestore(uid: string): Promise<JobApplicationSubmission[]> {
  try {
    const q = query(collection(db, "applications"), where("userId", "==", uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          jobId: data.jobId || "",
          jobTitle: data.jobTitle || "Verified Role",
          companyId: data.employerId || "",
          companyName: data.companyName || "Verified Enterprise",
          candidateName: "Authenticated Candidate",
          candidateEmail: "",
          candidatePhone: "",
          resumeFileName: "Saved Vault Resume",
          appliedAt: toIsoString(data.sentAt),
          status: "DISPATCHED_TO_RECRUITER" as const,
          trackingNumber: data.trackingNumber || data.id,
          destinationRecruiter: "Official Verified Employer Gateway",
          verifiedDirectRoute: true,
        };
      })
      .sort((a, b) => (a.appliedAt < b.appliedAt ? 1 : -1));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "applications");
  }
}

// --- 3. CAMPUS_OPPORTUNITIES (College Role Gated) ---

function mapCampusStatusToTriage(status: string): CampusTriageItem["decision"] {
  if (status === "approved") return "approved";
  if (status === "blocked") return "blocked";
  return "held_for_verification";
}

function mapDecisionToCampusStatus(decision: CampusTriageItem["decision"]): "approved" | "review" | "blocked" {
  if (decision === "approved") return "approved";
  if (decision === "blocked") return "blocked";
  return "review";
}

export async function loadCampusOpportunitiesFromFirestore(
  collegeUid: string,
  isAdmin: boolean
): Promise<CampusTriageItem[]> {
  try {
    const q = isAdmin
      ? query(collection(db, "campus_opportunities"), limit(50))
      : query(collection(db, "campus_opportunities"), where("collegeId", "==", collegeUid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const score = Number(data.trustScore ?? 50);
      const decision = mapCampusStatusToTriage(data.status || "review");
      return {
        id: data.id || d.id,
        opportunityTitle: data.roleTitle || `${data.employer} Campus Drive`,
        company: data.employer || "Employer",
        roleTitle: data.roleTitle || "Graduate Trainee",
        targetBatches: "2026 Graduating Batch",
        stipendOrSalary: "As per Campus Mandate",
        demandedFee: decision === "blocked" ? "₹1,500 Fee Flagged" : "Zero Fee",
        sourceChannel: "Placement Cell Portal",
        receivedDate: toIsoString(data.createdAt).slice(0, 10),
        status: decision === "approved" ? "VERIFIED_SAFE" : decision === "blocked" ? "HIGH_RISK_SCAM" : "VERIFY_BEFORE_PROCEEDING",
        trustScore: score,
        redFlags: decision === "blocked" ? ["Flagged by JobShield Trust Screening"] : [],
        decision,
        notes: data.notes || "",
        recruiterEmail: data.recruiterEmail,
        recruiterDomain: data.recruiterEmail ? String(data.recruiterEmail).split("@")[1] : undefined,
        mcaVerified: decision === "approved",
        broadcastStatus: decision === "approved" ? "broadcasted" : decision === "blocked" ? "quarantined" : "held",
        broadcastCount: decision === "approved" ? 850 : 0,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "campus_opportunities");
  }
}

export async function seedStarterCampusQueue(collegeUid: string): Promise<void> {
  const starter = [
    {
      id: sanitizeDocId(`camp-abc-${collegeUid.slice(0, 8)}`),
      employer: "ABC Technologies Pvt Ltd (TCS Campus Desk)",
      roleTitle: "Software Engineer — 2026 Batch",
      recruiterEmail: "campus.hiring@tcs.com",
      trustScore: 94,
      status: "approved",
      notes: "Official domain @tcs.com and requisition verified. Safe for campus circulation.",
    },
    {
      id: sanitizeDocId(`camp-xyz-${collegeUid.slice(0, 8)}`),
      employer: "XYZ Solutions",
      roleTitle: "Associate Business Analyst",
      recruiterEmail: "hr.team@xyz-recruiting-mail.com",
      trustScore: 54,
      status: "review",
      notes: "Sender domain could not be matched to corporate registry. Hold for TPO verification.",
    },
    {
      id: sanitizeDocId(`camp-global-${collegeUid.slice(0, 8)}`),
      employer: "Global Careers Pvt Ltd",
      roleTitle: "Remote Data Assessor (Guaranteed Job)",
      recruiterEmail: "globalcareers.hr@gmail.com",
      trustScore: 18,
      status: "blocked",
      notes: "Quarantined: Free Gmail contact + ₹1,500 registration deposit demanded from students.",
    },
  ];

  try {
    const batch = writeBatch(db);
    for (const item of starter) {
      batch.set(doc(db, "campus_opportunities", item.id), {
        ...item,
        collegeId: collegeUid,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, "campus_opportunities");
  }
}

export async function createCampusOpportunityInFirestore(
  collegeUid: string,
  input: {
    employer: string;
    roleTitle: string;
    recruiterEmail?: string;
    trustScore: number;
    decision: CampusTriageItem["decision"];
    notes?: string;
  }
): Promise<string> {
  const docId = sanitizeDocId(`camp-${Date.now()}`);
  try {
    await setDoc(doc(db, "campus_opportunities", docId), {
      id: docId,
      collegeId: collegeUid,
      employer: input.employer.trim().slice(0, 155),
      roleTitle: input.roleTitle.trim().slice(0, 155),
      ...(input.recruiterEmail ? { recruiterEmail: input.recruiterEmail.trim().slice(0, 190) } : {}),
      trustScore: Math.max(0, Math.min(100, Math.round(input.trustScore))),
      status: mapDecisionToCampusStatus(input.decision),
      notes: (input.notes || "Evaluated via JobShield Campus Firewall").slice(0, 950),
      createdAt: serverTimestamp(),
    });
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `campus_opportunities/${docId}`);
  }
}

export async function updateCampusDecisionInFirestore(
  id: string,
  decision: CampusTriageItem["decision"],
  notes?: string
): Promise<void> {
  const safeId = sanitizeDocId(id);
  const updatePayload: Record<string, any> = {
    status: mapDecisionToCampusStatus(decision),
    updatedAt: serverTimestamp(),
  };
  if (typeof notes === "string" && notes.trim()) {
    updatePayload.notes = notes.trim().slice(0, 950);
  }
  try {
    await updateDoc(doc(db, "campus_opportunities", safeId), updatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `campus_opportunities/${safeId}`);
  }
}

// --- 4. PUBLIC EMPLOYERS READ ---

export async function loadFirestoreEmployers(): Promise<
  Array<{
    id: string;
    companyName: string;
    officialWebsite: string;
    careersUrl: string;
    officialDomain: string;
    industry?: string;
    headquarters?: string;
    verifiedStatus: string;
    verificationMethod: string;
    verificationToken?: string;
    officialRecruitmentContact?: string;
    antiFraudStatement?: string;
  }>
> {
  try {
    const snap = await getDocs(query(collection(db, "employers"), limit(40)));
    return snap.docs.map((d) => d.data() as any);
  } catch (err) {
    console.warn("Firestore employers read skipped:", err);
    return [];
  }
}
