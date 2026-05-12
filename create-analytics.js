const fs = require('fs');

// Create directories
['backend/src/modules/analytics', 'frontend/src/pages/analytics'].forEach(d => fs.mkdirSync(d, { recursive: true }));

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Analytics Service
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/modules/analytics/analytics.service.ts', `
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getDashboardStats() {
    const [
      totalJobs, openJobs, draftJobs, closedJobs,
      totalCandidates, totalVendors, activeVendors,
      totalUsers, activeUsers,
      jobsByType, jobsByDept,
      candidatesBySource, candidatesByStage,
      recentActivity,
    ] = await Promise.all([
      this.prisma.job.count(),
      this.prisma.job.count({ where: { status: "OPEN" } }),
      this.prisma.job.count({ where: { status: "DRAFT" } }),
      this.prisma.job.count({ where: { status: "CLOSED" } }),
      this.prisma.candidate.count(),
      this.prisma.vendor.count(),
      this.prisma.vendor.count({ where: { status: "ACTIVE" } }),
      this.prisma.user.count(),
      this.prisma.user.count({ where: { status: "ACTIVE" } }),
      this.prisma.job.groupBy({ by: ["jobType"], _count: { jobType: true } }),
      this.prisma.job.groupBy({ by: ["department"], _count: { department: true }, orderBy: { _count: { department: "desc" } }, take: 6 }),
      this.prisma.candidate.groupBy({ by: ["source"], _count: { source: true } }),
      this.prisma.candidateJob.groupBy({ by: ["stage"], _count: { stage: true } }),
      this.prisma.activityLog.findMany({ take: 10, orderBy: { createdAt: "desc" }, include: { user: { select: { firstName: true, lastName: true } } } }),
    ]);

    // Monthly jobs trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const monthlyJobs = await this.prisma.job.findMany({
      where: { createdAt: { gte: sixMonthsAgo } },
      select: { createdAt: true, status: true },
    });

    const monthMap: Record<string, { month: string; jobs: number; open: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = \`\${d.getFullYear()}-\${String(d.getMonth() + 1).padStart(2, "0")}\`;
      const label = d.toLocaleString("en-IN", { month: "short", year: "2-digit" });
      monthMap[key] = { month: label, jobs: 0, open: 0 };
    }
    monthlyJobs.forEach(j => {
      const key = \`\${j.createdAt.getFullYear()}-\${String(j.createdAt.getMonth() + 1).padStart(2, "0")}\`;
      if (monthMap[key]) { monthMap[key].jobs++; if (j.status === "OPEN") monthMap[key].open++; }
    });

    return {
      overview: { totalJobs, openJobs, draftJobs, closedJobs, totalCandidates, totalVendors, activeVendors, totalUsers, activeUsers },
      jobsByType:   jobsByType.map(j => ({ name: j.jobType.replace("_", " "), value: j._count.jobType })),
      jobsByDept:   jobsByDept.map(j => ({ name: j.department, value: j._count.department })),
      candidatesBySource: candidatesBySource.map(c => ({ name: c.source, value: c._count.source })),
      candidatesByStage:  candidatesByStage.map(c => ({ name: c.stage.replace(/_/g, " "), value: c._count.stage })),
      monthlyTrend: Object.values(monthMap),
      recentActivity: recentActivity.map(a => ({ id: a.id, action: a.action, user: \`\${a.user.firstName} \${a.user.lastName}\`, entity: a.entity, createdAt: a.createdAt })),
    };
  }

  async getHiringFunnel() {
    const stages = ["PROFILE_SCREENING","SHORTLISTED","PHONE_SCREEN","TECHNICAL_ROUND","HR_ROUND","FINAL_ROUND","OFFER_SENT","OFFER_ACCEPTED","JOINED"];
    const counts = await this.prisma.candidateJob.groupBy({ by: ["stage"], _count: { stage: true } });
    const stageMap: Record<string, number> = {};
    counts.forEach(c => { stageMap[c.stage] = c._count.stage; });
    return stages.map(s => ({ stage: s.replace(/_/g, " "), count: stageMap[s] || 0 }));
  }

  async getTopJobs() {
    const jobs = await this.prisma.job.findMany({
      take: 5, orderBy: { createdAt: "desc" },
      include: { _count: { select: { applications: true } } },
      where: { status: "OPEN" },
    });
    return jobs.map(j => ({ id: j.id, title: j.title, department: j.department, location: j.location, applications: j._count.applications, headcount: j.headcount }));
  }
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Analytics Controller
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/modules/analytics/analytics.controller.ts', `
import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { AnalyticsService } from "./analytics.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

@ApiTags("Analytics")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("analytics")
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Get("dashboard") @ApiOperation({ summary: "Get full analytics dashboard data" })
  getDashboard() { return this.analyticsService.getDashboardStats(); }

  @Get("funnel") @ApiOperation({ summary: "Get hiring funnel data" })
  getFunnel() { return this.analyticsService.getHiringFunnel(); }

  @Get("top-jobs") @ApiOperation({ summary: "Get top open jobs by applications" })
  getTopJobs() { return this.analyticsService.getTopJobs(); }
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Analytics Module
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/modules/analytics/analytics.module.ts', `
import { Module } from "@nestjs/common";
import { AnalyticsService } from "./analytics.service";
import { AnalyticsController } from "./analytics.controller";
@Module({ providers: [AnalyticsService], controllers: [AnalyticsController] })
export class AnalyticsModule {}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Update App Module
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/app.module.ts', `
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { JobsModule } from "./modules/jobs/jobs.module";
import { CandidatesModule } from "./modules/candidates/candidates.module";
import { VendorsModule } from "./modules/vendors/vendors.module";
import { AnalyticsModule } from "./modules/analytics/analytics.module";
import { PrismaModule } from "./prisma/prisma.module";
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 30 }]),
    PrismaModule, AuthModule, UsersModule, JobsModule,
    CandidatesModule, VendorsModule, AnalyticsModule,
  ],
})
export class AppModule {}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// FRONTEND — Analytics API
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('frontend/src/lib/analytics.api.ts', `
import api from "./api";

export const analyticsApi = {
  getDashboard: () => api.get("/analytics/dashboard").then(r => r.data),
  getFunnel:    () => api.get("/analytics/funnel").then(r => r.data),
  getTopJobs:   () => api.get("/analytics/top-jobs").then(r => r.data),
};
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// FRONTEND — Analytics Page
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('frontend/src/pages/analytics/AnalyticsPage.tsx', `
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { analyticsApi } from "@/lib/analytics.api";
import { Briefcase, Users, Building2, UserCheck, TrendingUp, Clock, ArrowRight } from "lucide-react";

// ── Simple bar chart component ───────────────────────────────────────────────
function BarChart({ data, color = "#2563eb" }: { data: { name: string; value: number }[]; color?: string }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="flex flex-col gap-2">
      {data.map(d => (
        <div key={d.name} className="flex items-center gap-3">
          <div className="w-28 text-xs text-gray-500 text-right truncate flex-shrink-0">{d.name}</div>
          <div className="flex-1 bg-gray-100 rounded-full h-5 overflow-hidden">
            <div
              className="h-full rounded-full flex items-center justify-end pr-2 transition-all duration-500"
              style={{ width: \`\${Math.max((d.value / max) * 100, 4)}%\`, backgroundColor: color }}
            >
              <span className="text-white text-xs font-medium">{d.value}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Funnel chart component ────────────────────────────────────────────────────
function FunnelChart({ data }: { data: { stage: string; count: number }[] }) {
  const max = Math.max(...data.map(d => d.count), 1);
  const colors = ["#1e40af","#1d4ed8","#2563eb","#3b82f6","#60a5fa","#93c5fd","#bfdbfe","#dbeafe","#eff6ff"];
  return (
    <div className="flex flex-col gap-1.5">
      {data.map((d, i) => (
        <div key={d.stage} className="flex items-center gap-3">
          <div className="w-32 text-xs text-gray-500 text-right flex-shrink-0 capitalize">{d.stage.toLowerCase()}</div>
          <div className="flex-1 rounded h-7 flex items-center justify-end pr-3 transition-all duration-500"
            style={{ width: \`\${Math.max((d.count / max) * 100, 5)}%\`, backgroundColor: colors[i] || colors[colors.length-1] }}>
            <span className="text-white text-xs font-semibold">{d.count}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Monthly trend mini bars ───────────────────────────────────────────────────
function TrendChart({ data }: { data: { month: string; jobs: number; open: number }[] }) {
  const max = Math.max(...data.map(d => d.jobs), 1);
  return (
    <div className="flex items-end gap-2 h-24">
      {data.map(d => (
        <div key={d.month} className="flex-1 flex flex-col items-center gap-1">
          <div className="w-full flex flex-col justify-end gap-0.5" style={{ height: "80px" }}>
            <div className="w-full rounded-t-sm bg-primary-200 transition-all duration-500"
              style={{ height: \`\${Math.max((d.open / max) * 70, d.open > 0 ? 8 : 0)}px\` }} />
            <div className="w-full rounded-t-sm bg-primary-600 transition-all duration-500"
              style={{ height: \`\${Math.max(((d.jobs - d.open) / max) * 70, d.jobs > d.open ? 4 : 0)}px\` }} />
          </div>
          <span className="text-xs text-gray-400">{d.month}</span>
        </div>
      ))}
    </div>
  );
}

// ── Donut chart ───────────────────────────────────────────────────────────────
function DonutChart({ data }: { data: { name: string; value: number }[] }) {
  const COLORS = ["#2563eb","#7c3aed","#059669","#d97706","#dc2626","#0891b2","#be185d","#65a30d"];
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return <div className="text-center text-sm text-gray-400 py-8">No data yet</div>;

  let cumAngle = 0;
  const slices = data.map((d, i) => {
    const angle = (d.value / total) * 360;
    const start = cumAngle;
    cumAngle += angle;
    return { ...d, start, angle, color: COLORS[i % COLORS.length] };
  });

  const polarToCart = (cx: number, cy: number, r: number, angle: number) => {
    const rad = ((angle - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  return (
    <div className="flex items-center gap-6">
      <svg viewBox="0 0 120 120" className="w-28 h-28 flex-shrink-0">
        {slices.map((s, i) => {
          if (s.angle === 0) return null;
          const start = polarToCart(60, 60, 45, s.start);
          const end   = polarToCart(60, 60, 45, s.start + s.angle);
          const large = s.angle > 180 ? 1 : 0;
          return (
            <path key={i}
              d={\`M 60 60 L \${start.x} \${start.y} A 45 45 0 \${large} 1 \${end.x} \${end.y} Z\`}
              fill={s.color} stroke="white" strokeWidth="2" />
          );
        })}
        <circle cx="60" cy="60" r="28" fill="white" />
        <text x="60" y="56" textAnchor="middle" fontSize="11" fontWeight="600" fill="#374151">{total}</text>
        <text x="60" y="68" textAnchor="middle" fontSize="7" fill="#9ca3af">total</text>
      </svg>
      <div className="flex flex-col gap-1.5 min-w-0">
        {slices.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
            <span className="text-xs text-gray-600 truncate capitalize">{s.name.toLowerCase()}</span>
            <span className="text-xs font-medium text-gray-800 ml-auto">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main Analytics Page ───────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({ queryKey: ["analytics"], queryFn: analyticsApi.getDashboard, refetchInterval: 30000 });
  const { data: funnel }    = useQuery({ queryKey: ["funnel"],    queryFn: analyticsApi.getFunnel });
  const { data: topJobs }   = useQuery({ queryKey: ["topJobs"],   queryFn: analyticsApi.getTopJobs });

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const ov = data?.overview;

  const kpis = [
    { label: "Open Jobs",        value: ov?.openJobs       ?? 0, sub: \`\${ov?.totalJobs ?? 0} total\`,      icon: Briefcase,  color: "bg-blue-50   border-blue-200",   text: "text-blue-700",   path: "/jobs" },
    { label: "Total Candidates", value: ov?.totalCandidates?? 0, sub: "All profiles",                     icon: Users,      color: "bg-purple-50 border-purple-200", text: "text-purple-700", path: "/candidates" },
    { label: "Active Vendors",   value: ov?.activeVendors  ?? 0, sub: \`\${ov?.totalVendors ?? 0} total\`,   icon: Building2,  color: "bg-indigo-50 border-indigo-200", text: "text-indigo-700", path: "/vendors" },
    { label: "Active Users",     value: ov?.activeUsers    ?? 0, sub: \`\${ov?.totalUsers ?? 0} total\`,     icon: UserCheck,  color: "bg-green-50  border-green-200",  text: "text-green-700",  path: "/users" },
    { label: "Draft Jobs",       value: ov?.draftJobs      ?? 0, sub: "Pending publish",                  icon: Clock,      color: "bg-yellow-50 border-yellow-200", text: "text-yellow-700", path: "/jobs" },
    { label: "Closed Jobs",      value: ov?.closedJobs     ?? 0, sub: "Filled / expired",                 icon: TrendingUp, color: "bg-red-50    border-red-200",    text: "text-red-600",    path: "/jobs" },
  ];

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Analytics & Reports</h2>
        <p className="text-sm text-gray-500 mt-0.5">Live overview of your recruitment pipeline</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-6 gap-3 mb-6">
        {kpis.map(kpi => (
          <div key={kpi.label} onClick={() => navigate(kpi.path)} className={\`rounded-xl border p-4 cursor-pointer hover:shadow-sm transition-shadow \${kpi.color}\`}>
            <div className="flex items-start justify-between">
              <div>
                <p className={\`text-xs font-medium opacity-70 \${kpi.text}\`}>{kpi.label}</p>
                <p className={\`text-2xl font-bold mt-1 \${kpi.text}\`}>{kpi.value}</p>
                <p className={\`text-xs mt-0.5 opacity-60 \${kpi.text}\`}>{kpi.sub}</p>
              </div>
              <kpi.icon className={\`w-4 h-4 opacity-50 mt-1 \${kpi.text}\`} />
            </div>
          </div>
        ))}
      </div>

      {/* Row 1 */}
      <div className="grid grid-cols-3 gap-5 mb-5">
        {/* Monthly Trend */}
        <div className="col-span-2 bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-1">Jobs Created (Last 6 Months)</h3>
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-primary-600" /><span className="text-xs text-gray-500">Total Jobs</span></div>
            <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-primary-200" /><span className="text-xs text-gray-500">Open Jobs</span></div>
          </div>
          {data?.monthlyTrend ? <TrendChart data={data.monthlyTrend} /> : <div className="h-24 bg-gray-50 rounded animate-pulse" />}
        </div>

        {/* Jobs by Type */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Jobs by Type</h3>
          {data?.jobsByType?.length ? <DonutChart data={data.jobsByType} /> : <div className="text-center text-sm text-gray-400 py-8">No data yet</div>}
        </div>
      </div>

      {/* Row 2 */}
      <div className="grid grid-cols-2 gap-5 mb-5">
        {/* Hiring Funnel */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Hiring Pipeline Funnel</h3>
          {funnel?.length ? <FunnelChart data={funnel} /> : <div className="text-center text-sm text-gray-400 py-8">No candidates in pipeline yet</div>}
        </div>

        {/* Candidates by Source */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Candidates by Source</h3>
          {data?.candidatesBySource?.length ? (
            <BarChart data={data.candidatesBySource.map((c: any) => ({ name: c.name, value: c.value }))} color="#7c3aed" />
          ) : <div className="text-center text-sm text-gray-400 py-8">No candidates yet</div>}
        </div>
      </div>

      {/* Row 3 */}
      <div className="grid grid-cols-2 gap-5">
        {/* Top Open Jobs */}
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700">Top Open Jobs by Applications</h3>
            <button onClick={() => navigate("/jobs")} className="flex items-center gap-1 text-xs text-primary-600 hover:underline">View all <ArrowRight className="w-3 h-3" /></button>
          </div>
          {!topJobs?.length ? (
            <div className="py-10 text-center text-sm text-gray-400">No open jobs yet</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {topJobs.map((job: any) => (
                <div key={job.id} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 cursor-pointer" onClick={() => navigate(\`/jobs/\${job.id}\`)}>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{job.title}</p>
                    <p className="text-xs text-gray-400">{job.department} · {job.location}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-primary-600">{job.applications}</p>
                    <p className="text-xs text-gray-400">applicants</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="px-5 py-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700">Recent Activity</h3>
          </div>
          {!data?.recentActivity?.length ? (
            <div className="py-10 text-center text-sm text-gray-400">No activity yet</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {data.recentActivity.map((a: any) => (
                <div key={a.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="w-7 h-7 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-primary-600">{a.user[0]}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-700 truncate"><strong>{a.user}</strong> · {a.action}{a.entity ? \` · \${a.entity}\` : ""}</p>
                    <p className="text-xs text-gray-400">{new Date(a.createdAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// FRONTEND — Update App.tsx with analytics route
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('frontend/src/App.tsx', `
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
import AnalyticsPage from "@/pages/analytics/AnalyticsPage";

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
                <Route path="/analytics"             element={<AnalyticsPage />} />
                <Route path="/resume-checker"        element={<Placeholder name="Resume Checker" />} />
                <Route path="/settings"              element={<Placeholder name="Settings" />} />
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
`.trim());

console.log('');
console.log('✅ Analytics Module created successfully!');
console.log('');
console.log('Files created:');
console.log('   backend/src/modules/analytics/analytics.service.ts');
console.log('   backend/src/modules/analytics/analytics.controller.ts');
console.log('   backend/src/modules/analytics/analytics.module.ts');
console.log('   backend/src/app.module.ts (updated)');
console.log('   frontend/src/lib/analytics.api.ts');
console.log('   frontend/src/pages/analytics/AnalyticsPage.tsx');
console.log('   frontend/src/App.tsx (updated)');
console.log('');
console.log('Next steps:');
console.log('   1. Stop backend (Ctrl+C)');
console.log('   2. cd backend && npm run start:dev');
console.log('   3. Open http://localhost:5173/analytics');
console.log('');
console.log('No database migration needed — Analytics reads from existing tables!');
