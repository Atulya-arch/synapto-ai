"use client";

import StaticPageTemplate from "@/components/StaticPageTemplate";

export default function CareersPage() {
  return (
    <StaticPageTemplate title="Careers at Synapto AI">
      <div className="space-y-6">
        <p className="text-base font-semibold text-slate-800 dark:text-white">Help us build the command center for the mind.</p>
        <p>
          We are a distributed team of engineers, designers, and cognitive scientists obsessed with speed and active recall. We move quickly and care deeply about premium visual layout structures and lightning-fast software.
        </p>

        <div className="space-y-4 pt-4 border-t border-border/40">
          <h3 className="font-bold text-slate-800 dark:text-white text-base">Open Positions:</h3>
          
          <div className="p-5 rounded-2xl bg-slate-50/50 dark:bg-zinc-900/40 border border-border/60 hover:border-brand-pink/50 transition">
            <div className="flex justify-between items-center mb-2">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">Full-Stack Next.js Engineer</h4>
              <span className="text-[10px] uppercase font-bold text-brand-pink bg-brand-pink/10 px-2 py-0.5 rounded">Remote</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Maintain React 19 / Next.js workspaces and design premium light/dark surface components. Familiarity with Tailwind CSS and Prisma ORM is highly appreciated.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50/50 dark:bg-zinc-900/40 border border-border/60 hover:border-brand-teal/50 transition">
            <div className="flex justify-between items-center mb-2">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">AI Infrastructure Specialist</h4>
              <span className="text-[10px] uppercase font-bold text-brand-teal bg-brand-teal/10 px-2 py-0.5 rounded">Remote</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Integrate ultra-fast LLM API pipelines and fine-tune revision prompt contexts for custom quiz generation and analytics reporting.
            </p>
          </div>
        </div>

        <p className="text-xs text-muted-foreground pt-4 text-center">
          Interested? Send your resume and portfolio to <span className="font-semibold text-foreground">careers@synapto.ai</span>
        </p>
      </div>
    </StaticPageTemplate>
  );
}
