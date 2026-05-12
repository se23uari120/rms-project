import api from "./api";

export type JobStatus = "DRAFT" | "OPEN" | "ON_HOLD" | "CLOSED" | "CANCELLED";
export type JobType = "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP" | "FREELANCE";
export type ExperienceLevel = "ENTRY" | "MID" | "SENIOR" | "LEAD" | "MANAGER" | "DIRECTOR";

export interface Job {
  id: string; title: string; code: string; department: string; location: string;
  jobType: JobType; experienceLevel: ExperienceLevel; status: JobStatus;
  approvalStatus: string; description?: string; requirements?: string;
  responsibilities?: string; benefits?: string; minSalary?: number; maxSalary?: number;
  currency: string; salaryVisible: boolean; headcount: number; filledCount: number;
  publishedOn: string[]; publishedAt?: string; closedAt?: string; targetDate?: string;
  createdAt: string; updatedAt: string;
  createdBy: { id: string; firstName: string; lastName: string; email?: string };
  assignedTo?: { id: string; firstName: string; lastName: string };
}

export interface JobsResponse { data: Job[]; total: number; page: number; limit: number; totalPages: number; }
export interface JobStats { total: number; open: number; draft: number; closed: number; onHold: number; }
export interface CreateJobPayload { title: string; department: string; location: string; jobType?: JobType; experienceLevel?: ExperienceLevel; description?: string; requirements?: string; responsibilities?: string; benefits?: string; minSalary?: number; maxSalary?: number; currency?: string; headcount?: number; targetDate?: string; }
export interface JobQuery { search?: string; status?: JobStatus; jobType?: JobType; department?: string; page?: number; limit?: number; }

export const jobsApi = {
  getAll:   (q: JobQuery = {}) => api.get<JobsResponse>("/jobs", { params: q }).then(r => r.data),
  getOne:   (id: string) => api.get<Job>(`/jobs/${id}`).then(r => r.data),
  getStats: () => api.get<JobStats>("/jobs/stats").then(r => r.data),
  create:   (payload: CreateJobPayload) => api.post<Job>("/jobs", payload).then(r => r.data),
  update:   (id: string, payload: Partial<CreateJobPayload & { status: JobStatus }>) => api.put<Job>(`/jobs/${id}`, payload).then(r => r.data),
  publish:  (id: string, platforms: string[]) => api.post<Job>(`/jobs/${id}/publish`, { platforms }).then(r => r.data),
  close:    (id: string) => api.patch<Job>(`/jobs/${id}/close`).then(r => r.data),
  clone:    (id: string) => api.post<Job>(`/jobs/${id}/clone`).then(r => r.data),
  delete:   (id: string) => api.delete(`/jobs/${id}`).then(r => r.data),
};

export const JOB_STATUS_LABELS: Record<JobStatus, string> = { DRAFT: "Draft", OPEN: "Open", ON_HOLD: "On Hold", CLOSED: "Closed", CANCELLED: "Cancelled" };
export const JOB_STATUS_COLORS: Record<JobStatus, string> = { DRAFT: "bg-gray-100 text-gray-600", OPEN: "bg-green-100 text-green-700", ON_HOLD: "bg-yellow-100 text-yellow-700", CLOSED: "bg-red-100 text-red-600", CANCELLED: "bg-red-50 text-red-400" };
export const JOB_TYPE_LABELS: Record<JobType, string> = { FULL_TIME: "Full Time", PART_TIME: "Part Time", CONTRACT: "Contract", INTERNSHIP: "Internship", FREELANCE: "Freelance" };
export const EXP_LABELS: Record<ExperienceLevel, string> = { ENTRY: "Entry Level", MID: "Mid Level", SENIOR: "Senior", LEAD: "Lead", MANAGER: "Manager", DIRECTOR: "Director" };
export const PLATFORMS = ["LinkedIn", "Naukri", "Indeed", "Monster", "Glassdoor", "Internshala"];
