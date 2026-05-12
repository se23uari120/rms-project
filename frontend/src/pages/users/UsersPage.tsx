import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, UserCheck, UserX, Trash2, Edit, Shield } from "lucide-react";
import { usersApi, STATUS_COLORS } from "@/lib/users.api";
import { ROLE_LABELS, ROLE_COLORS } from "@/types/auth";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import UserFormModal from "./UserFormModal";

export default function UsersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["users", search, page],
    queryFn: () => usersApi.getAll({ search: search || undefined, page, limit: 15 }),
  });

  const { data: stats } = useQuery({ queryKey: ["userStats"], queryFn: usersApi.getStats });

  const deactivateMutation = useMutation({ mutationFn: (id: string) => usersApi.deactivate(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }) });
  const activateMutation   = useMutation({ mutationFn: (id: string) => usersApi.activate(id),   onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }) });
  const deleteMutation     = useMutation({ mutationFn: (id: string) => usersApi.delete(id),     onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }) });

  const avatarColors = ["bg-blue-500","bg-purple-500","bg-green-500","bg-orange-500","bg-pink-500","bg-teal-500"];
  const avatarBg = (name: string) => avatarColors[name.charCodeAt(0) % avatarColors.length];

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">User Administration</h2>
          <p className="text-sm text-gray-500 mt-0.5">{stats?.total ?? 0} total users</p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => { setEditUser(null); setShowModal(true); }}>Invite User</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total Users",   value: stats?.total   ?? "—", color: "bg-blue-50   border-blue-200   text-blue-700"   },
          { label: "Active",        value: stats?.active  ?? "—", color: "bg-green-50  border-green-200  text-green-700"  },
          { label: "Invited",       value: stats?.invited ?? "—", color: "bg-yellow-50 border-yellow-200 text-yellow-700" },
          { label: "Inactive",      value: stats?.inactive?? "—", color: "bg-red-50    border-red-200    text-red-600"    },
        ].map(s => (
          <div key={s.label} className={`rounded-xl border p-4 ${s.color}`}>
            <p className="text-xs font-medium opacity-70">{s.label}</p>
            <p className="text-2xl font-bold mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search users..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              {["User", "Role", "Department", "Status", "Last Login", "Actions"].map(h => (
                <th key={h} className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide px-5 py-3">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="border-b border-gray-50">
                  {[...Array(6)].map((_, j) => <td key={j} className="px-5 py-4"><div className="h-4 bg-gray-100 rounded animate-pulse w-24" /></td>)}
                </tr>
              ))
            ) : data?.data.length === 0 ? (
              <tr><td colSpan={6} className="px-5 py-16 text-center">
                <Shield className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-400 text-sm">No users found.</p>
              </td></tr>
            ) : data?.data.map((user: any) => (
              <tr key={user.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0", avatarBg(user.firstName))}>
                      {user.firstName[0]}{user.lastName[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{user.firstName} {user.lastName}</p>
                      <p className="text-xs text-gray-400">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", ROLE_COLORS[user.role as keyof typeof ROLE_COLORS])}>
                    {ROLE_LABELS[user.role as keyof typeof ROLE_LABELS]}
                  </span>
                </td>
                <td className="px-5 py-4 text-sm text-gray-600">{user.department || "—"}</td>
                <td className="px-5 py-4">
                  <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", STATUS_COLORS[user.status])}>
                    {user.status}
                  </span>
                </td>
                <td className="px-5 py-4 text-xs text-gray-400">
                  {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString("en-IN") : "Never"}
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-1">
                    <button onClick={() => { setEditUser(user); setShowModal(true); }} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600" title="Edit">
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    {user.status === "ACTIVE" ? (
                      <button onClick={() => deactivateMutation.mutate(user.id)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500" title="Deactivate">
                        <UserX className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button onClick={() => activateMutation.mutate(user.id)} className="p-1.5 rounded hover:bg-green-50 text-gray-400 hover:text-green-600" title="Activate">
                        <UserCheck className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button onClick={() => { if (confirm("Delete this user permanently?")) deleteMutation.mutate(user.id); }} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-500">Page {page} of {data.totalPages}</p>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50 disabled:opacity-40">Prev</button>
              <button disabled={page === data.totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50 disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {showModal && <UserFormModal user={editUser} onClose={() => setShowModal(false)} />}
    </div>
  );
}