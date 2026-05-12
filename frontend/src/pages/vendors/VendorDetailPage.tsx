import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Edit, Mail, Phone, Globe, Star, Plus, X, Building2 } from "lucide-react";
import { vendorsApi, CATEGORY_LABELS, CATEGORY_COLORS, STATUS_COLORS } from "@/lib/vendors.api";
import { jobsApi } from "@/lib/jobs.api";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function VendorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [showAssign, setShowAssign] = useState(false);
  const [selectedJob, setSelectedJob] = useState("");

  const { data: vendor, isLoading } = useQuery({ queryKey: ["vendor", id], queryFn: () => vendorsApi.getOne(id!) });
  const { data: jobs } = useQuery({ queryKey: ["jobs-open"], queryFn: () => jobsApi.getAll({ status: "OPEN", limit: 50 }), enabled: showAssign });

  const assignMutation = useMutation({
    mutationFn: () => vendorsApi.assignJob(id!, selectedJob),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["vendor", id] }); setShowAssign(false); setSelectedJob(""); },
  });

  const removeJobMutation = useMutation({
    mutationFn: (jobId: string) => vendorsApi.removeJob(id!, jobId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vendor", id] }),
  });

  if (isLoading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>;
  if (!vendor) return <div className="text-center py-16 text-gray-400">Vendor not found.</div>;

  const avatarColors = ["bg-indigo-500","bg-teal-500","bg-orange-500","bg-pink-500","bg-cyan-500"];
  const avatarBg = avatarColors[vendor.name.charCodeAt(0) % avatarColors.length];

  return (
    <div className="max-w-5xl">
      <button onClick={() => navigate("/vendors")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6"><ArrowLeft className="w-4 h-4" /> Back to Vendors</button>

      {/* Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-5">
        <div className="flex items-start gap-5">
          <div className={cn("w-16 h-16 rounded-xl flex items-center justify-center text-white text-2xl font-bold flex-shrink-0", avatarBg)}>
            {vendor.name[0].toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-2xl font-bold text-gray-900">{vendor.name}</h2>
              <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", CATEGORY_COLORS[vendor.category])}>{CATEGORY_LABELS[vendor.category]}</span>
              <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", STATUS_COLORS[vendor.status])}>{vendor.status}</span>
            </div>
            {vendor.rating && <div className="flex items-center gap-0.5 mb-2">{[...Array(5)].map((_,i) => <Star key={i} className={cn("w-4 h-4", i < vendor.rating! ? "text-yellow-400 fill-yellow-400" : "text-gray-200")} />)}</div>}
            <div className="flex flex-wrap gap-4">
              {vendor.email    && <a href={`mailto:${vendor.email}`}    className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary-600"><Mail  className="w-4 h-4"/>{vendor.email}</a>}
              {vendor.phone    && <span className="flex items-center gap-1.5 text-sm text-gray-500"><Phone  className="w-4 h-4"/>{vendor.phone}</span>}
              {vendor.website  && <a href={vendor.website} target="_blank" className="flex items-center gap-1.5 text-sm text-primary-600 hover:underline"><Globe  className="w-4 h-4"/>{vendor.website}</a>}
            </div>
            {vendor.specialization?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {vendor.specialization.map(s => <span key={s} className="text-xs px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full">{s}</span>)}
              </div>
            )}
          </div>
          <Button variant="secondary" size="sm" leftIcon={<Edit className="w-3.5 h-3.5"/>} onClick={() => navigate(`/vendors/${id}/edit`)}>Edit</Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-5">
        {/* Assigned Jobs */}
        <div className="col-span-2 bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700">Assigned Jobs ({vendor._count?.vendorJobs ?? 0})</h3>
            <Button size="sm" leftIcon={<Plus className="w-3.5 h-3.5"/>} onClick={() => setShowAssign(true)}>Assign Job</Button>
          </div>
          {!vendor.vendorJobs?.length ? (
            <div className="py-12 text-center"><Building2 className="w-8 h-8 text-gray-300 mx-auto mb-2" /><p className="text-sm text-gray-400">No jobs assigned yet.</p></div>
          ) : (
            <div className="divide-y divide-gray-50">
              {vendor.vendorJobs.map(vj => (
                <div key={vj.id} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50">
                  <div className="cursor-pointer" onClick={() => navigate(`/jobs/${vj.job.id}`)}>
                    <p className="text-sm font-medium text-gray-800 hover:text-primary-600">{vj.job.title}</p>
                    <p className="text-xs text-gray-400">{vj.job.code} · {vj.job.department} · {vj.job.location}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${vj.job.status==="OPEN"?"bg-green-100 text-green-700":"bg-gray-100 text-gray-600"}`}>{vj.job.status}</span>
                    <button onClick={() => { if(confirm("Remove this job?")) removeJobMutation.mutate(vj.job.id); }} className="p-1 rounded hover:bg-red-50 text-gray-300 hover:text-red-400"><X className="w-3.5 h-3.5"/></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Details Sidebar */}
        <div className="flex flex-col gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Details</h3>
            {[
              { label: "Contact Person", value: vendor.contactPerson || "—" },
              { label: "Commission",     value: vendor.commissionRate ? `${vendor.commissionRate}%` : "—" },
              { label: "GSTIN",          value: vendor.gstin || "—" },
              { label: "Address",        value: vendor.address || "—" },
              { label: "Added by",       value: `${vendor.createdBy.firstName} ${vendor.createdBy.lastName}` },
              { label: "Added on",       value: new Date(vendor.createdAt).toLocaleDateString("en-IN") },
            ].map(({label, value}) => (
              <div key={label} className="flex flex-col mb-3 last:mb-0">
                <p className="text-xs text-gray-400">{label}</p>
                <p className="text-sm font-medium text-gray-800 mt-0.5">{value}</p>
              </div>
            ))}
          </div>

          {vendor.notes && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Notes</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{vendor.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Assign Job Modal */}
      {showAssign && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Assign a Job</h3>
            <p className="text-sm text-gray-500 mb-5">Select an open job for <strong>{vendor.name}</strong></p>
            <select value={selectedJob} onChange={e => setSelectedJob(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 mb-5 bg-white">
              <option value="">Select a job...</option>
              {jobs?.data.map((j: any) => <option key={j.id} value={j.id}>{j.title} ({j.code})</option>)}
            </select>
            <div className="flex gap-3">
              <Button className="flex-1" disabled={!selectedJob} loading={assignMutation.isPending} onClick={() => assignMutation.mutate()}>Assign</Button>
              <Button variant="secondary" className="flex-1" onClick={() => setShowAssign(false)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}