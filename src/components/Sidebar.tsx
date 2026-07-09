"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { 
  LayoutDashboard, 
  FileText, 
  BrainCircuit, 
  CheckSquare, 
  LogOut, 
  Menu, 
  X, 
  Layers,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { useState, useEffect } from "react";

interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

export default function Sidebar({ isCollapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [xp, setXp] = useState(0);
  const [level, setLevel] = useState(1);

  useEffect(() => {
    if (!session) return;
    const fetchStats = async () => {
      try {
        const res = await fetch("/api/user/stats");
        if (res.ok) {
          const data = await res.json();
          setXp(data.xp ?? 0);
          setLevel(data.level ?? 1);
        }
      } catch (err) {
        console.error("Failed to fetch sidebar user stats:", err);
      }
    };

    fetchStats();

    // Listen for custom stats update events dispatched by page clients
    window.addEventListener("user-stats-updated", fetchStats);
    return () => {
      window.removeEventListener("user-stats-updated", fetchStats);
    };
  }, [session, pathname]);

  const menuItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Notes", href: "/dashboard/notes", icon: FileText },
    { name: "AI Quiz", href: "/dashboard/quiz", icon: BrainCircuit },
    { name: "Flashcards", href: "/dashboard/flashcards", icon: Layers },
    { name: "Tasks", href: "/dashboard/tasks", icon: CheckSquare },
  ];

  const handleSignOut = () => {
    signOut({ callbackUrl: "/" });
  };

  return (
    <>
      {/* Mobile Menu Trigger */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={isOpen}
        className="fixed top-4 left-4 z-50 p-2 rounded-lg glass-panel md:hidden text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 transition cursor-pointer"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Backdrop for mobile */}
      {isOpen && (
        <div 
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 dark:bg-black/60 md:hidden"
        />
      )}

      {/* Sidebar container */}
      <aside aria-label="Application navigation" role="navigation" className={`
        fixed top-0 bottom-0 left-0 z-40 
        glass-panel border-r border-slate-200/80 dark:border-zinc-800/80
        flex flex-col justify-between p-4 md:p-6
        transition-all duration-300 ease-in-out
        ${isCollapsed ? "md:w-20 w-64" : "md:w-64 w-64"}
        ${isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
      `}>
        <div>
          {/* Clickable Logo - Redirects to Landing Page */}
          <div className="flex items-center justify-between mb-8 mt-2">
            <Link href="/" className="flex items-center space-x-3 hover:opacity-90 active:scale-98 transition-all block overflow-hidden">
              <div className="p-2 rounded-xl bg-gradient-to-tr from-brand-pink to-brand-teal text-white shrink-0">
                <BrainCircuit size={24} className="animate-pulse" />
              </div>
              {!isCollapsed && (
                <div className="transition-all duration-300">
                  <h1 className="font-bold text-xl tracking-tight text-slate-900 dark:text-white">
                    Synapto<span className="text-brand-teal">AI</span>
                  </h1>
                  <p className="text-[10px] text-slate-500 dark:text-zinc-500 uppercase tracking-widest font-semibold">Study Companion</p>
                </div>
              )}
            </Link>
            
            {/* Collapse Toggle Button (Desktop Only) */}
            {!isCollapsed ? (
              <button 
                onClick={onToggle}
                className="hidden md:flex p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-slate-800 dark:hover:text-white border border-transparent hover:border-slate-200 dark:hover:border-zinc-800 transition cursor-pointer"
                title="Collapse Sidebar"
              >
                <ChevronLeft size={16} />
              </button>
            ) : (
              <button 
                onClick={onToggle}
                className="hidden md:flex p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-slate-800 dark:hover:text-white border border-transparent hover:border-slate-200 dark:hover:border-zinc-800 transition cursor-pointer mx-auto"
                title="Expand Sidebar"
              >
                <ChevronRight size={16} />
              </button>
            )}
          </div>

          {/* Nav Links */}
          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  title={isCollapsed ? item.name : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  className={`
                    flex items-center rounded-xl text-sm font-medium transition-all duration-200 border
                    ${isCollapsed ? "justify-center p-3" : "space-x-3 px-4 py-3"}
                    ${isActive 
                      ? "bg-primary/10 dark:bg-gradient-to-r dark:from-brand-pink/20 dark:to-brand-teal/10 border-primary/20 text-primary dark:text-white shadow-lg dark:shadow-primary/5" 
                      : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 border-transparent"}
                  `}
                >
                  <Icon size={18} className={`${isActive ? "text-primary dark:text-brand-teal" : "text-slate-500 dark:text-zinc-400"} shrink-0`} />
                  {!isCollapsed && <span className="transition-all duration-300">{item.name}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Card & Logout */}
        <div className="space-y-4">
          <div 
            className={`p-3 rounded-xl glass-panel bg-white/20 dark:bg-white/5 border border-slate-200/50 dark:border-white/5 ${isCollapsed ? "flex justify-center" : ""}`}
            title={isCollapsed ? `${session?.user?.name || "User"} (Level ${level} - ${xp % 500}/500 XP)` : undefined}
          >
            <div className={`${isCollapsed ? "" : "flex flex-col space-y-2"}`}>
              <div className="flex items-center space-x-3">
                <div className="relative shrink-0">
                  <div className="h-9 w-9 rounded-full bg-gradient-to-br from-brand-pink to-brand-teal flex items-center justify-center text-white font-bold text-sm shadow-md shadow-primary/10">
                    {session?.user?.name ? session.user.name[0].toUpperCase() : "U"}
                  </div>
                  {isCollapsed && (
                    <span className="absolute -top-1.5 -right-1.5 bg-violet-600 text-white font-bold text-[7px] h-4 w-4 rounded-full border border-white dark:border-zinc-950 flex items-center justify-center shadow select-none">
                      {level}
                    </span>
                  )}
                </div>
                {!isCollapsed && (
                  <div className="overflow-hidden transition-all duration-300">
                    <p className="text-xs font-semibold text-slate-800 dark:text-white truncate">{session?.user?.name || "User"}</p>
                    <p className="text-[10px] text-slate-500 dark:text-zinc-500 truncate">{session?.user?.email || "study@synapto-ai"}</p>
                  </div>
                )}
              </div>
              
              {!isCollapsed && (
                <div className="pt-2 border-t border-slate-200/50 dark:border-zinc-800/50 space-y-1">
                  <div className="flex justify-between text-[8px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
                    <span>Lvl {level}</span>
                    <span>{xp % 500} / 500 XP</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200/50 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 rounded-full transition-all duration-500"
                      style={{ width: `${((xp % 500) / 500) * 100}%` }}
                      role="progressbar"
                      aria-valuenow={xp % 500}
                      aria-valuemin={0}
                      aria-valuemax={500}
                      aria-label="XP progress to next level"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={handleSignOut}
            title={isCollapsed ? "Sign Out" : undefined}
            aria-label="Sign out of SynaptoAI"
            className={`w-full flex items-center justify-center rounded-xl text-xs font-semibold text-slate-500 dark:text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 border border-transparent hover:border-rose-200 dark:hover:border-rose-500/20 transition-all duration-200 cursor-pointer ${isCollapsed ? "p-3 justify-center" : "space-x-2 px-4 py-2.5"}`}
          >
            <LogOut size={14} className="shrink-0" />
            {!isCollapsed && <span className="transition-all duration-300">Sign Out</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
