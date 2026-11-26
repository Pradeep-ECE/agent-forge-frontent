import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Bot, LayoutDashboard, Wrench, FileText, MessageSquare, LogOut, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useUploadGuard } from "../context/UploadGuardContext";

const navItems = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/agents", label: "My Agents", icon: Bot },
  { to: "/tools", label: "Tool Marketplace", icon: Wrench },
  { to: "/documents", label: "Knowledge Base", icon: FileText },
  { to: "/playground", label: "Playground", icon: MessageSquare },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { isUploading, attemptNavigate } = useUploadGuard();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    if (isUploading) {
      attemptNavigate("/login");
      return;
    }
    logout();
    navigate("/login");
  };

  const handleNavClick = (e, to) => {
    if (isUploading && location.pathname !== to) {
      e.preventDefault();
      attemptNavigate(to);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Fixed/Sticky Full-Height Sidebar */}
      <aside className="w-64 h-screen sticky top-0 shrink-0 bg-slate-900/80 border-r border-slate-800 flex flex-col justify-between p-4">
        <div>
          <div className="flex items-center gap-2.5 px-2 py-3 mb-6">
            <div className="p-2 bg-indigo-600 rounded-lg text-white">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight block">AgentForge</span>
              <span className="text-[11px] text-slate-400">AI Orchestration Studio</span>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                onClick={(e) => handleNavClick(e, to)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? "bg-indigo-600/15 text-indigo-400 border border-indigo-500/20"
                      : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  {label}
                </span>
                {to === "/documents" && isUploading && (
                  <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-800">
          <div className="px-3 py-2 mb-2">
            <p className="text-xs font-medium text-slate-200 truncate">{user?.name || "Workspace User"}</p>
            <p className="text-[11px] text-slate-500 truncate">{user?.email || ""}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8">
        <div className="max-w-6xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}