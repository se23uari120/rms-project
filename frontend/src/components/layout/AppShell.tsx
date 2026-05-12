import { useState } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { ROLE_LABELS, ROLE_COLORS } from "@/types/auth";
import { LayoutDashboard, Briefcase, Users, Building2, FileSearch, BarChart3, Settings, LogOut, ChevronLeft, ChevronRight, BriefcaseBusiness, Bell, User } from "lucide-react";
const NAV = [
  { to: "/dashboard",      label: "Dashboard",      icon: LayoutDashboard },
  { to: "/jobs",           label: "Jobs",           icon: Briefcase },
  { to: "/candidates",     label: "Candidates",     icon: Users },
  { to: "/vendors",        label: "Vendors",        icon: Building2 },
  { to: "/resume-checker", label: "Resume Checker", icon: FileSearch },
  { to: "/analytics",      label: "Analytics",      icon: BarChart3 },
  { to: "/users",          label: "Users",          icon: User },
  { to: "/settings",       label: "Settings",       icon: Settings },
];
export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const handleLogout = async () => { await logout(); navigate("/login"); };
  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <aside className={cn("flex flex-col bg-primary-900 text-white transition-all duration-300 shrink-0", collapsed ? "w-16" : "w-60")}>
        <div className="flex items-center gap-3 px-4 py-5 border-b border-primary-700">
          <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0"><BriefcaseBusiness className="w-4 h-4 text-white" /></div>
          {!collapsed && <span className="text-sm font-bold tracking-tight whitespace-nowrap">RMS Platform</span>}
        </div>
        <nav className="flex-1 px-2 py-4 flex flex-col gap-1 overflow-y-auto">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors", isActive ? "bg-white/15 text-white" : "text-primary-200 hover:bg-white/10 hover:text-white")}>
              <Icon className="w-4 h-4 shrink-0" />{!collapsed && <span className="whitespace-nowrap">{label}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-primary-700 p-2">
          {!collapsed && user && <div className="px-2 py-2 mb-1"><p className="text-sm font-medium text-white truncate">{user.firstName} {user.lastName}</p><span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", ROLE_COLORS[user.role])}>{ROLE_LABELS[user.role]}</span></div>}
          <button onClick={handleLogout} className="flex items-center gap-3 w-full rounded-lg px-3 py-2 text-sm text-primary-200 hover:bg-white/10 hover:text-white transition-colors"><LogOut className="w-4 h-4 shrink-0" />{!collapsed && "Logout"}</button>
          <button onClick={() => setCollapsed((v) => !v)} className="flex items-center gap-3 w-full rounded-lg px-3 py-2 text-sm text-primary-200 hover:bg-white/10 hover:text-white transition-colors mt-1">{collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}{!collapsed && "Collapse"}</button>
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0">
          <h1 className="text-base font-semibold text-gray-800">{NAV.find((n) => location.pathname.startsWith(n.to))?.label ?? "RMS"}</h1>
          <div className="flex items-center gap-3">
            <button className="relative p-2 rounded-lg hover:bg-gray-100 text-gray-500"><Bell className="w-4 h-4" /><span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" /></button>
            <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white text-xs font-bold">{user?.firstName?.[0]}{user?.lastName?.[0]}</div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6"><Outlet /></main>
      </div>
    </div>
  );
}
