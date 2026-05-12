import api from "./api";

export type VendorCategory = "PREFERRED" | "APPROVED" | "BLACKLISTED";
export type VendorStatus   = "ACTIVE" | "INACTIVE" | "SUSPENDED";

export interface Vendor {
  id: string; name: string; email: string; phone?: string; website?: string;
  contactPerson?: string; category: VendorCategory; status: VendorStatus;
  specialization: string[]; rating?: number; commissionRate?: number;
  notes?: string; address?: string; gstin?: string; createdAt: string;
  createdBy: { id: string; firstName: string; lastName: string };
  vendorJobs?: { id: string; assignedAt: string; job: { id: string; title: string; code: string; status: string; department: string; location: string } }[];
  _count?: { vendorJobs: number };
}

export interface VendorsResponse { data: Vendor[]; total: number; page: number; limit: number; totalPages: number; }
export interface VendorStats { total: number; active: number; preferred: number; blacklisted: number; }

export const vendorsApi = {
  getAll:    (q: any = {}) => api.get<VendorsResponse>("/vendors", { params: q }).then(r => r.data),
  getOne:    (id: string) => api.get<Vendor>(`/vendors/${id}`).then(r => r.data),
  getStats:  () => api.get<VendorStats>("/vendors/stats").then(r => r.data),
  create:    (payload: any) => api.post<Vendor>("/vendors", payload).then(r => r.data),
  update:    (id: string, payload: any) => api.put<Vendor>(`/vendors/${id}`, payload).then(r => r.data),
  delete:    (id: string) => api.delete(`/vendors/${id}`).then(r => r.data),
  assignJob: (id: string, jobId: string) => api.post(`/vendors/${id}/jobs`, { jobId }).then(r => r.data),
  removeJob: (id: string, jobId: string) => api.delete(`/vendors/${id}/jobs/${jobId}`).then(r => r.data),
};

export const CATEGORY_LABELS: Record<VendorCategory, string> = { PREFERRED: "Preferred", APPROVED: "Approved", BLACKLISTED: "Blacklisted" };
export const CATEGORY_COLORS: Record<VendorCategory, string> = { PREFERRED: "bg-green-100 text-green-700", APPROVED: "bg-blue-100 text-blue-700", BLACKLISTED: "bg-red-100 text-red-600" };
export const STATUS_COLORS:   Record<VendorStatus, string>   = { ACTIVE: "bg-green-100 text-green-700", INACTIVE: "bg-gray-100 text-gray-500", SUSPENDED: "bg-red-100 text-red-600" };