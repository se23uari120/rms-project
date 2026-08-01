import axios, { AxiosInstance, InternalAxiosRequestConfig } from "axios";
const envUrl = import.meta.env.VITE_API_URL || "";
const BASE_URL = envUrl.endsWith("/api") ? envUrl : `${envUrl}/api`;
const api: AxiosInstance = axios.create({ baseURL: BASE_URL, headers: { "Content-Type": "application/json" }, withCredentials: true });
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem("accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
let isRefreshing = false;
let failedQueue: { resolve: (v: string) => void; reject: (e: unknown) => void }[] = [];
const processQueue = (error: unknown, token: string | null = null) => { failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token!))); failedQueue = []; };
api.interceptors.response.use((res) => res, async (error) => {
  const original = error.config;
  if (error.response?.status === 401 && !original._retry) {
    if (isRefreshing) return new Promise((resolve, reject) => { failedQueue.push({ resolve, reject }); }).then((token) => { original.headers.Authorization = `Bearer ${token}`; return api(original); }).catch(Promise.reject.bind(Promise));
    original._retry = true; isRefreshing = true;
    const refreshToken = localStorage.getItem("refreshToken");
    if (!refreshToken) { isRefreshing = false; window.location.href = "/login"; return Promise.reject(error); }
    try {
      const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
      localStorage.setItem("accessToken", data.accessToken); localStorage.setItem("refreshToken", data.refreshToken);
      processQueue(null, data.accessToken); original.headers.Authorization = `Bearer ${data.accessToken}`; return api(original);
    } catch (refreshError) { processQueue(refreshError, null); localStorage.clear(); window.location.href = "/login"; return Promise.reject(refreshError); }
    finally { isRefreshing = false; }
  }
  return Promise.reject(error);
});
export default api;
