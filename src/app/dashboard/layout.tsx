"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import ThemeToggle from "@/components/ThemeToggle";
import dynamic from "next/dynamic";
const GlobalChat = dynamic(() => import("@/components/GlobalChat"), { ssr: false });

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const pathname = usePathname();

  // Show floating AI Assistant ONLY on main dashboard and notes workspace pages
  const showChat = pathname === "/dashboard" || pathname === "/dashboard/notes";

  return (
    <div className="min-h-screen bg-background text-slate-900 dark:text-white transition-colors duration-300 relative overflow-hidden">
      {/* Ambient background glows for rich aesthetic */}
      <div className="bg-glow-orb w-[400px] h-[400px] top-[10%] left-[20%] bg-indigo-300/20 dark:bg-violet-600/10" />
      <div className="bg-glow-orb w-[500px] h-[500px] bottom-[10%] right-[10%] bg-rose-200/25 dark:bg-cyan-500/5" />

      {/* Sidebar navigation with collapsible state props */}
      <Sidebar isCollapsed={isCollapsed} onToggle={() => setIsCollapsed(!isCollapsed)} />

      {/* Dashboard container with dynamic padding depending on sidebar state */}
      <div className={`min-h-screen flex flex-col transition-all duration-300 ${isCollapsed ? "md:pl-20" : "md:pl-64"}`}>
        {/* Top Header Navbar */}
        <header className="h-16 px-6 md:px-8 flex items-center justify-between z-30 border-b border-slate-200/50 dark:border-zinc-900/60">
          <div className="flex items-center space-x-2 md:hidden">
            {/* Logo space for mobile */}
            <span className="font-extrabold text-base tracking-tight bg-gradient-to-r from-violet-600 to-cyan-500 bg-clip-text text-transparent pl-12">
              SynaptoAI
            </span>
          </div>
          <div className="hidden md:block">
            {/* Space for future search or breadcrumbs */}
          </div>
          <div className="flex items-center space-x-4 ml-auto">
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto pb-24">
          {children}
        </main>
      </div>

      {/* Global AI Chat Assistant (Only shown on matching pages) */}
      {showChat && <GlobalChat />}
    </div>
  );
}
