# fix-candidates.ps1
# Run from C:\Users\srinivasan\rms-project
# powershell -ExecutionPolicy Bypass -File fix-candidates.ps1

Write-Host "Creating candidates pages..." -ForegroundColor Cyan

New-Item -ItemType Directory -Force -Path "frontend\src\pages\candidates" | Out-Null

Set-Content "frontend\src\pages\candidates\CandidatesPage.tsx" @'
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Users, X } from "lucide-react";
import { candidatesApi, SOURCE_LABELS, ALL_SOURCES } from "@/lib/candidates.api";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function CandidatesPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["candidates", search, page],
    queryFn: () => candidatesApi.getAll({ search: search || undefined, page, limit: 15 }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => candidatesApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["candidates"] }),
  });

  const avatarColors = ["bg-blue-500","bg-purple-500","bg-green-500","bg-orange-500","bg-pink-500","bg-teal-500"];
  const avatarBg = (name: string) => avatarColors[name.charCodeAt(0) % avatarColors.length];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Candidates</h2>
          <p className="text-sm text-gray-500 mt-0.5">{data?.total ?? 0} total profiles</p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => navigate("/candidates/new")}>
          Add Candidate
        </Button>
      </div>

      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search name, email, company..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 animate-pulse h-48" />
          ))}
        </div>
      ) : data?.data.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 py-20 text-center">
          <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No candidates yet. Add your first candidate!</p>
          <Button size="sm" className="mt-4" onClick={() => navigate("/candidates/new")} leftIcon={<Plus className="w-3 h-3" />}>
            Add Candidate
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {data?.data.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-sm cursor-pointer transition-all relative group"
              onClick={() => navigate(`/candidates/${c.id}`)}
            >
              <button
                onClick={(e) => { e.stopPropagation(); if (confirm("Delete this candidate?")) deleteMutation.mutate(c.id); }}
                className="absolute top-3 right-3 p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-50 text-gray-300 hover:text-red-400 transition-all"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <div className="flex items-center gap-3 mb-4">
                <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0", avatarBg(c.firstName))}>
                  {c.firstName[0]}{c.lastName[0]}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{c.firstName} {c.lastName}</p>
                  <p className="text-xs text-gray-400 truncate">{c.currentTitle || "—"}</p>
                </div>
              </div>
              <div className="space-y-1.5 mb-4">
                <p className="text-xs text-gray-500 truncate">{c.email}</p>
                {c.currentCompany && <p className="text-xs text-gray-500">{c.currentCompany}</p>}
                {c.location && <p className="text-xs text-gray-400">{c.location}</p>}
              </div>
              {c.skills?.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {c.skills.slice(0, 3).map((s: string) => (
                    <span key={s} className="text-xs px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full">{s}</span>
                  ))}
                  {c.skills.length > 3 && (
                    <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">+{c.skills.length - 3}</span>
                  )}
                </div>
              )}
              <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">{SOURCE_LABELS[c.source as keyof typeof SOURCE_LABELS] || c.source}</span>
                <span className="text-xs text-gray-400">{c._count?.applications ?? 0} jobs</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
'@

Set-Content "frontend\src\pages\candidates\CandidateFormPage.tsx" @'
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, X } from "lucide-react";
import { candidatesApi, ALL_SOURCES, SOURCE_LABELS } from "@/lib/candidates.api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export default function CandidateFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");

  const { data: candidate } = useQuery({
    queryKey: ["candidate", id],
    queryFn: () => candidatesApi.getOne(id!),
    enabled: isEdit,
  });

  const { register, handleSubmit, reset } = useForm({
    defaultValues: { firstName: "", lastName: "", email: "", phone: "", location: "", currentTitle: "", currentCompany: "", totalExperience: "", noticePeriod: "", currentSalary: "", expectedSalary: "", currency: "INR", source: "DIRECT", summary: "" },
  });

  useEffect(() => {
    if (candidate) {
      reset({
        firstName: candidate.firstName, lastName: candidate.lastName,
        email: candidate.email, phone: candidate.phone ?? "",
        location: candidate.location ?? "", currentTitle: candidate.currentTitle ?? "",
        currentCompany: candidate.currentCompany ?? "",
        totalExperience: candidate.totalExperience?.toString() ?? "",
        noticePeriod: candidate.noticePeriod?.toString() ?? "",
        currentSalary: candidate.currentSalary?.toString() ?? "",
        expectedSalary: candidate.expectedSalary?.toString() ?? "",
        currency: candidate.currency ?? "INR", source: candidate.source,
        summary: candidate.summary ?? "",
      });
      setSkills(candidate.skills || []);
    }
  }, [candidate]);

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !skills.includes(s)) setSkills((prev) => [...prev, s]);
    setSkillInput("");
  };

  const mutation = useMutation({
    mutationFn: (data: any) => isEdit
      ? candidatesApi.update(id!, { ...data, skills })
      : candidatesApi.create({ ...data, skills }),
    onSuccess: (result: any) => { qc.invalidateQueries({ queryKey: ["candidates"] }); navigate(`/candidates/${result.id}`); },
  });

  return (
    <div className="max-w-3xl">
      <button onClick={() => navigate("/candidates")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Candidates
      </button>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">{isEdit ? "Edit Candidate" : "Add New Candidate"}</h2>

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="flex flex-col gap-5">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Personal Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <Input label="First Name" required {...register("firstName")} placeholder="Jane" />
            <Input label="Last Name" required {...register("lastName")} placeholder="Smith" />
            <Input label="Email" type="email" required {...register("email")} placeholder="jane@email.com" />
            <Input label="Phone" {...register("phone")} placeholder="+91 98765 43210" />
            <Input label="Location" {...register("location")} placeholder="Hyderabad, India" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Professional Details</h3>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Current Title" {...register("currentTitle")} placeholder="Senior Developer" />
            <Input label="Current Company" {...register("currentCompany")} placeholder="TCS" />
            <Input label="Experience (years)" type="number" {...register("totalExperience")} placeholder="5" />
            <Input label="Notice Period (days)" type="number" {...register("noticePeriod")} placeholder="30" />
            <Input label="Current Salary" type="number" {...register("currentSalary")} placeholder="800000" />
            <Input label="Expected Salary" type="number" {...register("expectedSalary")} placeholder="1200000" />
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Source</label>
              <select {...register("source")} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
                {ALL_SOURCES.map((s) => <option key={s} value={s}>{SOURCE_LABELS[s as keyof typeof SOURCE_LABELS]}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Currency</label>
              <select {...register("currency")} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
                <option value="INR">INR ₹</option>
                <option value="USD">USD $</option>
                <option value="GBP">GBP £</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Skills</h3>
          <div className="flex gap-2 mb-3">
            <input
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
              placeholder="Type a skill and press Enter or click Add"
              className="flex-1 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            <Button type="button" variant="secondary" onClick={addSkill}>Add</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <span key={s} className="flex items-center gap-1.5 text-xs px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full">
                {s}
                <button type="button" onClick={() => setSkills((prev) => prev.filter((x) => x !== s))}><X className="w-3 h-3" /></button>
              </span>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Summary</h3>
          <textarea rows={4} {...register("summary")} placeholder="Brief summary about the candidate..." className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none" />
        </div>

        <div className="flex gap-3">
          <Button type="submit" loading={mutation.isPending} size="lg">{isEdit ? "Save Changes" : "Add Candidate"}</Button>
          <Button type="button" variant="secondary" size="lg" onClick={() => navigate("/candidates")}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
'@

Set-Content "frontend\src\pages\candidates\CandidateDetailPage.tsx" @'
import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Edit, Mail, Phone, MapPin, Send } from "lucide-react";
import { candidatesApi, STAGE_LABELS, STAGE_COLORS, SOURCE_LABELS, ALL_STAGES } from "@/lib/candidates.api";
import { jobsApi } from "@/lib/jobs.api";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function CandidateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [note, setNote] = useState("");
  const [showApply, setShowApply] = useState(false);
  const [selectedJob, setSelectedJob] = useState("");
  const [activeTab, setActiveTab] = useState<"timeline" | "notes">("timeline");

  const { data: candidate, isLoading } = useQuery({
    queryKey: ["candidate", id],
    queryFn: () => candidatesApi.getOne(id!),
  });

  const { data: jobs } = useQuery({
    queryKey: ["jobs-open"],
    queryFn: () => jobsApi.getAll({ status: "OPEN", limit: 50 }),
    enabled: showApply,
  });

  const noteMutation = useMutation({
    mutationFn: () => candidatesApi.addNote(id!, note),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["candidate", id] }); setNote(""); },
  });

  const applyMutation = useMutation({
    mutationFn: () => candidatesApi.applyToJob(id!, selectedJob),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["candidate", id] }); setShowApply(false); },
  });

  const stageMutation = useMutation({
    mutationFn: ({ jobId, stage }: { jobId: string; stage: string }) =>
      candidatesApi.updateStage(id!, jobId, stage as any),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["candidate", id] }),
  });

  if (isLoading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>;
  if (!candidate) return <div className="text-center py-16 text-gray-400">Candidate not found.</div>;

  const avatarColors = ["bg-blue-500","bg-purple-500","bg-green-500","bg-orange-500","bg-pink-500"];
  const avatarBg = avatarColors[candidate.firstName.charCodeAt(0) % avatarColors.length];

  return (
    <div className="max-w-5xl">
      <button onClick={() => navigate("/candidates")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Candidates
      </button>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-5">
        <div className="flex items-start gap-5">
          <div className={cn("w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-bold flex-shrink-0", avatarBg)}>
            {candidate.firstName[0]}{candidate.lastName[0]}
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-gray-900 mb-1">{candidate.firstName} {candidate.lastName}</h2>
            <p className="text-gray-500 text-sm mb-3">{candidate.currentTitle}{candidate.currentCompany ? ` @ ${candidate.currentCompany}` : ""}</p>
            <div className="flex flex-wrap gap-4">
              {candidate.email    && <a href={`mailto:${candidate.email}`}    className="flex items-center gap-1.5 text-sm text-gray-500"><Mail  className="w-4 h-4"/>{candidate.email}</a>}
              {candidate.phone    && <span className="flex items-center gap-1.5 text-sm text-gray-500"><Phone  className="w-4 h-4"/>{candidate.phone}</span>}
              {candidate.location && <span className="flex items-center gap-1.5 text-sm text-gray-500"><MapPin className="w-4 h-4"/>{candidate.location}</span>}
            </div>
            {candidate.skills?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {candidate.skills.map((s: string) => <span key={s} className="text-xs px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full">{s}</span>)}
              </div>
            )}
          </div>
          <Button variant="secondary" size="sm" leftIcon={<Edit className="w-3.5 h-3.5"/>} onClick={() => navigate(`/candidates/${id}/edit`)}>Edit</Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-2 bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="flex border-b border-gray-100">
            {(["timeline","notes"] as const).map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={cn("px-5 py-3 text-sm font-medium capitalize transition-colors", activeTab === tab ? "text-primary-600 border-b-2 border-primary-600" : "text-gray-500 hover:text-gray-700")}>
                {tab}
              </button>
            ))}
          </div>

          {activeTab === "timeline" && (
            <div className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-gray-700">Job Applications</h3>
                <Button size="sm" onClick={() => setShowApply(true)}>Apply to Job</Button>
              </div>
              {!candidate.applications?.length ? (
                <p className="text-sm text-gray-400 text-center py-8">No applications yet.</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {candidate.applications.map((app: any) => (
                    <div key={app.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border border-gray-100">
                      <div>
                        <p className="text-sm font-medium text-gray-800 cursor-pointer hover:text-primary-600" onClick={() => navigate(`/jobs/${app.job.id}`)}>{app.job.title}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{app.job.code}</p>
                      </div>
                      <select value={app.stage}
                        onChange={(e) => stageMutation.mutate({ jobId: app.job.id, stage: e.target.value })}
                        className={cn("text-xs font-medium px-2.5 py-1.5 rounded-full border-0 cursor-pointer focus:outline-none", STAGE_COLORS[app.stage as keyof typeof STAGE_COLORS])}>
                        {ALL_STAGES.map((s) => <option key={s} value={s}>{STAGE_LABELS[s as keyof typeof STAGE_LABELS]}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "notes" && (
            <div className="p-5">
              <div className="flex gap-2 mb-5">
                <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note..." rows={2}
                  className="flex-1 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none" />
                <Button leftIcon={<Send className="w-3.5 h-3.5"/>} disabled={!note.trim()} loading={noteMutation.isPending} onClick={() => noteMutation.mutate()}>Add</Button>
              </div>
              {!candidate.notes?.length ? (
                <p className="text-sm text-gray-400 text-center py-8">No notes yet.</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {candidate.notes.map((n: any) => (
                    <div key={n.id} className="p-3 rounded-lg bg-gray-50 border border-gray-100">
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-xs font-medium text-gray-600">{n.author.firstName} {n.author.lastName}</p>
                        <p className="text-xs text-gray-400">{new Date(n.createdAt).toLocaleDateString("en-IN")}</p>
                      </div>
                      <p className="text-sm text-gray-700">{n.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Details</h3>
          {[
            { label: "Source",       value: SOURCE_LABELS[candidate.source as keyof typeof SOURCE_LABELS] || candidate.source },
            { label: "Experience",   value: candidate.totalExperience !== undefined ? `${candidate.totalExperience} years` : "—" },
            { label: "Notice",       value: candidate.noticePeriod !== undefined ? `${candidate.noticePeriod} days` : "—" },
            { label: "Current CTC",  value: candidate.currentSalary  ? `${candidate.currency} ${(candidate.currentSalary/100000).toFixed(1)}L`  : "—" },
            { label: "Expected CTC", value: candidate.expectedSalary ? `${candidate.currency} ${(candidate.expectedSalary/100000).toFixed(1)}L` : "—" },
            { label: "Added on",     value: new Date(candidate.createdAt).toLocaleDateString("en-IN") },
          ].map(({ label, value }) => (
            <div key={label} className="flex flex-col mb-3 last:mb-0">
              <p className="text-xs text-gray-400">{label}</p>
              <p className="text-sm font-medium text-gray-800 mt-0.5">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {showApply && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Apply to a Job</h3>
            <p className="text-sm text-gray-500 mb-5">Select an open job for <strong>{candidate.firstName} {candidate.lastName}</strong></p>
            <select value={selectedJob} onChange={(e) => setSelectedJob(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 mb-5 bg-white">
              <option value="">Select a job...</option>
              {jobs?.data.map((j: any) => <option key={j.id} value={j.id}>{j.title} ({j.code})</option>)}
            </select>
            <div className="flex gap-3">
              <Button className="flex-1" disabled={!selectedJob} loading={applyMutation.isPending} onClick={() => applyMutation.mutate()}>Apply</Button>
              <Button variant="secondary" className="flex-1" onClick={() => setShowApply(false)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
'@

# Also create candidates API if missing
if (-not (Test-Path "frontend\src\lib\candidates.api.ts")) {
Set-Content "frontend\src\lib\candidates.api.ts" @'
import api from "./api";

export type CandidateStage = "PROFILE_SCREENING"|"SHORTLISTED"|"PHONE_SCREEN"|"TECHNICAL_ROUND"|"HR_ROUND"|"FINAL_ROUND"|"OFFER_SENT"|"OFFER_ACCEPTED"|"JOINED"|"REJECTED"|"WITHDRAWN";
export type CandidateSource = "LINKEDIN"|"NAUKRI"|"INDEED"|"REFERRAL"|"VENDOR"|"DIRECT"|"CAMPUS"|"OTHER";

export const candidatesApi = {
  getAll:      (q: any = {}) => api.get("/candidates", { params: q }).then(r => r.data),
  getOne:      (id: string) => api.get(`/candidates/${id}`).then(r => r.data),
  getStats:    () => api.get("/candidates/stats").then(r => r.data),
  create:      (payload: any) => api.post("/candidates", payload).then(r => r.data),
  update:      (id: string, payload: any) => api.put(`/candidates/${id}`, payload).then(r => r.data),
  delete:      (id: string) => api.delete(`/candidates/${id}`).then(r => r.data),
  addNote:     (id: string, content: string) => api.post(`/candidates/${id}/notes`, { content }).then(r => r.data),
  applyToJob:  (id: string, jobId: string) => api.post(`/candidates/${id}/apply`, { jobId }).then(r => r.data),
  updateStage: (id: string, jobId: string, stage: CandidateStage) => api.put(`/candidates/${id}/jobs/${jobId}/stage`, { stage }).then(r => r.data),
};

export const STAGE_LABELS = { PROFILE_SCREENING:"Profile Screening",SHORTLISTED:"Shortlisted",PHONE_SCREEN:"Phone Screen",TECHNICAL_ROUND:"Technical Round",HR_ROUND:"HR Round",FINAL_ROUND:"Final Round",OFFER_SENT:"Offer Sent",OFFER_ACCEPTED:"Offer Accepted",JOINED:"Joined",REJECTED:"Rejected",WITHDRAWN:"Withdrawn" };
export const STAGE_COLORS = { PROFILE_SCREENING:"bg-gray-100 text-gray-600",SHORTLISTED:"bg-blue-100 text-blue-700",PHONE_SCREEN:"bg-indigo-100 text-indigo-700",TECHNICAL_ROUND:"bg-purple-100 text-purple-700",HR_ROUND:"bg-pink-100 text-pink-700",FINAL_ROUND:"bg-orange-100 text-orange-700",OFFER_SENT:"bg-yellow-100 text-yellow-700",OFFER_ACCEPTED:"bg-teal-100 text-teal-700",JOINED:"bg-green-100 text-green-700",REJECTED:"bg-red-100 text-red-600",WITHDRAWN:"bg-gray-100 text-gray-500" };
export const SOURCE_LABELS = { LINKEDIN:"LinkedIn",NAUKRI:"Naukri",INDEED:"Indeed",REFERRAL:"Referral",VENDOR:"Vendor",DIRECT:"Direct",CAMPUS:"Campus",OTHER:"Other" };
export const ALL_STAGES = Object.keys(STAGE_LABELS);
export const ALL_SOURCES = Object.keys(SOURCE_LABELS);
'@
}

Write-Host ""
Write-Host "Done! Files created:" -ForegroundColor Green
Write-Host "  frontend/src/pages/candidates/CandidatesPage.tsx" -ForegroundColor White
Write-Host "  frontend/src/pages/candidates/CandidateFormPage.tsx" -ForegroundColor White
Write-Host "  frontend/src/pages/candidates/CandidateDetailPage.tsx" -ForegroundColor White
Write-Host "  frontend/src/lib/candidates.api.ts" -ForegroundColor White
Write-Host ""
Write-Host "Now hard refresh your browser: Ctrl + Shift + R" -ForegroundColor Yellow