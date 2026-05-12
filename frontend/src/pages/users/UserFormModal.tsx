import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { usersApi } from "@/lib/users.api";
import { ROLE_LABELS } from "@/types/auth";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

const ALL_ROLES = ["SUPER_ADMIN","HR_ADMIN","RECRUITER","HIRING_MANAGER","INTERVIEWER","VENDOR","READ_ONLY"];

export default function UserFormModal({ user, onClose }: { user?: any; onClose: () => void }) {
  const isEdit = !!user;
  const qc = useQueryClient();

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      firstName:  user?.firstName  || "",
      lastName:   user?.lastName   || "",
      email:      user?.email      || "",
      role:       user?.role       || "RECRUITER",
      department: user?.department || "",
      password:   "",
    },
  });

  const mutation = useMutation({
    mutationFn: (data: any) => isEdit
      ? usersApi.update(user.id, { firstName: data.firstName, lastName: data.lastName, role: data.role, department: data.department })
      : usersApi.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); qc.invalidateQueries({ queryKey: ["userStats"] }); onClose(); },
  });

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-gray-900">{isEdit ? "Edit User" : "Invite New User"}</h3>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-gray-100 text-gray-400"><X className="w-4 h-4" /></button>
        </div>

        {mutation.isError && <div className="mb-4"><Alert variant="error">Something went wrong. Email may already be in use.</Alert></div>}

        <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="First Name" required {...register("firstName")} placeholder="Jane" />
            <Input label="Last Name"  required {...register("lastName")}  placeholder="Smith" />
          </div>
          {!isEdit && <Input label="Email" type="email" required {...register("email")} placeholder="jane@company.com" />}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Role</label>
            <select {...register("role")} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
              {ALL_ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r as keyof typeof ROLE_LABELS]}</option>)}
            </select>
          </div>
          <Input label="Department" {...register("department")} placeholder="Engineering" />
          {!isEdit && <Input label="Temporary Password" type="password" {...register("password")} placeholder="Leave blank to auto-generate" hint="User will be prompted to change on first login" />}

          <div className="flex gap-3 mt-2">
            <Button type="submit" loading={mutation.isPending} className="flex-1">{isEdit ? "Save Changes" : "Send Invite"}</Button>
            <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          </div>
        </form>
      </div>
    </div>
  );
}