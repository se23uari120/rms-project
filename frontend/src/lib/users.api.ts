import api from "./api";
import type { Role, User } from "@/types/auth";

export type UserStatus = "ACTIVE" | "INACTIVE" | "INVITED" | "SUSPENDED";
export interface UsersResponse { data: User[]; total: number; page: number; limit: number; totalPages: number; }
export interface UserStats { total: number; active: number; inactive: number; invited: number; byRole: { role: Role; _count: { role: number } }[]; }
export interface CreateUserPayload { email: string; firstName: string; lastName: string; role?: Role; department?: string; password?: string; }
export interface UpdateUserPayload { firstName?: string; lastName?: string; role?: Role; status?: UserStatus; department?: string; }

export const usersApi = {
  getAll:     (q: any = {}) => api.get<UsersResponse>("/users", { params: q }).then(r => r.data),
  getOne:     (id: string) => api.get<User>(`/users/${id}`).then(r => r.data),
  getStats:   () => api.get<UserStats>("/users/stats").then(r => r.data),
  create:     (payload: CreateUserPayload) => api.post<User>("/users", payload).then(r => r.data),
  update:     (id: string, payload: UpdateUserPayload) => api.put<User>(`/users/${id}`, payload).then(r => r.data),
  deactivate: (id: string) => api.patch(`/users/${id}/deactivate`).then(r => r.data),
  activate:   (id: string) => api.patch(`/users/${id}/activate`).then(r => r.data),
  delete:     (id: string) => api.delete(`/users/${id}`).then(r => r.data),
};

export const STATUS_COLORS: Record<string, string> = {
  ACTIVE:    "bg-green-100 text-green-700",
  INACTIVE:  "bg-red-100 text-red-600",
  INVITED:   "bg-yellow-100 text-yellow-700",
  SUSPENDED: "bg-gray-100 text-gray-500",
};