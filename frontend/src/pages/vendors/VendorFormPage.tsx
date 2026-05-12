import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, X } from "lucide-react";
import { vendorsApi } from "@/lib/vendors.api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

export default function VendorFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [specialization, setSpecialization] = useState<string[]>([]);
  const [specInput, setSpecInput] = useState("");

  const { data: vendor } = useQuery({ queryKey: ["vendor", id], queryFn: () => vendorsApi.getOne(id!), enabled: isEdit });
  const { register, handleSubmit, reset } = useForm({ defaultValues: { name:"", email:"", phone:"", website:"", contactPerson:"", category:"APPROVED", rating:"", commissionRate:"", notes:"", address:"", gstin:"" } });

  useEffect(() => {
    if (vendor) {
      reset({ name: vendor.name, email: vendor.email, phone: vendor.phone??"", website: vendor.website??"", contactPerson: vendor.contactPerson??"", category: vendor.category, rating: vendor.rating?.toString()??"", commissionRate: vendor.commissionRate?.toString()??"", notes: vendor.notes??"", address: vendor.address??"", gstin: vendor.gstin??"" });
      setSpecialization(vendor.specialization || []);
    }
  }, [vendor]);

  const addSpec = () => { const s = specInput.trim(); if (s && !specialization.includes(s)) setSpecialization(p => [...p, s]); setSpecInput(""); };

  const mutation = useMutation({
    mutationFn: (data: any) => {
      const payload = { ...data, specialization, rating: data.rating ? parseInt(data.rating) : undefined, commissionRate: data.commissionRate ? parseFloat(data.commissionRate) : undefined };
      return isEdit ? vendorsApi.update(id!, payload) : vendorsApi.create(payload);
    },
    onSuccess: (result: any) => { qc.invalidateQueries({ queryKey: ["vendors"] }); navigate(`/vendors/${result.id}`); },
  });

  return (
    <div className="max-w-3xl">
      <button onClick={() => navigate("/vendors")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6"><ArrowLeft className="w-4 h-4" /> Back to Vendors</button>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">{isEdit ? "Edit Vendor" : "Add New Vendor"}</h2>
      {mutation.isError && <div className="mb-5"><Alert variant="error">Something went wrong. Email may already be in use.</Alert></div>}

      <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="flex flex-col gap-5">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Basic Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><Input label="Agency / Vendor Name" required {...register("name")} placeholder="ABC Staffing Solutions" /></div>
            <Input label="Email" type="email" required {...register("email")} placeholder="contact@vendor.com" />
            <Input label="Phone" {...register("phone")} placeholder="+91 98765 43210" />
            <Input label="Contact Person" {...register("contactPerson")} placeholder="John Doe" />
            <Input label="Website" {...register("website")} placeholder="https://vendor.com" />
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Category</label>
              <select {...register("category")} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
                <option value="APPROVED">Approved</option>
                <option value="PREFERRED">Preferred</option>
                <option value="BLACKLISTED">Blacklisted</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Rating (1-5)</label>
              <select {...register("rating")} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
                <option value="">Not rated</option>
                {[1,2,3,4,5].map(r => <option key={r} value={r}>{"⭐".repeat(r)} ({r})</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Commercial Details</h3>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Commission Rate (%)" type="number" {...register("commissionRate")} placeholder="8.5" />
            <Input label="GSTIN" {...register("gstin")} placeholder="22AAAAA0000A1Z5" />
            <div className="col-span-2"><Input label="Address" {...register("address")} placeholder="123, Business Park, Hyderabad" /></div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Specialization</h3>
          <div className="flex gap-2 mb-3">
            <input value={specInput} onChange={e => setSpecInput(e.target.value)} onKeyDown={e => e.key==="Enter"&&(e.preventDefault(),addSpec())} placeholder="e.g. React, Java, Data Science..." className="flex-1 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            <Button type="button" variant="secondary" onClick={addSpec}>Add</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {specialization.map(s => <span key={s} className="flex items-center gap-1.5 text-xs px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full">{s}<button type="button" onClick={() => setSpecialization(p => p.filter(x => x!==s))}><X className="w-3 h-3"/></button></span>)}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Notes</h3>
          <textarea rows={3} {...register("notes")} placeholder="Internal notes about this vendor..." className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none" />
        </div>

        <div className="flex gap-3">
          <Button type="submit" loading={mutation.isPending} size="lg">{isEdit ? "Save Changes" : "Add Vendor"}</Button>
          <Button type="button" variant="secondary" size="lg" onClick={() => navigate("/vendors")}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}