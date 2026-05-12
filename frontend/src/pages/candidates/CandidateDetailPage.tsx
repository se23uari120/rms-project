import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Edit, Mail, Phone, MapPin, Briefcase, Star, Send, Link } from "lucide-react";
import { candidatesApi, STAGE_LABELS, STAGE_COLORS, SOURCE_LABELS, ALL_STAGES, type CandidateStage } from "@/lib/candidates.api";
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
  const [activeTab, setActiveTab] = useState<"timeline"|"notes">("timeline");

  const { data: candidate, isLoading } = useQuery({ queryKey: ["candidate", id], queryFn: () => candidatesApi.getOne(id!) });
  const { data: jobs } = useQuery({ queryKey: ["jobs-open"], queryFn: () => jobsApi.getAll({ status: "OPEN", limit: 50 }), enabled: showApply });

  const noteMutation   = useMutation({ mutationFn: () => candidatesApi.addNote(id!, note), onSuccess: () => { qc.invalidateQueries({ queryKey: ["candidate", id] }); setNote(""); } });
  const applyMutation  = useMutation({ mutationFn: () => candidatesApi.applyToJob(id!, selectedJob), onSuccess: () => { qc.invalidateQueries({ queryKey: ["candidate", id] }); setShowApply(false); } });
  const stageMutation  = useMutation({ mutationFn: ({ jobId, stage }: { jobId: string; stage: CandidateStage }) => candidatesApi.updateStage(id!, jobId, stage), onSuccess: () => qc.invalidateQueries({ queryKey: ["candidate", id] }) });

  if (isLoading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>;
  if (!candidate) return <div className="text-center py-16 text-gray-400">Candidate not found.</div>;

  const avatarColors = ["bg-blue-500","bg-purple-500","bg-green-500","bg-orange-500","bg-pink-500","bg-teal-500"];
  const avatarBg = avatarColors[candidate.firstName.charCodeAt(0) % avatarColors.length];

  return (
    <div className="max-w-5xl">
      <button onClick={() => navigate("/candidates")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6"><ArrowLeft className="w-4 h-4" /> Back to Candidates</button>

      {/* Profile Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-5">
        <div className="flex items-start gap-5">
          <div className={cn("w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-bold flex-shrink-0", avatarBg)}>
            {candidate.firstName[0]}{candidate.lastName[0]}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-2xl font-bold text-gray-900">{candidate.firstName} {candidate.lastName}</h2>
              {candidate.rating && <div className="flex items-center gap-0.5">{[...Array(5)].map((_,i) => <Star key={i} className={cn("w-4 h-4", i < candidate.rating! ? "text-yellow-400 fill-yellow-400" : "text-gray-200")} />)}</div>}
            </div>
            <p className="text-gray-500 text-sm mb-3">{candidate.currentTitle}{candidate.currentCompany ? ` @ ${candidate.currentCompany}` : ""}</p>
            <div className="flex flex-wrap gap-4">
              {candidate.email    && <a href={`mailto:${candidate.email}`}    className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary-600"><Mail  className="w-4 h-4"/>{candidate.email}</a>}
              {candidate.phone    && <span className="flex items-center gap-1.5 text-sm text-gray-500"><Phone  className="w-4 h-4"/>{candidate.phone}</span>}
              {candidate.location && <span className="flex items-center gap-1.5 text-sm text-gray-500"><MapPin className="w-4 h-4"/>{candidate.location}</span>}
              {candidate.linkedinUrl && <a href={candidate.linkedinUrl} target="_blank" className="flex items-center gap-1.5 text-sm text-primary-600 hover:underline"><Link className="w-4 h-4"/>LinkedIn</a>}
            </div>
            {candidate.skills?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {candidate.skills.map(s => <span key={s} className="text-xs px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full">{s}</span>)}
              </div>
            )}
          </div>
          <Button variant="secondary" size="sm" leftIcon={<Edit className="w-3.5 h-3.5"/>} onClick={() => navigate(`/candidates/${id}/edit`)}>Edit</Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-5">
        {/* Left — tabs */}
        <div className="col-span-2 flex flex-col gap-5">
          {/* Tabs */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="flex border-b border-gray-100">
              {(["timeline","notes"] as const).map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)} className={cn("px-5 py-3 text-sm font-medium capitalize transition-colors", activeTab === tab ? "text-primary-600 border-b-2 border-primary-600" : "text-gray-500 hover:text-gray-700")}>
                  {tab} {tab === "notes" && candidate.notes?.length ? `(${candidate.notes.length})` : ""}
                </button>
              ))}
            </div>

            {activeTab === "timeline" && (
              <div className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-gray-700">Job Applications</h3>
                  <Button size="sm" leftIcon={<Briefcase className="w-3.5 h-3.5"/>} onClick={() => setShowApply(true)}>Apply to Job</Button>
                </div>
                {!candidate.applications?.length ? (
                  <p className="text-sm text-gray-400 text-center py-8">No applications yet.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {candidate.applications.map(app => (
                      <div key={app.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border border-gray-100">
                        <div>
                          <p className="text-sm font-medium text-gray-800 cursor-pointer hover:text-primary-600" onClick={() => navigate(`/jobs/${app.job.id}`)}>{app.job.title}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{app.job.code}</p>
                        </div>
                        <select value={app.stage} onChange={e => stageMutation.mutate({ jobId: app.job.id, stage: e.target.value as CandidateStage })}
                          className={cn("text-xs font-medium px-2.5 py-1.5 rounded-full border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500", STAGE_COLORS[app.stage])}>
                          {ALL_STAGES.map(s => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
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
                  <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Add a note about this candidate..." rows={2}
                    className="flex-1 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none" />
                  <Button leftIcon={<Send className="w-3.5 h-3.5"/>} disabled={!note.trim()} loading={noteMutation.isPending} onClick={() => noteMutation.mutate()}>Add</Button>
                </div>
                {!candidate.notes?.length ? (
                  <p className="text-sm text-gray-400 text-center py-8">No notes yet.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {candidate.notes.map(n => (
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

          {/* Summary */}
          {candidate.summary && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Summary</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{candidate.summary}</p>
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <div className="flex flex-col gap-5">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Details</h3>
            {[
              { label: "Source",      value: SOURCE_LABELS[candidate.source] },
              { label: "Experience",  value: candidate.totalExperience !== undefined ? `${candidate.totalExperience} years` : "—" },
              { label: "Notice",      value: candidate.noticePeriod !== undefined ? `${candidate.noticePeriod} days` : "—" },
              { label: "Current CTC", value: candidate.currentSalary  ? `${candidate.currency} ${(candidate.currentSalary/100000).toFixed(1)}L`  : "—" },
              { label: "Expected CTC",value: candidate.expectedSalary ? `${candidate.currency} ${(candidate.expectedSalary/100000).toFixed(1)}L` : "—" },
              { label: "Added by",    value: `${candidate.createdBy.firstName} ${candidate.createdBy.lastName}` },
              { label: "Added on",    value: new Date(candidate.createdAt).toLocaleDateString("en-IN") },
            ].map(({ label, value }) => (
              <div key={label} className="flex flex-col mb-3 last:mb-0">
                <p className="text-xs text-gray-400">{label}</p>
                <p className="text-sm font-medium text-gray-800 mt-0.5">{value}</p>
              </div>
            ))}
          </div>

          {candidate.tags?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Tags</h3>
              <div className="flex flex-wrap gap-1.5">
                {candidate.tags.map(t => <span key={t} className="text-xs px-2.5 py-1 bg-purple-50 text-purple-700 rounded-full">{t}</span>)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Apply to Job Modal */}
      {showApply && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Apply to a Job</h3>
            <p className="text-sm text-gray-500 mb-5">Select an open job for <strong>{candidate.firstName} {candidate.lastName}</strong></p>
            <select value={selectedJob} onChange={e => setSelectedJob(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 mb-5 bg-white">
              <option value="">Select a job...</option>
              {jobs?.data.map(j => <option key={j.id} value={j.id}>{j.title} ({j.code})</option>)}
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
