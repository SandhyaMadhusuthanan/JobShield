import { CandidateResume, JobApplicationSubmission } from "../types";

const RESUME_STORAGE_KEY = "jobshield_candidate_resume_v1";
const APPLICATIONS_STORAGE_KEY = "jobshield_applications_history_v1";

// Default initial sample candidate profile for quick exploration
const DEFAULT_SAMPLE_RESUME: CandidateResume = {
  id: "res-sample-01",
  fullName: "Aarav Sharma",
  email: "candidate.demo@example.com",
  phone: "+91 98450 12345",
  titleOrDomain: "Full Stack Engineer & Cloud Systems Developer",
  experienceYears: "3 Years",
  skills: ["React", "TypeScript", "Node.js", "Python", "AWS / GCP", "REST & GraphQL APIs", "Cybersecurity Basics"],
  education: "B.Tech in Computer Science & Engineering (2023)",
  fileName: "Sandhya_Madhu_Resume_2026.pdf",
  fileSize: "184 KB",
  fileType: "application/pdf",
  uploadedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  summary: "Results-driven Software Engineer with 3+ years experience building responsive web applications, secure cloud backends, and microservices architectures. Passionate about AI-assisted workflows and secure distributed engineering.",
  linkedinUrl: "https://linkedin.com/in/sandhya-madhu",
  portfolioUrl: "https://github.com/sandhya-madhu",
};

export function loadCandidateResume(): CandidateResume | null {
  return null;
}

export function saveCandidateResume(_resume: CandidateResume): void {
  // Deprecated local cache; Candidate resumes now persist in Firebase Firestore (`resumes/{uid}`).
}

export function deleteCandidateResume(): void {
  // Deprecated local cache; Candidate resumes now delete directly from Firebase Firestore (`resumes/{uid}`).
}

export function loadApplicationSubmissions(): JobApplicationSubmission[] {
  return [];
}

export function saveApplicationSubmission(_app: JobApplicationSubmission): void {
  // Deprecated local cache; Direct applications now persist in Firebase Firestore (`applications`).
}
