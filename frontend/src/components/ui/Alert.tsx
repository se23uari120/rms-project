import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CheckCircle2, XCircle, AlertTriangle, Info } from "lucide-react";
type AlertVariant = "success"|"error"|"warning"|"info";
const config: Record<AlertVariant, { icon: ReactNode; classes: string }> = {
  success: { icon: <CheckCircle2 className="w-4 h-4" />, classes: "bg-green-50 text-green-800 border-green-200" },
  error:   { icon: <XCircle className="w-4 h-4" />,      classes: "bg-red-50 text-red-800 border-red-200" },
  warning: { icon: <AlertTriangle className="w-4 h-4" />, classes: "bg-yellow-50 text-yellow-800 border-yellow-200" },
  info:    { icon: <Info className="w-4 h-4" />,          classes: "bg-blue-50 text-blue-800 border-blue-200" },
};
export function Alert({ variant="info", children }: { variant?: AlertVariant; children: ReactNode }) {
  const { icon, classes } = config[variant];
  return <div className={cn("flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm", classes)}><span className="mt-0.5 shrink-0">{icon}</span><span>{children}</span></div>;
}
