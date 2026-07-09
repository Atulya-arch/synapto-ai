"use client";

import StaticPageTemplate from "@/components/StaticPageTemplate";

export default function ChangelogPage() {
  return (
    <StaticPageTemplate title="Synapto Changelog">
      <div className="space-y-6">
        <p className="text-base text-slate-800 dark:text-white font-semibold">Latest Updates & Release Notes</p>

        <div className="space-y-6">
          {/* Version 1.2 */}
          <div className="space-y-2">
            <div className="flex items-center space-x-2.5">
              <span className="text-xs font-bold px-2 py-0.5 bg-brand-pink/15 text-brand-pink rounded-md">v1.2.0</span>
              <span className="text-[10px] text-muted-foreground uppercase font-bold">July 2026</span>
            </div>
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">Visual Theme Redesign & Landing page integration</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              - Added complete pink, teal, and cream design themes to light and dark modes.
              - Unified Next.js routing with customizable subpages.
              - Integrated new landing page with responsive layouts.
            </p>
          </div>

          {/* Version 1.1 */}
          <div className="space-y-2 pt-4 border-t border-border/40">
            <div className="flex items-center space-x-2.5">
              <span className="text-xs font-bold px-2 py-0.5 bg-brand-teal/15 text-brand-teal rounded-md">v1.1.0</span>
              <span className="text-[10px] text-muted-foreground uppercase font-bold">June 2026</span>
            </div>
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">Interactive Quiz Board and AI Analytics</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              - Implemented interactive quiz option selectors.
              - Added circular progress gauge charts and confetti animations.
              - Configured custom difficulty levels (Easy, Medium, Hard) routed to Groq LLM prompts.
            </p>
          </div>
        </div>
      </div>
    </StaticPageTemplate>
  );
}
