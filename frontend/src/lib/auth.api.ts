import api from "./api";
import type { LoginPayload, LoginResponse, RegisterPayload, ForgotPasswordPayload, ResetPasswordPayload, ChangePasswordPayload, User } from "@/types/auth";
export const authApi = {
  login: (payload: LoginPayload) => api.post<LoginResponse>("/auth/login", payload).then((r) => r.data),
  register: (payload: RegisterPayload) => api.post<User>("/auth/register", payload).then((r) => r.data),
  logout: () => api.post("/auth/logout").then((r) => r.data),
  me: () => api.get<User>("/auth/me").then((r) => r.data),
  forgotPassword: (payload: ForgotPasswordPayload) => api.post<{ message: string }>("/auth/forgot-password", payload).then((r) => r.data),
  resetPassword: (payload: ResetPasswordPayload) => api.post<{ message: string }>("/auth/reset-password", payload).then((r) => r.data),
  changePassword: (payload: ChangePasswordPayload) => api.post<{ message: string }>("/auth/change-password", payload).then((r) => r.data),
};
