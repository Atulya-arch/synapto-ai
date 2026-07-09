"use client";

import StaticPageTemplate from "@/components/StaticPageTemplate";
import { BookOpen } from "lucide-react";

export default function BlogPage() {
  return (
    <StaticPageTemplate title="Synapto Blog">
      <div className="space-y-6">
        <p className="text-base text-slate-800 dark:text-white font-semibold">Latest Study Insights & Strategies</p>
        
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-slate-50/50 dark:bg-zinc-900/40 border border-border/60 hover:border-brand-pink/50 cursor-pointer transition">
            <div className="flex items-center space-x-2 text-[10px] text-brand-pink font-bold uppercase tracking-wider mb-2">
              <BookOpen size={10} />
              <span>Cognitive Science</span>
              <span>&bull;</span>
              <span>July 2026</span>
            </div>
            <h4 className="font-bold text-slate-900 dark:text-white text-base mb-2">Why Active Recall Beats Re-reading (Every Single Time)</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              We look into the neuroscience of memory retrieval, illustrating how testing yourself signals your brain to form stronger synaptic connections compared to passively highlighting text.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50/50 dark:bg-zinc-900/40 border border-border/60 hover:border-brand-teal/50 cursor-pointer transition">
            <div className="flex items-center space-x-2 text-[10px] text-brand-teal font-bold uppercase tracking-wider mb-2">
              <BookOpen size={10} />
              <span>Time Management</span>
              <span>&bull;</span>
              <span>June 2026</span>
            </div>
            <h4 className="font-bold text-slate-900 dark:text-white text-base mb-2">How to Build a High-Recall Spacing Schedule</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Learn how to space out your study periods according to the Ebbinghaus Forgetting Curve to retain 90% of what you learn for exam day.
            </p>
          </div>
        </div>
      </div>
    </StaticPageTemplate>
  );
}
