import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/auth.store";
import { ROLE_LABELS } from "@/types/auth";
import { jobsApi } from "@/lib/jobs.api";
import { candidatesApi } from "@/lib/candidates.api";
import { Briefcase, Users, Clock, TrendingUp, Plus, ArrowRight } from "lucide-react";

export default function DashboardPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const { data: jobStats }       = useQuery({ queryKey: ["jobStats"],       queryFn: jobsApi.getStats });
  const { data: candidateStats } = useQuery({ queryKey: ["candidateStats"], queryFn: candidatesApi.getStats });
  const { data: recentJobs }     = useQuery({ queryKey: ["recentJobs"],     queryFn: () => jobsApi.getAll({ limit: 5 }) });
  const { data: recentCandidates}= useQuery({ queryKey: ["recentCandidates"],queryFn: () => candidatesApi.getAll({ limit: 5 }) });

  const kpis = [
    { label: "Open Jobs",        value: jobStats?.open       ?? "—", icon: Briefcase,  color: "bg-blue-50   border-blue-200",   text: "text-blue-700",   sub: `${jobStats?.total ?? 0} total`, path: "/jobs" },
    { label: "Total Candidates", value: candidateStats?.total ?? "—", icon: Users,      color: "bg-purple-50 border-purple-200", text: "text-purple-700", sub: "All profiles",                  path: "/candidates" },
    { label: "Draft Jobs",       value: jobStats?.draft      ?? "—", icon: Clock,      color: "bg-yellow-50 border-yellow-200", text: "text-yellow-700", sub: "Pending publish",               path: "/jobs" },
    { label: "Closed Jobs",      value: jobStats?.closed     ?? "—", icon: TrendingUp, color: "bg-green-50  border-green-200",  text: "text-green-700",  sub: "Filled positions",              path: "/jobs" },
  ];

  const avatarColors = ["bg-blue-500","bg-purple-500","bg-green-500","bg-orange-500","bg-pink-500"];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Welcome back, {user?.firstName}! 👋</h2>
          <p className="text-sm text-gray-500 mt-0.5">Role: <strong>{user ? ROLE_LABELS[user.role] : ""}</strong></p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate("/jobs/new")} className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors"><Plus className="w-4 h-4" /> New Job</button>
          <button onClick={() => navigate("/candidates/new")} className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"><Plus className="w-4 h-4" /> Add Candidate</button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {kpis.map((kpi) => (
          <div key={kpi.label} className={`rounded-xl border p-5 cursor-pointer hover:shadow-sm transition-shadow ${kpi.color}`} onClick={() => navigate(kpi.path)}>
            <div className="flex items-start justify-between">
              <div>
                <p className={`text-sm font-medium opacity-75 ${kpi.text}`}>{kpi.label}</p>
                <p className={`text-3xl font-bold mt-1 ${kpi.text}`}>{kpi.value}</p>
                <p className={`text-xs mt-1 opacity-60 ${kpi.text}`}>{kpi.sub}</p>
              </div>
              <kpi.icon className={`w-5 h-5 opacity-50 mt-1 ${kpi.text}`} />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-5">
        {/* Recent Jobs */}
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700">Recent Jobs</h3>
            <button onClick={() => navigate("/jobs")} className="flex items-center gap-1 text-xs text-primary-600 hover:underline">View all <ArrowRight className="w-3 h-3" /></button>
          </div>
          {!recentJobs?.data.length ? (
            <div className="px-5 py-10 text-center"><p className="text-sm text-gray-400">No jobs yet.</p><button onClick={() => navigate("/jobs/new")} className="mt-2 text-sm text-primary-600 hover:underline">Create first job →</button></div>
          ) : (
            <div className="divide-y divide-gray-50">
              {recentJobs.data.map(job => (
                <div key={job.id} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 cursor-pointer" onClick={() => navigate(`/jobs/${job.id}`)}>
                  <div><p className="text-sm font-medium text-gray-800">{job.title}</p><p className="text-xs text-gray-400">{job.department} · {job.location}</p></div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${job.status === "OPEN" ? "bg-green-100 text-green-700" : job.status === "DRAFT" ? "bg-gray-100 text-gray-600" : "bg-yellow-100 text-yellow-700"}`}>{job.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Candidates */}
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700">Recent Candidates</h3>
            <button onClick={() => navigate("/candidates")} className="flex items-center gap-1 text-xs text-primary-600 hover:underline">View all <ArrowRight className="w-3 h-3" /></button>
          </div>
          {!recentCandidates?.data.length ? (
            <div className="px-5 py-10 text-center"><p className="text-sm text-gray-400">No candidates yet.</p><button onClick={() => navigate("/candidates/new")} className="mt-2 text-sm text-primary-600 hover:underline">Add first candidate →</button></div>
          ) : (
            <div className="divide-y divide-gray-50">
              {recentCandidates.data.map(c => (
                <div key={c.id} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 cursor-pointer" onClick={() => navigate(`/candidates/${c.id}`)}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ${avatarColors[c.firstName.charCodeAt(0) % avatarColors.length]}`}>{c.firstName[0]}{c.lastName[0]}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{c.firstName} {c.lastName}</p>
                    <p className="text-xs text-gray-400 truncate">{c.currentTitle || c.email}</p>
                  </div>
                  <span className="text-xs text-gray-400">{c._count?.applications ?? 0} jobs</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
