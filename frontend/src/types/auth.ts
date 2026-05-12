export type Role = "SUPER_ADMIN" | "HR_ADMIN" | "RECRUITER" | "HIRING_MANAGER" | "INTERVIEWER" | "VENDOR" | "READ_ONLY";
export type UserStatus = "ACTIVE" | "INACTIVE" | "INVITED" | "SUSPENDED";
export interface User { id: string; email: string; firstName: string; lastName: string; role: Role; status: UserStatus; department?: string; avatarUrl?: string; mfaEnabled?: boolean; lastLoginAt?: string; }
export interface AuthTokens { accessToken: string; refreshToken: string; }
export interface LoginResponse extends AuthTokens { user: User; }
export interface LoginPayload { email: string; password: string; }
export interface RegisterPayload { email: string; firstName: string; lastName: string; password: string; }
export interface ForgotPasswordPayload { email: string; }
export interface ResetPasswordPayload { token: string; newPassword: string; }
export interface ChangePasswordPayload { currentPassword: string; newPassword: string; }
export const ROLE_LABELS: Record<Role, string> = { SUPER_ADMIN: "Super Admin", HR_ADMIN: "HR Admin", RECRUITER: "Recruiter", HIRING_MANAGER: "Hiring Manager", INTERVIEWER: "Interviewer", VENDOR: "Vendor", READ_ONLY: "Read Only" };
export const ROLE_COLORS: Record<Role, string> = { SUPER_ADMIN: "bg-red-100 text-red-700", HR_ADMIN: "bg-purple-100 text-purple-700", RECRUITER: "bg-blue-100 text-blue-700", HIRING_MANAGER: "bg-green-100 text-green-700", INTERVIEWER: "bg-yellow-100 text-yellow-700", VENDOR: "bg-orange-100 text-orange-700", READ_ONLY: "bg-gray-100 text-gray-600" };
