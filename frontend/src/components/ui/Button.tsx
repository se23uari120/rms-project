import { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: "primary"|"secondary"|"ghost"|"danger"; size?: "sm"|"md"|"lg"; loading?: boolean; leftIcon?: ReactNode; rightIcon?: ReactNode; }
const variants = { primary: "bg-primary-600 text-white hover:bg-primary-700 focus:ring-primary-500 shadow-sm", secondary: "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-gray-400", ghost: "bg-transparent text-primary-600 hover:bg-primary-50 focus:ring-primary-500", danger: "bg-red-600 text-white hover:bg-red-700 focus:ring-red-500 shadow-sm" };
const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2.5 text-sm", lg: "px-6 py-3 text-base" };
export function Button({ variant="primary", size="md", loading, leftIcon, rightIcon, children, className, disabled, ...props }: ButtonProps) {
  return <button disabled={disabled||loading} className={cn("inline-flex items-center justify-center gap-2 rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed", variants[variant], sizes[size], className)} {...props}>{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : leftIcon}{children}{!loading && rightIcon}</button>;
}
