import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Edit, Share2, Copy, XCircle, Briefcase, MapPin, Users, Calendar, DollarSign } from "lucide-react";
import { jobsApi, JOB_STATUS_LABELS, JOB_STATUS_COLORS, JOB_TYPE_LABELS, EXP_LABELS, PLATFORMS, type JobStatus } from "@/lib/jobs.api";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [showPublish, setShowPublish] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);

  const { data: job, isLoading } = useQuery({ queryKey: ["job", id], queryFn: () => jobsApi.getOne(id!) });

  const publishMutation = useMutation({
    mutationFn: () => jobsApi.publish(id!, selectedPlatforms),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["job", id] }); qc.invalidateQueries({ queryKey: ["jobs"] }); setShowPublish(false); },
  });

  const closeMutation = useMutation({
    mutationFn: () => jobsApi.close(id!),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["job", id] }); qc.invalidateQueries({ queryKey: ["jobs"] }); },
  });

  if (isLoading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>;
  if (!job) return <div className="text-center py-16 text-gray-400">Job not found.</div>;

  const salary = job.minSalary && job.maxSalary ? `${job.currency} ${(job.minSalary/100000).toFixed(1)}L – ${(job.maxSalary/100000).toFixed(1)}L` : "Not specified";

  return (
    <div className="max-w-4xl">
      <button onClick={() => navigate("/jobs")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6"><ArrowLeft className="w-4 h-4" /> Back to Jobs</button>

      {/* Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-2xl font-bold text-gray-900">{job.title}</h2>
              <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", JOB_STATUS_COLORS[job.status])}>{JOB_STATUS_LABELS[job.status]}</span>
            </div>
            <p className="text-sm text-gray-400">{job.code}</p>
            <div className="flex flex-wrap gap-4 mt-4">
              {[{ icon: Briefcase, text: JOB_TYPE_LABELS[job.jobType] }, { icon: MapPin, text: job.location }, { icon: Users, text: `${job.filledCount}/${job.headcount} headcount` }, { icon: DollarSign, text: salary }, { icon: Calendar, text: job.targetDate ? new Date(job.targetDate).toLocaleDateString("en-IN") : "No target date" }].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-1.5 text-sm text-gray-500"><Icon className="w-4 h-4 text-gray-400" />{text}</div>
              ))}
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            {job.status !== "CLOSED" && job.status !== "CANCELLED" && (
              <>
                <Button variant="secondary" size="sm" leftIcon={<Edit className="w-3.5 h-3.5" />} onClick={() => navigate(`/jobs/${id}/edit`)}>Edit</Button>
                {job.status === "DRAFT" && <Button size="sm" leftIcon={<Share2 className="w-3.5 h-3.5" />} onClick={() => setShowPublish(true)}>Publish</Button>}
                {job.status === "OPEN" && <Button variant="danger" size="sm" leftIcon={<XCircle className="w-3.5 h-3.5" />} onClick={() => { if (confirm("Close this job?")) closeMutation.mutate(); }}>Close</Button>}
              </>
            )}
          </div>
        </div>

        {/* Published platforms */}
        {job.publishedOn?.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-xs text-gray-400 mb-2">Published on</p>
            <div className="flex gap-2">{job.publishedOn.map(p => <span key={p} className="text-xs px-2.5 py-1 bg-blue-50 text-blue-600 rounded-full">{p}</span>)}</div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-2 flex flex-col gap-5">
          {[{ title: "Job Description", content: job.description }, { title: "Responsibilities", content: job.responsibilities }, { title: "Requirements", content: job.requirements }, { title: "Benefits", content: job.benefits }].filter(s => s.content).map(section => (
            <div key={section.title} className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">{section.title}</h3>
              <p className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed">{section.content}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-5">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Details</h3>
            {[{ label: "Department", value: job.department }, { label: "Experience", value: EXP_LABELS[job.experienceLevel] }, { label: "Created by", value: `${job.createdBy.firstName} ${job.createdBy.lastName}` }, { label: "Created", value: new Date(job.createdAt).toLocaleDateString("en-IN") }].map(({ label, value }) => (
              <div key={label} className="flex flex-col mb-4 last:mb-0"><p className="text-xs text-gray-400">{label}</p><p className="text-sm font-medium text-gray-800 mt-0.5">{value}</p></div>
            ))}
          </div>
          <Button variant="secondary" size="sm" className="w-full" leftIcon={<Copy className="w-3.5 h-3.5" />} onClick={() => jobsApi.clone(id!).then(j => navigate(`/jobs/${j.id}`))}>Clone as Draft</Button>
        </div>
      </div>

      {/* Publish Modal */}
      {showPublish && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Publish Job</h3>
            <p className="text-sm text-gray-500 mb-5">Select platforms to post <strong>{job.title}</strong></p>
            <div className="grid grid-cols-2 gap-2 mb-6">
              {PLATFORMS.map(p => (
                <label key={p} className={cn("flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors", selectedPlatforms.includes(p) ? "border-primary-500 bg-primary-50" : "border-gray-200 hover:border-gray-300")}>
                  <input type="checkbox" className="accent-primary-600" checked={selectedPlatforms.includes(p)} onChange={(e) => setSelectedPlatforms(prev => e.target.checked ? [...prev, p] : prev.filter(x => x !== p))} />
                  <span className="text-sm font-medium text-gray-700">{p}</span>
                </label>
              ))}
            </div>
            <div className="flex gap-3">
              <Button className="flex-1" loading={publishMutation.isPending} disabled={selectedPlatforms.length === 0} onClick={() => publishMutation.mutate()}>Publish Now</Button>
              <Button variant="secondary" className="flex-1" onClick={() => setShowPublish(false)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
