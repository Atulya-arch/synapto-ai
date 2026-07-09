"use client";

import StaticPageTemplate from "@/components/StaticPageTemplate";
import { Download } from "lucide-react";

export default function GuidesPage() {
  return (
    <StaticPageTemplate title="Study Guides & Resources">
      <div className="space-y-6">
        <p className="text-base text-slate-800 dark:text-white font-semibold">Free downloadable PDFs and structured study roadmaps</p>

        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-slate-50/50 dark:bg-zinc-900/40 border border-border/60 hover:border-brand-pink/50 flex justify-between items-center transition cursor-pointer">
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">Active Recall Prep Blueprint</h4>
              <p className="text-[11px] text-muted-foreground mt-0.5">A structured PDF outlining spacing schedules, active testing intervals, and target metrics.</p>
            </div>
            <div className="p-2.5 rounded-xl bg-brand-pink/10 text-brand-pink shrink-0">
              <Download size={16} />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50/50 dark:bg-zinc-900/40 border border-border/60 hover:border-brand-teal/50 flex justify-between items-center transition cursor-pointer">
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">Exam Revision Syllabus Planner</h4>
              <p className="text-[11px] text-muted-foreground mt-0.5">An excel sheet layout template to schedule revision sessions ahead of finals.</p>
            </div>
            <div className="p-2.5 rounded-xl bg-brand-teal/10 text-brand-teal shrink-0">
              <Download size={16} />
            </div>
          </div>
        </div>
      </div>
    </StaticPageTemplate>
  );
}
