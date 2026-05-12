import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User, RegisterPayload } from "@/types/auth";
import { authApi } from "@/lib/auth.api";
interface AuthState {
  user: User | null; accessToken: string | null; refreshToken: string | null; isAuthenticated: boolean; isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  fetchMe: () => Promise<void>;
  setTokens: (access: string, refresh: string) => void;
  clearAuth: () => void;
}
export const useAuthStore = create<AuthState>()(persist((set, get) => ({
  user: null, accessToken: null, refreshToken: null, isAuthenticated: false, isLoading: false,
  setTokens: (accessToken, refreshToken) => { localStorage.setItem("accessToken", accessToken); localStorage.setItem("refreshToken", refreshToken); set({ accessToken, refreshToken }); },
  clearAuth: () => { localStorage.removeItem("accessToken"); localStorage.removeItem("refreshToken"); set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false }); },
  login: async (email, password) => { set({ isLoading: true }); try { const data = await authApi.login({ email, password }); get().setTokens(data.accessToken, data.refreshToken); set({ user: data.user, isAuthenticated: true }); } finally { set({ isLoading: false }); } },
  register: async (payload) => { set({ isLoading: true }); try { await authApi.register(payload); const data = await authApi.login({ email: payload.email, password: payload.password }); get().setTokens(data.accessToken, data.refreshToken); set({ user: data.user, isAuthenticated: true }); } finally { set({ isLoading: false }); } },
  logout: async () => { try { await authApi.logout(); } catch (_) {} get().clearAuth(); },
  fetchMe: async () => { try { const user = await authApi.me(); set({ user, isAuthenticated: true }); } catch (_) { get().clearAuth(); } },
}), { name: "rms-auth", partialize: (s) => ({ accessToken: s.accessToken, refreshToken: s.refreshToken, user: s.user, isAuthenticated: s.isAuthenticated }) }));
