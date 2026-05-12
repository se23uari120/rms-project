import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { jobsApi, type CreateJobPayload } from "@/lib/jobs.api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

const schema = z.object({
  title: z.string().min(2, "Job title is required"),
  department: z.string().min(1, "Department is required"),
  location: z.string().min(1, "Location is required"),
  jobType: z.enum(["FULL_TIME","PART_TIME","CONTRACT","INTERNSHIP","FREELANCE"]).optional(),
  experienceLevel: z.enum(["ENTRY","MID","SENIOR","LEAD","MANAGER","DIRECTOR"]).optional(),
  headcount: z.coerce.number().min(1).optional(),
  minSalary: z.coerce.number().optional(),
  maxSalary: z.coerce.number().optional(),
  currency: z.string().optional(),
  description: z.string().optional(),
  requirements: z.string().optional(),
  responsibilities: z.string().optional(),
  benefits: z.string().optional(),
  targetDate: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export default function JobFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: job } = useQuery({ queryKey: ["job", id], queryFn: () => jobsApi.getOne(id!), enabled: isEdit });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { jobType: "FULL_TIME", experienceLevel: "MID", headcount: 1, currency: "INR" } });

  useEffect(() => { if (job) reset({ title: job.title, department: job.department, location: job.location, jobType: job.jobType, experienceLevel: job.experienceLevel, headcount: job.headcount, minSalary: job.minSalary ?? undefined, maxSalary: job.maxSalary ?? undefined, currency: job.currency ?? "INR", description: job.description ?? "", requirements: job.requirements ?? "", responsibilities: job.responsibilities ?? "", benefits: job.benefits ?? "", targetDate: job.targetDate ? job.targetDate.split("T")[0] : "" }); }, [job]);

  const mutation = useMutation({
    mutationFn: (data: FormData) => isEdit ? jobsApi.update(id!, data) : jobsApi.create(data as CreateJobPayload),
    onSuccess: (result) => { qc.invalidateQueries({ queryKey: ["jobs"] }); navigate(`/jobs/${result.id}`); },
  });

  const Field = ({ label, name, type = "text", placeholder = "" }: any) => (
    <Input label={label} type={type} placeholder={placeholder} error={(errors as any)[name]?.message} {...register(name)} />
  );

  const SelectField = ({ label, name, options }: any) => (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <select {...register(name)} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
        {options.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );

  const TextareaField = ({ label, name, placeholder = "", rows = 4 }: any) => (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <textarea rows={rows} placeholder={placeholder} {...register(name)} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none" />
    </div>
  );

  return (
    <div className="max-w-3xl">
      <button onClick={() => navigate("/jobs")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Jobs
      </button>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">{isEdit ? "Edit Job" : "Create New Job"}</h2>

      {mutation.isError && <div className="mb-5"><Alert variant="error">Something went wrong. Please try again.</Alert></div>}

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="flex flex-col gap-6">

        {/* Basic Info */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Basic Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><Field label="Job Title" name="title" placeholder="e.g. Senior React Developer" /></div>
            <Field label="Department" name="department" placeholder="e.g. Engineering" />
            <Field label="Location" name="location" placeholder="e.g. Hyderabad / Remote" />
            <SelectField label="Job Type" name="jobType" options={[{ value: "FULL_TIME", label: "Full Time" }, { value: "PART_TIME", label: "Part Time" }, { value: "CONTRACT", label: "Contract" }, { value: "INTERNSHIP", label: "Internship" }, { value: "FREELANCE", label: "Freelance" }]} />
            <SelectField label="Experience Level" name="experienceLevel" options={[{ value: "ENTRY", label: "Entry Level" }, { value: "MID", label: "Mid Level" }, { value: "SENIOR", label: "Senior" }, { value: "LEAD", label: "Lead" }, { value: "MANAGER", label: "Manager" }, { value: "DIRECTOR", label: "Director" }]} />
            <Field label="Headcount" name="headcount" type="number" placeholder="1" />
            <Field label="Target Close Date" name="targetDate" type="date" />
          </div>
        </div>

        {/* Salary */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Salary Range</h3>
          <div className="grid grid-cols-3 gap-4">
            <Field label="Min Salary" name="minSalary" type="number" placeholder="500000" />
            <Field label="Max Salary" name="maxSalary" type="number" placeholder="1200000" />
            <SelectField label="Currency" name="currency" options={[{ value: "INR", label: "INR ₹" }, { value: "USD", label: "USD $" }, { value: "GBP", label: "GBP £" }, { value: "EUR", label: "EUR €" }]} />
          </div>
        </div>

        {/* Details */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Job Details</h3>
          <div className="flex flex-col gap-4">
            <TextareaField label="Job Description" name="description" placeholder="Describe the role..." rows={4} />
            <TextareaField label="Responsibilities" name="responsibilities" placeholder="Key responsibilities..." rows={4} />
            <TextareaField label="Requirements" name="requirements" placeholder="Required skills and qualifications..." rows={4} />
            <TextareaField label="Benefits" name="benefits" placeholder="Perks and benefits..." rows={3} />
          </div>
        </div>

        <div className="flex gap-3">
          <Button type="submit" loading={mutation.isPending} size="lg">{isEdit ? "Save Changes" : "Create Job"}</Button>
          <Button type="button" variant="secondary" size="lg" onClick={() => navigate("/jobs")}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
