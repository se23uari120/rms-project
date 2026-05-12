import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, BriefcaseBusiness, UserPlus, LogIn } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

const schema = z.object({ 
  email: z.string().email("Enter a valid email"), 
  password: z.string().min(6, "Password must be at least 6 characters"),
  firstName: z.string().optional(),
  lastName: z.string().optional()
});
type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string })?.from || "/dashboard";
  const { login, register: registerAction, isLoading } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [serverError, setServerError] = useState("");
  
  const { register, handleSubmit, setError, clearErrors, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });
  
  const onSubmit = async (data: FormData) => { 
    setServerError("");
    clearErrors();
    
    if (isRegistering) {
      let hasError = false;
      if (!data.firstName || data.firstName.trim() === "") { setError("firstName", { message: "First name is required" }); hasError = true; }
      if (!data.lastName || data.lastName.trim() === "") { setError("lastName", { message: "Last name is required" }); hasError = true; }
      if (hasError) return;
    }
    
    try { 
      if (isRegistering) {
        await registerAction({ email: data.email, password: data.password, firstName: data.firstName!, lastName: data.lastName! });
      } else {
        await login(data.email, data.password); 
      }
      navigate(from, { replace: true }); 
    } catch (err: any) { 
      setServerError(err?.response?.data?.message || (isRegistering ? "Registration failed. Please try again." : "Invalid email or password. Please try again.")); 
    } 
  };

  const toggleMode = () => {
    setIsRegistering(!isRegistering);
    setServerError("");
    clearErrors();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-700 to-primary-500 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-10 h-10 rounded-xl bg-primary-600 flex items-center justify-center shadow"><BriefcaseBusiness className="w-5 h-5 text-white" /></div>
          <div><p className="text-xs text-white/70">Recruitment Management System</p><h1 className="text-lg font-bold text-white">RMS Platform</h1></div>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-1">{isRegistering ? "Create an account" : "Welcome back"}</h2>
          <p className="text-sm text-gray-500 mb-6">{isRegistering ? "Sign up to get started" : "Sign in to your account to continue"}</p>
          {serverError && <div className="mb-5"><Alert variant="error">{serverError}</Alert></div>}
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            
            {isRegistering && (
              <div className="flex gap-4">
                <div className="flex-1">
                  <Input label="First name" placeholder="John" required={isRegistering} error={errors.firstName?.message} {...register("firstName")} />
                </div>
                <div className="flex-1">
                  <Input label="Last name" placeholder="Doe" required={isRegistering} error={errors.lastName?.message} {...register("lastName")} />
                </div>
              </div>
            )}

            <Input label="Email address" type="email" placeholder="you@company.com" autoComplete="email" required error={errors.email?.message} {...register("email")} />
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">Password <span className="text-red-500">*</span></label>
                {!isRegistering && <Link to="/forgot-password" className="text-xs text-primary-600 hover:underline">Forgot password?</Link>}
              </div>
              <div className="relative">
                <input type={showPassword ? "text" : "password"} placeholder="••••••••" autoComplete={isRegistering ? "new-password" : "current-password"} className={`w-full rounded-lg border px-3.5 py-2.5 text-sm pr-10 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors ${errors.password ? "border-red-400 bg-red-50" : "border-gray-300 hover:border-gray-400"}`} {...register("password")} />
                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">{showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
              </div>
              {errors.password && <p className="text-xs text-red-600">⚠ {errors.password.message}</p>}
            </div>
            <Button type="submit" loading={isLoading} className="w-full mt-2" size="lg">
              {isRegistering ? (
                <><UserPlus className="w-4 h-4 mr-2" /> Sign up</>
              ) : (
                <><LogIn className="w-4 h-4 mr-2" /> Sign in</>
              )}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-100 text-center">
            <p className="text-sm text-gray-600">
              {isRegistering ? "Already have an account?" : "Don't have an account?"}{" "}
              <button type="button" onClick={toggleMode} className="text-primary-600 font-medium hover:underline">
                {isRegistering ? "Sign in instead" : "Sign up"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
