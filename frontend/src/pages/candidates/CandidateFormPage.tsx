import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, X } from "lucide-react";
import { candidatesApi, ALL_SOURCES, SOURCE_LABELS, type CandidateSource } from "@/lib/candidates.api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

const SOURCES = ["LINKEDIN","NAUKRI","INDEED","REFERRAL","VENDOR","DIRECT","CAMPUS","OTHER"] as const;

const schema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName:  z.string().min(1, "Last name is required"),
  email:     z.string().email("Valid email required"),
  phone: z.string().optional(), location: z.string().optional(),
  currentTitle: z.string().optional(), currentCompany: z.string().optional(),
  totalExperience: z.coerce.number().optional(), noticePeriod: z.coerce.number().optional(),
  currentSalary: z.coerce.number().optional(), expectedSalary: z.coerce.number().optional(),
  currency: z.string().optional(), linkedinUrl: z.string().optional(),
  source: z.enum(SOURCES).optional(), summary: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export default function CandidateFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  const { data: candidate } = useQuery({ queryKey: ["candidate", id], queryFn: () => candidatesApi.getOne(id!), enabled: isEdit });
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { currency: "INR", source: "DIRECT" } });

  useEffect(() => {
    if (candidate) {
      reset({ firstName: candidate.firstName, lastName: candidate.lastName, email: candidate.email, phone: candidate.phone ?? "", location: candidate.location ?? "", currentTitle: candidate.currentTitle ?? "", currentCompany: candidate.currentCompany ?? "", totalExperience: candidate.totalExperience ?? undefined, noticePeriod: candidate.noticePeriod ?? undefined, currentSalary: candidate.currentSalary ?? undefined, expectedSalary: candidate.expectedSalary ?? undefined, currency: candidate.currency ?? "INR", linkedinUrl: candidate.linkedinUrl ?? "", source: candidate.source, summary: candidate.summary ?? "" });
      setSkills(candidate.skills || []);
      setTags(candidate.tags || []);
    }
  }, [candidate]);

  const addSkill = () => { const s = skillInput.trim(); if (s && !skills.includes(s)) setSkills(prev => [...prev, s]); setSkillInput(""); };
  const addTag   = () => { const t = tagInput.trim();   if (t && !tags.includes(t))   setTags(prev => [...prev, t]);     setTagInput("");   };

  const mutation = useMutation({
    mutationFn: (data: FormData) => isEdit ? candidatesApi.update(id!, { ...data, skills, tags }) : candidatesApi.create({ ...data, skills, tags } as any),
    onSuccess: (result) => { qc.invalidateQueries({ queryKey: ["candidates"] }); navigate(`/candidates/${result.id}`); },
  });

  const Field = ({ label, name, type = "text", placeholder = "" }: any) => (
    <Input label={label} type={type} placeholder={placeholder} error={(errors as any)[name]?.message} {...register(name)} />
  );

  return (
    <div className="max-w-3xl">
      <button onClick={() => navigate("/candidates")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6"><ArrowLeft className="w-4 h-4" /> Back to Candidates</button>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">{isEdit ? "Edit Candidate" : "Add New Candidate"}</h2>
      {mutation.isError && <div className="mb-5"><Alert variant="error">Something went wrong. Please try again.</Alert></div>}

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="flex flex-col gap-5">
        {/* Personal */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Personal Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <Field label="First Name" name="firstName" placeholder="Jane" />
            <Field label="Last Name"  name="lastName"  placeholder="Smith" />
            <Field label="Email"      name="email"     placeholder="jane@email.com" type="email" />
            <Field label="Phone"      name="phone"     placeholder="+91 98765 43210" />
            <Field label="Location"   name="location"  placeholder="Hyderabad, India" />
            <Field label="LinkedIn URL" name="linkedinUrl" placeholder="https://linkedin.com/in/..." />
          </div>
        </div>

        {/* Professional */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Professional Details</h3>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Current Title"   name="currentTitle"   placeholder="Senior Developer" />
            <Field label="Current Company" name="currentCompany" placeholder="TCS" />
            <Field label="Total Experience (yrs)" name="totalExperience" type="number" placeholder="5" />
            <Field label="Notice Period (days)"   name="noticePeriod"    type="number" placeholder="30" />
            <Field label="Current Salary"  name="currentSalary"  type="number" placeholder="800000" />
            <Field label="Expected Salary" name="expectedSalary" type="number" placeholder="1200000" />
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Source</label>
              <select {...register("source")} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
                {ALL_SOURCES.map(s => <option key={s} value={s}>{SOURCE_LABELS[s]}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Currency</label>
              <select {...register("currency")} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
                {[["INR","INR ₹"],["USD","USD $"],["GBP","GBP £"],["EUR","EUR €"]].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Skills */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Skills</h3>
          <div className="flex gap-2 mb-3">
            <input value={skillInput} onChange={e => setSkillInput(e.target.value)} onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addSkill())} placeholder="Type a skill and press Enter" className="flex-1 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            <Button type="button" variant="secondary" onClick={addSkill}>Add</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {skills.map(s => <span key={s} className="flex items-center gap-1.5 text-xs px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full">{s}<button type="button" onClick={() => setSkills(prev => prev.filter(x => x !== s))}><X className="w-3 h-3" /></button></span>)}
          </div>
        </div>

        {/* Tags */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Tags</h3>
          <div className="flex gap-2 mb-3">
            <input value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addTag())} placeholder="e.g. shortlisted, hot-candidate" className="flex-1 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            <Button type="button" variant="secondary" onClick={addTag}>Add</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {tags.map(t => <span key={t} className="flex items-center gap-1.5 text-xs px-2.5 py-1 bg-purple-50 text-purple-700 rounded-full">{t}<button type="button" onClick={() => setTags(prev => prev.filter(x => x !== t))}><X className="w-3 h-3" /></button></span>)}
          </div>
        </div>

        {/* Summary */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Summary</h3>
          <textarea rows={4} placeholder="Brief summary about the candidate..." {...register("summary")} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none" />
        </div>

        <div className="flex gap-3">
          <Button type="submit" loading={mutation.isPending} size="lg">{isEdit ? "Save Changes" : "Add Candidate"}</Button>
          <Button type="button" variant="secondary" size="lg" onClick={() => navigate("/candidates")}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
