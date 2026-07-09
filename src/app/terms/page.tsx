"use client";

import StaticPageTemplate from "@/components/StaticPageTemplate";

export default function TermsPage() {
  return (
    <StaticPageTemplate title="Terms of Service">
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground">Last updated: July 2026</p>
        <p>
          By creating an account or using Synapto AI, you agree to comply with and be bound by the following terms.
        </p>
        <p className="font-semibold text-slate-800 dark:text-white text-base mt-4">1. Account Security</p>
        <p>
          You are responsible for keeping your login credentials confidential and for all actions taken under your account dashboard.
        </p>
        <p className="font-semibold text-slate-800 dark:text-white text-base mt-4">2. Proper Use of AI</p>
        <p>
          Our note summarizing and quiz generation engines are meant to assist study preparation. Users must not utilize our services for spam, mass automated scraping, or unauthorized academic integrity violations.
        </p>
      </div>
    </StaticPageTemplate>
  );
}
