"use client";

import Link from "next/link";
import { BrainCircuit, ArrowLeft } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

interface StaticPageProps {
  title: string;
  children: React.ReactNode;
}

export default function StaticPageTemplate({ title, children }: StaticPageProps) {
  return (
    <div className="min-h-screen bg-background text-slate-900 dark:text-white bg-grid-pattern relative overflow-x-hidden font-sans flex flex-col justify-between transition-colors duration-300">
      {/* Background glow orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="bg-glow-orb w-[450px] h-[450px] top-[-10%] right-[-10%] bg-brand-pink/10" />
        <div className="bg-glow-orb w-[450px] h-[450px] bottom-[-10%] left-[-10%] bg-brand-teal/10" />
      </div>

      {/* Header */}
      <header className="sticky top-0 bg-background/80 backdrop-blur-md border-b border-slate-200/50 dark:border-zinc-900/60 z-30 py-4 transition-colors duration-300">
        <div className="max-w-5xl mx-auto px-6 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2.5">
            <div className="p-1.5 rounded-lg bg-gradient-to-tr from-brand-pink to-brand-teal text-white">
              <BrainCircuit size={18} />
            </div>
            <span className="font-bold text-base text-slate-900 dark:text-white">
              Synapto<span className="text-brand-teal">AI</span>
            </span>
          </Link>
          <div className="flex items-center space-x-4">
            <ThemeToggle />
            <Link href="/" className="text-xs font-bold px-3.5 py-2 border border-slate-200 dark:border-zinc-800 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-850 flex items-center space-x-1.5 transition">
              <ArrowLeft size={12} />
              <span>Back</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-3xl mx-auto px-6 py-16 z-10 w-full flex-1">
        <h1 className="text-3xl sm:text-4xl font-extrabold mb-8 tracking-tight bg-gradient-to-r from-brand-pink to-brand-teal bg-clip-text text-transparent w-fit">
          {title}
        </h1>
        <div className="glass-panel p-8 rounded-3xl border border-slate-200/65 dark:border-zinc-900 shadow-md prose dark:prose-invert max-w-none text-sm text-slate-700 dark:text-zinc-300 leading-relaxed space-y-6">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/50 dark:border-zinc-900/60 py-6 text-center text-xs text-slate-500 dark:text-zinc-650 z-10 bg-white/10 dark:bg-zinc-950/10">
        <p>&copy; {new Date().getFullYear()} Synapto AI. All rights reserved.</p>
      </footer>
    </div>
  );
}
