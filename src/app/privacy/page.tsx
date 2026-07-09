"use client";

import StaticPageTemplate from "@/components/StaticPageTemplate";

export default function PrivacyPage() {
  return (
    <StaticPageTemplate title="Privacy Policy">
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground">Last updated: July 2026</p>
        <p>
          At Synapto AI, we respect your privacy. We are committed to protecting the personal data you share with us.
        </p>
        <p className="font-semibold text-slate-800 dark:text-white text-base mt-4">1. Information We Collect</p>
        <p>
          - **Account Information:** When you sign up, we collect your name, email address, and encrypted credentials.
          <br />
          - **User Study Content:** We securely store notes, study goals, and quiz submissions inside your isolated workspace databases.
        </p>
        <p className="font-semibold text-slate-800 dark:text-white text-base mt-4">2. How We Use Data</p>
        <p>
          We use your data strictly to render your workspace dashboard, summarize study notes through our Groq AI API, and maintain account security. We do **not** sell, rent, or trade your data to third-party advertisers.
        </p>
      </div>
    </StaticPageTemplate>
  );
}
