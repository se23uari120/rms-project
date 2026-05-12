import api from "./api";

export type CandidateStage = "PROFILE_SCREENING"|"SHORTLISTED"|"PHONE_SCREEN"|"TECHNICAL_ROUND"|"HR_ROUND"|"FINAL_ROUND"|"OFFER_SENT"|"OFFER_ACCEPTED"|"JOINED"|"REJECTED"|"WITHDRAWN";
export type CandidateSource = "LINKEDIN"|"NAUKRI"|"INDEED"|"REFERRAL"|"VENDOR"|"DIRECT"|"CAMPUS"|"OTHER";

export interface Candidate {
  id: string; firstName: string; lastName: string; email: string; phone?: string;
  location?: string; currentTitle?: string; currentCompany?: string;
  totalExperience?: number; noticePeriod?: number; expectedSalary?: number;
  currentSalary?: number; currency: string; linkedinUrl?: string; portfolioUrl?: string;
  resumeUrl?: string; skills: string[]; source: CandidateSource; rating?: number;
  tags: string[]; summary?: string; createdAt: string; updatedAt: string;
  createdBy: { id: string; firstName: string; lastName: string };
  applications?: Application[];
  notes?: Note[];
  _count?: { applications: number; notes: number };
}

export interface Application {
  id: string; stage: CandidateStage; createdAt: string;
  job: { id: string; title: string; code: string; department?: string; location?: string; status?: string };
}

export interface Note {
  id: string; content: string; createdAt: string;
  author: { id: string; firstName: string; lastName: string };
}

export interface CandidatesResponse { data: Candidate[]; total: number; page: number; limit: number; totalPages: number; }
export interface CandidateStats { total: number; byStage: any[]; bySource: any[]; }
export interface CreateCandidatePayload { firstName: string; lastName: string; email: string; phone?: string; location?: string; currentTitle?: string; currentCompany?: string; totalExperience?: number; noticePeriod?: number; expectedSalary?: number; currentSalary?: number; currency?: string; skills?: string[]; source?: CandidateSource; rating?: number; tags?: string[]; summary?: string; }

export const candidatesApi = {
  getAll:      (q: any = {}) => api.get<CandidatesResponse>("/candidates", { params: q }).then(r => r.data),
  semanticSearch: (q: string, limit: number = 20) => api.get<CandidatesResponse>("/candidates/semantic-search", { params: { q, limit } }).then(r => r.data),
  getOne:      (id: string) => api.get<Candidate>(`/candidates/${id}`).then(r => r.data),
  getStats:    () => api.get<CandidateStats>("/candidates/stats").then(r => r.data),
  create:      (payload: CreateCandidatePayload) => api.post<Candidate>("/candidates", payload).then(r => r.data),
  update:      (id: string, payload: Partial<CreateCandidatePayload>) => api.put<Candidate>(`/candidates/${id}`, payload).then(r => r.data),
  delete:      (id: string) => api.delete(`/candidates/${id}`).then(r => r.data),
  addNote:     (id: string, content: string) => api.post(`/candidates/${id}/notes`, { content }).then(r => r.data),
  applyToJob:  (id: string, jobId: string) => api.post(`/candidates/${id}/apply`, { jobId }).then(r => r.data),
  updateStage: (id: string, jobId: string, stage: CandidateStage) => api.put(`/candidates/${id}/jobs/${jobId}/stage`, { stage }).then(r => r.data),
};

export const STAGE_LABELS: Record<CandidateStage, string> = {
  PROFILE_SCREENING: "Profile Screening", SHORTLISTED: "Shortlisted", PHONE_SCREEN: "Phone Screen",
  TECHNICAL_ROUND: "Technical Round", HR_ROUND: "HR Round", FINAL_ROUND: "Final Round",
  OFFER_SENT: "Offer Sent", OFFER_ACCEPTED: "Offer Accepted", JOINED: "Joined",
  REJECTED: "Rejected", WITHDRAWN: "Withdrawn",
};
export const STAGE_COLORS: Record<CandidateStage, string> = {
  PROFILE_SCREENING: "bg-gray-100 text-gray-600", SHORTLISTED: "bg-blue-100 text-blue-700",
  PHONE_SCREEN: "bg-indigo-100 text-indigo-700", TECHNICAL_ROUND: "bg-purple-100 text-purple-700",
  HR_ROUND: "bg-pink-100 text-pink-700", FINAL_ROUND: "bg-orange-100 text-orange-700",
  OFFER_SENT: "bg-yellow-100 text-yellow-700", OFFER_ACCEPTED: "bg-teal-100 text-teal-700",
  JOINED: "bg-green-100 text-green-700", REJECTED: "bg-red-100 text-red-600", WITHDRAWN: "bg-gray-100 text-gray-500",
};
export const SOURCE_LABELS: Record<CandidateSource, string> = {
  LINKEDIN: "LinkedIn", NAUKRI: "Naukri", INDEED: "Indeed", REFERRAL: "Referral",
  VENDOR: "Vendor", DIRECT: "Direct", CAMPUS: "Campus", OTHER: "Other",
};
export const ALL_STAGES = Object.keys(STAGE_LABELS) as CandidateStage[];
export const ALL_SOURCES = Object.keys(SOURCE_LABELS) as CandidateSource[];
