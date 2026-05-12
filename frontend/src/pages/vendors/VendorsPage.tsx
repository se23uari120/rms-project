import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Building2, Star, X } from "lucide-react";
import { vendorsApi, CATEGORY_LABELS, CATEGORY_COLORS, STATUS_COLORS, type VendorCategory } from "@/lib/vendors.api";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function VendorsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<VendorCategory | "">("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["vendors", search, category, page],
    queryFn: () => vendorsApi.getAll({ search: search || undefined, category: category || undefined, page, limit: 15 }),
  });

  const { data: stats } = useQuery({ queryKey: ["vendorStats"], queryFn: vendorsApi.getStats });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => vendorsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vendors"] }),
  });

  const avatarColors = ["bg-indigo-500","bg-teal-500","bg-orange-500","bg-pink-500","bg-cyan-500"];
  const avatarBg = (name: string) => avatarColors[name.charCodeAt(0) % avatarColors.length];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Vendor Management</h2>
          <p className="text-sm text-gray-500 mt-0.5">{stats?.total ?? 0} total vendors</p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => navigate("/vendors/new")}>Add Vendor</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total Vendors", value: stats?.total       ?? "—", color: "bg-blue-50   border-blue-200   text-blue-700"   },
          { label: "Active",        value: stats?.active      ?? "—", color: "bg-green-50  border-green-200  text-green-700"  },
          { label: "Preferred",     value: stats?.preferred   ?? "—", color: "bg-purple-50 border-purple-200 text-purple-700" },
          { label: "Blacklisted",   value: stats?.blacklisted ?? "—", color: "bg-red-50    border-red-200    text-red-600"    },
        ].map(s => (
          <div key={s.label} className={`rounded-xl border p-4 ${s.color}`}>
            <p className="text-xs font-medium opacity-70">{s.label}</p>
            <p className="text-2xl font-bold mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search vendors..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" />
        </div>
        <select value={category} onChange={e => { setCategory(e.target.value as any); setPage(1); }}
          className="px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
          <option value="">All Categories</option>
          <option value="PREFERRED">Preferred</option>
          <option value="APPROVED">Approved</option>
          <option value="BLACKLISTED">Blacklisted</option>
        </select>
      </div>

      {/* Vendor Cards */}
      {isLoading ? (
        <div className="grid grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 animate-pulse h-52" />)}
        </div>
      ) : data?.data.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 py-20 text-center">
          <Building2 className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No vendors yet. Add your first vendor!</p>
          <Button size="sm" className="mt-4" onClick={() => navigate("/vendors/new")} leftIcon={<Plus className="w-3 h-3" />}>Add Vendor</Button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {data?.data.map((vendor) => (
            <div key={vendor.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-sm cursor-pointer transition-all relative group"
              onClick={() => navigate(`/vendors/${vendor.id}`)}>
              <button onClick={e => { e.stopPropagation(); if (confirm("Delete this vendor?")) deleteMutation.mutate(vendor.id); }}
                className="absolute top-3 right-3 p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-50 text-gray-300 hover:text-red-400">
                <X className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-3 mb-4">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold flex-shrink-0", avatarBg(vendor.name))}>
                  {vendor.name[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{vendor.name}</p>
                  <p className="text-xs text-gray-400 truncate">{vendor.contactPerson || vendor.email}</p>
                </div>
              </div>

              <div className="space-y-1.5 mb-4">
                <p className="text-xs text-gray-500 truncate">{vendor.email}</p>
                {vendor.phone && <p className="text-xs text-gray-400">{vendor.phone}</p>}
                {vendor.commissionRate && <p className="text-xs text-gray-400">Commission: {vendor.commissionRate}%</p>}
              </div>

              {vendor.specialization?.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {vendor.specialization.slice(0, 2).map(s => <span key={s} className="text-xs px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-full">{s}</span>)}
                  {vendor.specialization.length > 2 && <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">+{vendor.specialization.length - 2}</span>}
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                <div className="flex gap-1.5">
                  <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", CATEGORY_COLORS[vendor.category])}>{CATEGORY_LABELS[vendor.category]}</span>
                  <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", STATUS_COLORS[vendor.status])}>{vendor.status}</span>
                </div>
                <div className="flex items-center gap-2">
                  {vendor.rating && <div className="flex items-center gap-0.5">{[...Array(5)].map((_,i) => <Star key={i} className={cn("w-3 h-3", i < vendor.rating! ? "text-yellow-400 fill-yellow-400" : "text-gray-200")} />)}</div>}
                  <span className="text-xs text-gray-400">{vendor._count?.vendorJobs ?? 0} jobs</span>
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
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50 disabled:opacity-40">Prev</button>
            <button disabled={page === data.totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50 disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}