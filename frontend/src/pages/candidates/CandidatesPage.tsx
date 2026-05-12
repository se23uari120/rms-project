import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Users, Star, ChevronLeft, ChevronRight, X } from "lucide-react";
import { candidatesApi, STAGE_COLORS, SOURCE_LABELS, ALL_SOURCES, type CandidateSource } from "@/lib/candidates.api";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function CandidatesPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [source, setSource] = useState<CandidateSource | "">("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["candidates", search, source, page],
    queryFn: () => candidatesApi.getAll({ search: search || undefined, source: source || undefined, page, limit: 15 }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => candidatesApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["candidates"] }),
  });

  const initials = (f: string, l: string) => `${f[0]}${l[0]}`.toUpperCase();
  const avatarColor = (name: string) => { const colors = ["bg-blue-500","bg-purple-500","bg-green-500","bg-orange-500","bg-pink-500","bg-teal-500"]; return colors[name.charCodeAt(0) % colors.length]; };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Candidates</h2>
          <p className="text-sm text-gray-500 mt-0.5">{data?.total ?? 0} total profiles</p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => navigate("/candidates/new")}>Add Candidate</Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search name, email, company..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" />
        </div>
        <select value={source} onChange={(e) => { setSource(e.target.value as any); setPage(1); }}
          className="px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
          <option value="">All Sources</option>
          {ALL_SOURCES.map(s => <option key={s} value={s}>{SOURCE_LABELS[s]}</option>)}
        </select>
      </div>

      {/* Candidate Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 animate-pulse h-48" />)}
        </div>
      ) : data?.data.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 py-20 text-center">
          <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No candidates yet. Add your first candidate!</p>
          <Button size="sm" className="mt-4" onClick={() => navigate("/candidates/new")} leftIcon={<Plus className="w-3 h-3" />}>Add Candidate</Button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {data?.data.map((c) => (
            <div key={c.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-sm cursor-pointer transition-all relative group"
              onClick={() => navigate(`/candidates/${c.id}`)}>
              {/* Delete btn */}
              <button onClick={(e) => { e.stopPropagation(); if (confirm("Delete this candidate?")) deleteMutation.mutate(c.id); }}
                className="absolute top-3 right-3 p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-50 text-gray-300 hover:text-red-400 transition-all">
                <X className="w-3.5 h-3.5" />
              </button>

              {/* Avatar + name */}
              <div className="flex items-center gap-3 mb-4">
                <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0", avatarColor(c.firstName))}>
                  {initials(c.firstName, c.lastName)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{c.firstName} {c.lastName}</p>
                  <p className="text-xs text-gray-400 truncate">{c.currentTitle || "—"}</p>
                </div>
              </div>

              {/* Details */}
              <div className="space-y-1.5 mb-4">
                <p className="text-xs text-gray-500 truncate">{c.email}</p>
                {c.currentCompany && <p className="text-xs text-gray-500 truncate">{c.currentCompany}</p>}
                {c.location && <p className="text-xs text-gray-400">{c.location}</p>}
                {c.totalExperience !== undefined && <p className="text-xs text-gray-400">{c.totalExperience} yrs experience</p>}
              </div>

              {/* Skills */}
              {c.skills?.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {c.skills.slice(0, 3).map(s => <span key={s} className="text-xs px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full">{s}</span>)}
                  {c.skills.length > 3 && <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">+{c.skills.length - 3}</span>}
                </div>
              )}

              {/* Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-gray-50 mt-auto">
                <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">{SOURCE_LABELS[c.source]}</span>
                <div className="flex items-center gap-2">
                  {c.rating && <div className="flex items-center gap-0.5">{[...Array(5)].map((_, i) => <Star key={i} className={cn("w-3 h-3", i < c.rating! ? "text-yellow-400 fill-yellow-400" : "text-gray-200")} />)}</div>}
                  <span className="text-xs text-gray-400">{c._count?.applications ?? 0} jobs</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between mt-5">
          <p className="text-xs text-gray-500">Page {page} of {data.totalPages}</p>
          <div className="flex gap-2">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="p-1.5 rounded border hover:bg-gray-50 disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
            <button disabled={page === data.totalPages} onClick={() => setPage(p => p + 1)} className="p-1.5 rounded border hover:bg-gray-50 disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
}
