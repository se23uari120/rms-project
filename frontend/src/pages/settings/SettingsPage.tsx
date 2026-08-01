import { useState } from "react";
import { User, Key, Bell, Shield, Palette } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useAuthStore } from "@/store/auth.store";
import { ROLE_LABELS, ROLE_COLORS } from "@/types/auth";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "profile", label: "My Profile", icon: User },
  { id: "security", label: "Security", icon: Shield },
  { id: "integrations", label: "API & Integrations", icon: Key },
  { id: "preferences", label: "Preferences", icon: Palette },
  { id: "notifications", label: "Notifications", icon: Bell },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("profile");
  const { user } = useAuthStore();
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => setIsSaving(false), 1000); // Simulate save
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your account settings and preferences.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar */}
        <aside className="w-full md:w-64 shrink-0">
          <nav className="flex flex-col gap-1 bg-white p-2 rounded-xl border border-gray-200 shadow-sm">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 relative overflow-hidden",
                    isActive
                      ? "bg-primary-50 text-primary-700"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  )}
                >
                  {isActive && <span className="absolute left-0 top-0 bottom-0 w-1 bg-primary-600 rounded-r-full shadow-[0_0_8px_rgba(79,70,229,0.5)]" />}
                  <Icon className={cn("w-4 h-4 z-10", isActive ? "text-primary-600" : "text-gray-400")} />
                  <span className="z-10">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden min-h-[400px]">
            
            {activeTab === "profile" && (
              <div className="p-6 space-y-6 animate-in fade-in duration-300">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Profile Information</h2>
                  <p className="text-sm text-gray-500">Update your personal details here.</p>
                </div>
                
                <div className="flex items-center gap-6 pb-6 border-b border-gray-100">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-primary-600 to-indigo-400 text-white flex items-center justify-center text-2xl font-bold shadow-lg ring-4 ring-white">
                    {user?.firstName?.[0]}{user?.lastName?.[0]}
                  </div>
                  <div>
                    <Button variant="secondary" size="sm">Change Avatar</Button>
                    <p className="text-xs text-gray-500 mt-2">JPG, GIF or PNG. Max size of 2MB.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input label="First Name" defaultValue={user?.firstName} />
                  <Input label="Last Name" defaultValue={user?.lastName} />
                  <div className="md:col-span-2">
                    <Input label="Email Address" type="email" defaultValue={user?.email} disabled hint="To change your email, please contact support." />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1 block">Role</label>
                    <div className="mt-1 flex items-center">
                      {user && (
                         <span className={cn("px-3 py-1.5 text-xs rounded-full font-medium border shadow-sm", ROLE_COLORS[user.role])}>
                           {ROLE_LABELS[user.role]}
                         </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-gray-100 mt-6">
                  <Button onClick={handleSave} loading={isSaving}>Save Changes</Button>
                </div>
              </div>
            )}

            {activeTab === "security" && (
              <div className="p-6 space-y-6 animate-in fade-in duration-300">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Security</h2>
                  <p className="text-sm text-gray-500">Manage your password and security preferences.</p>
                </div>
                
                <div className="space-y-4 max-w-md">
                  <Input label="Current Password" type="password" placeholder="••••••••" />
                  <Input label="New Password" type="password" placeholder="••••••••" />
                  <Input label="Confirm New Password" type="password" placeholder="••••••••" />
                </div>

                <div className="flex justify-end pt-4 border-t border-gray-100 mt-6">
                  <Button onClick={handleSave} loading={isSaving}>Update Password</Button>
                </div>
              </div>
            )}

            {activeTab === "integrations" && (
              <div className="p-6 space-y-6 animate-in fade-in duration-300">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">API & Integrations</h2>
                  <p className="text-sm text-gray-500">Connect third-party services and manage API keys for AI features.</p>
                </div>
                
                <div className="space-y-4">
                  {/* OpenAI */}
                  <div className="p-5 border border-gray-200 rounded-xl flex items-start justify-between bg-white hover:border-primary-300 hover:shadow-md transition-all group">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center group-hover:bg-primary-50 transition-colors">
                        <span className="text-xl">🤖</span>
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">OpenAI API Key</h3>
                        <p className="text-xs text-gray-500 mt-1">Used for AI candidate scoring and job matching.</p>
                      </div>
                    </div>
                    <Button variant="secondary" size="sm">Configure</Button>
                  </div>
                  
                  {/* LinkedIn */}
                  <div className="p-5 border border-gray-200 rounded-xl flex items-start justify-between bg-white hover:border-[#0077b5] hover:shadow-md transition-all group">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-[#0077b5]/10 flex items-center justify-center group-hover:bg-[#0077b5] group-hover:text-white transition-colors text-[#0077b5] font-bold">
                        in
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">LinkedIn Integration</h3>
                        <p className="text-xs text-gray-500 mt-1">Used for candidate sourcing and invites.</p>
                      </div>
                    </div>
                    <Button variant="secondary" size="sm">Connect</Button>
                  </div>

                  {/* Twilio */}
                  <div className="p-5 border border-gray-200 rounded-xl flex items-start justify-between bg-white hover:border-red-300 hover:shadow-md transition-all group">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center group-hover:bg-red-500 group-hover:text-white transition-colors text-red-500 font-bold text-xl">
                        T
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">Twilio Setup</h3>
                        <p className="text-xs text-gray-500 mt-1">Required for WhatsApp outreach.</p>
                      </div>
                    </div>
                    <Button variant="secondary" size="sm">Configure</Button>
                  </div>
                </div>
              </div>
            )}

            {(activeTab === "preferences" || activeTab === "notifications") && (
              <div className="p-6 flex items-center justify-center h-[300px] animate-in fade-in duration-300">
                <div className="text-center">
                  <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-100 shadow-inner">
                    {activeTab === "preferences" ? <Palette className="w-8 h-8 text-gray-400" /> : <Bell className="w-8 h-8 text-gray-400" />}
                  </div>
                  <h3 className="text-lg font-medium text-gray-900">Coming Soon</h3>
                  <p className="text-sm text-gray-500 max-w-sm mt-1">This section is currently under development. Check back later for updates.</p>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
