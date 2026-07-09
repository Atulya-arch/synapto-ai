"use client";

import StaticPageTemplate from "@/components/StaticPageTemplate";

export default function AboutPage() {
  return (
    <StaticPageTemplate title="About Synapto AI">
      <div className="space-y-4">
        <p className="font-semibold text-slate-800 dark:text-white text-base">Our Mission</p>
        <p>
          Synapto AI was founded on a simple premise: learning shouldn't be about endless hours of mindless highlighting or passive reading. Cognitive science tells us that the most effective way to remember is through **active recall** and **spaced repetition**.
        </p>
        <p>
          We build tools that naturally fit into your study workflow. With the help of state-of-the-art AI models, we automate the hard parts of study prep—like formatting summary notes, drafting quiz questions, and generating productivity reminders—allowing you to focus entirely on learning.
        </p>
        <p className="font-semibold text-slate-800 dark:text-white text-base mt-6">Our Technology</p>
        <p>
          Synapto AI leverages Next.js, Postgres, and the ultra-fast Llama-3.3-70b-versatile model through Groq's high-speed API to compute summaries and quiz compilations in under 2 seconds.
        </p>
      </div>
    </StaticPageTemplate>
  );
}
