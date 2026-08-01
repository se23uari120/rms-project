import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, lazy } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import LoginPage from "@/pages/auth/LoginPage";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage";
import CandidatesPage from "@/pages/candidates/CandidatesPage";
import CandidateFormPage from "@/pages/candidates/CandidateFormPage";
import CandidateDetailPage from "@/pages/candidates/CandidateDetailPage";
import JobsPage from "@/pages/jobs/JobsPage";
import JobFormPage from "@/pages/jobs/JobFormPage";
import JobDetailPage from "@/pages/jobs/JobDetailPage";
import UsersPage from "@/pages/users/UsersPage";
import VendorsPage from "@/pages/vendors/VendorsPage";
import VendorFormPage from "@/pages/vendors/VendorFormPage";
import VendorDetailPage from "@/pages/vendors/VendorDetailPage";
import ResumeCheckerPage from "@/pages/resume-checker/ResumeCheckerPage";
import AnalyticsPage from "@/pages/analytics/AnalyticsPage";
import SettingsPage from "@/pages/settings/SettingsPage";

const DashboardPage = lazy(() => import("@/pages/dashboard/DashboardPage"));
const Placeholder = ({ name }: { name: string }) => <div className="flex items-center justify-center h-64 rounded-xl bg-white border border-gray-200"><p className="text-gray-400 text-sm">{name} — coming soon</p></div>;
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30000 } } });
const Loader = () => <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>;

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<Loader />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard"             element={<DashboardPage />} />
                <Route path="/jobs"                  element={<JobsPage />} />
                <Route path="/jobs/new"              element={<JobFormPage />} />
                <Route path="/jobs/:id"              element={<JobDetailPage />} />
                <Route path="/jobs/:id/edit"         element={<JobFormPage />} />
                <Route path="/candidates"            element={<CandidatesPage />} />
                <Route path="/candidates/new"        element={<CandidateFormPage />} />
                <Route path="/candidates/:id"        element={<CandidateDetailPage />} />
                <Route path="/candidates/:id/edit"   element={<CandidateFormPage />} />
                <Route path="/vendors"               element={<VendorsPage />} />
                <Route path="/vendors/new"           element={<VendorFormPage />} />
                <Route path="/vendors/:id"           element={<VendorDetailPage />} />
                <Route path="/vendors/:id/edit"      element={<VendorFormPage />} />
                <Route path="/resume-checker"        element={<ResumeCheckerPage />} />
                <Route path="/analytics"             element={<AnalyticsPage />} />
                <Route path="/settings"              element={<SettingsPage />} />
                <Route element={<ProtectedRoute allowedRoles={["SUPER_ADMIN", "HR_ADMIN"]} />}>
                  <Route path="/users" element={<UsersPage />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  );
}