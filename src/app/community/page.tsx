"use client";

import StaticPageTemplate from "@/components/StaticPageTemplate";
import { MessageSquare } from "lucide-react";

export default function CommunityPage() {
  return (
    <StaticPageTemplate title="Synapto Community Hub">
      <div className="space-y-6">
        <p className="text-base text-slate-800 dark:text-white font-semibold">Join thousands of students studying together</p>
        <p>
          Learning is better when shared. Connect with students worldwide who are using Synapto AI to master their curriculum. Share study strategies, notes, and quiz topics!
        </p>

        <div className="space-y-4 pt-4">
          <div className="p-5 rounded-2xl bg-slate-50/50 dark:bg-zinc-900/40 border border-border/60 hover:border-brand-pink/50 flex items-start space-x-4 transition cursor-pointer">
            <div className="p-2.5 rounded-xl bg-brand-pink/10 text-brand-pink shrink-0">
              <MessageSquare size={18} />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">Discord Student Forums</h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                Join our active student Discord channel to discuss preparation guides, active recall hacks, and receive quick support.
              </p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50/50 dark:bg-zinc-900/40 border border-border/60 hover:border-brand-teal/50 flex items-start space-x-4 transition cursor-pointer">
            <div className="p-2.5 rounded-xl bg-brand-teal/10 text-brand-teal shrink-0">
              <MessageSquare size={18} />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">Open Study Rooms</h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                Drop into live virtual co-studying rooms to log study goals alongside other learners.
              </p>
            </div>
          </div>
        </div>
      </div>
    </StaticPageTemplate>
  );
}
