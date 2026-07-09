"use client";

import StaticPageTemplate from "@/components/StaticPageTemplate";

export default function HelpPage() {
  return (
    <StaticPageTemplate title="Help Center & FAQ">
      <div className="space-y-6">
        <p className="text-base text-slate-800 dark:text-white font-semibold">Frequently Asked Questions</p>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">How does the AI Quiz generator work?</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Synapto AI reads the study notes in your workspace, identifies the core concepts, and calls our high-speed Groq API model (Llama 3.3) to compile multiple-choice questions matching your selected difficulty level.
            </p>
          </div>

          <div className="space-y-1.5 pt-4 border-t border-border/40">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">Is my data secure in the cloud?</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Absolutely. We encrypt all user credentials using bcrypt and store your notes, quizzes, and tasks in an isolated PostgreSQL instance hosted on Neon database cloud, protected by SSL encryption.
            </p>
          </div>

          <div className="space-y-1.5 pt-4 border-t border-border/40">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">How can I contact support?</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              You can reach our engineering and support team directly at <span className="font-semibold text-foreground">support@synapto.ai</span>. We aim to respond to all inquiries within 24 hours.
            </p>
          </div>
        </div>
      </div>
    </StaticPageTemplate>
  );
}
