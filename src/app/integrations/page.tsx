"use client";

import StaticPageTemplate from "@/components/StaticPageTemplate";
import { Link2, CheckCircle2 } from "lucide-react";

export default function IntegrationsPage() {
  return (
    <StaticPageTemplate title="Synapto Integrations">
      <div className="space-y-6">
        <p className="text-base text-slate-800 dark:text-white font-semibold">Connect with Your Favorite Learning Tools</p>
        <p>
          Synapto AI is built to centralize your study materials. Connect and sync seamlessly across the platforms you already use to compile notes and schedules.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
          <div className="p-5 rounded-2xl bg-slate-50/50 dark:bg-zinc-900/40 border border-border/60 flex items-start space-x-4">
            <div className="p-2.5 rounded-xl bg-brand-pink/10 text-brand-pink shrink-0">
              <Link2 size={18} />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm flex items-center space-x-1.5">
                <span>Notion Workspace Sync</span>
                <CheckCircle2 size={12} className="text-emerald-500" />
              </h4>
              <p className="text-[11px] text-muted-foreground leading-relaxed mt-1">
                Import complete Notion workspaces, databases, or lecture pages directly into Synapto to summarize and quiz.
              </p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50/50 dark:bg-zinc-900/40 border border-border/60 flex items-start space-x-4">
            <div className="p-2.5 rounded-xl bg-brand-teal/10 text-brand-teal shrink-0">
              <Link2 size={18} />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm flex items-center space-x-1.5">
                <span>Google Drive Notes</span>
                <CheckCircle2 size={12} className="text-emerald-500" />
              </h4>
              <p className="text-[11px] text-muted-foreground leading-relaxed mt-1">
                Link folders in your Google Drive to auto-sync revision docs and draft study schedules directly.
              </p>
            </div>
          </div>
        </div>
      </div>
    </StaticPageTemplate>
  );
}
