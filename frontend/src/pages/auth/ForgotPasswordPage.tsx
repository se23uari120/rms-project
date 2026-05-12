import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, BriefcaseBusiness, MailCheck } from "lucide-react";
import { authApi } from "@/lib/auth.api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
const schema = z.object({ email: z.string().email("Enter a valid email") });
type FormData = z.infer<typeof schema>;
export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });
  const onSubmit = async (data: FormData) => { setLoading(true); setError(""); try { await authApi.forgotPassword(data); setSubmitted(true); } catch { setError("Something went wrong. Please try again."); } finally { setLoading(false); } };
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-700 to-primary-500 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2.5 mb-8"><div className="w-10 h-10 rounded-xl bg-primary-600 flex items-center justify-center shadow"><BriefcaseBusiness className="w-5 h-5 text-white" /></div><h1 className="text-lg font-bold text-white">RMS Platform</h1></div>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          {submitted ? (
            <div className="text-center py-4"><div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4"><MailCheck className="w-7 h-7 text-green-600" /></div><h2 className="text-xl font-bold text-gray-900 mb-2">Check your inbox</h2><p className="text-sm text-gray-500 mb-6">If an account exists for that email, we sent a reset link.</p><Link to="/login"><Button variant="secondary" className="w-full">Back to login</Button></Link></div>
          ) : (
            <><Link to="/login" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6"><ArrowLeft className="w-4 h-4" /> Back to login</Link><h2 className="text-2xl font-bold text-gray-900 mb-1">Forgot password?</h2><p className="text-sm text-gray-500 mb-6">Enter your email and we will send you a reset link.</p>{error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}<form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4"><Input label="Email address" type="email" placeholder="you@company.com" required error={errors.email?.message} {...register("email")} /><Button type="submit" loading={loading} className="w-full" size="lg">Send reset link</Button></form></>
          )}
        </div>
      </div>
    </div>
  );
}
