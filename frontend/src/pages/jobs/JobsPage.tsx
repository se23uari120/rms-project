import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Briefcase, Copy, X, ChevronLeft, ChevronRight } from "lucide-react";
import { jobsApi, JOB_STATUS_LABELS, JOB_STATUS_COLORS, JOB_TYPE_LABELS, type JobStatus } from "@/lib/jobs.api";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const STATUSES: { value: JobStatus | ""; label: string }[] = [
  { value: "", label: "All Status" }, { value: "OPEN", label: "Open" },
  { value: "DRAFT", label: "Draft" }, { value: "ON_HOLD", label: "On Hold" },
  { value: "CLOSED", label: "Closed" },
];

export default function JobsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<JobStatus | "">("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["jobs", search, status, page],
    queryFn: () => jobsApi.getAll({ search: search || undefined, status: status || undefined, page, limit: 15 }),
  });

  const cloneMutation = useMutation({
    mutationFn: (id: string) => jobsApi.clone(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["jobs"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => jobsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["jobs"] }),
  });

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Jobs</h2>
          <p className="text-sm text-gray-500 mt-0.5">{data?.total ?? 0} total requisitions</p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => navigate("/jobs/new")}>
          New Job
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search jobs, departments..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <select value={status} onChange={(e) => { setStatus(e.target.value as any); setPage(1); }}
          className="px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
          {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              {["Job Title", "Department", "Location", "Type", "Headcount", "Status", "Actions"].map(h => (
                <th key={h} className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide px-5 py-3">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="border-b border-gray-50">
                  {[...Array(7)].map((_, j) => (
                    <td key={j} className="px-5 py-4"><div className="h-4 bg-gray-100 rounded animate-pulse w-24" /></td>
                  ))}
                </tr>
              ))
            ) : data?.data.length === 0 ? (
              <tr><td colSpan={7} className="px-5 py-16 text-center">
                <Briefcase className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-400 text-sm">No jobs found. Create your first job!</p>
                <Button size="sm" className="mt-4" onClick={() => navigate("/jobs/new")} leftIcon={<Plus className="w-3 h-3" />}>New Job</Button>
              </td></tr>
            ) : (
              data?.data.map((job) => (
                <tr key={job.id} className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => navigate(`/jobs/${job.id}`)}>
                  <td className="px-5 py-4">
                    <p className="text-sm font-medium text-gray-900">{job.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{job.code}</p>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600">{job.department}</td>
                  <td className="px-5 py-4 text-sm text-gray-600">{job.location}</td>
                  <td className="px-5 py-4 text-sm text-gray-600">{JOB_TYPE_LABELS[job.jobType]}</td>
                  <td className="px-5 py-4 text-sm text-gray-600">{job.filledCount}/{job.headcount}</td>
                  <td className="px-5 py-4">
                    <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", JOB_STATUS_COLORS[job.status])}>
                      {JOB_STATUS_LABELS[job.status]}
                    </span>
                  </td>
                  <td className="px-5 py-4" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-2">
                      <button onClick={() => cloneMutation.mutate(job.id)} title="Clone" className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600">
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => { if (confirm("Delete this job?")) deleteMutation.mutate(job.id); }} title="Delete" className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-500">Page {page} of {data.totalPages}</p>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
              <button disabled={page === data.totalPages} onClick={() => setPage(p => p + 1)} className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
