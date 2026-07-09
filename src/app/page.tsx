"use client";

import { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { Stats } from "@/components/Stats";
import { FeatureNotes } from "@/components/FeatureNotes";
import { FeatureQuiz } from "@/components/FeatureQuiz";
import { FeatureTasks } from "@/components/FeatureTasks";
import { FeatureAssistant } from "@/components/FeatureAssistant";
import { BottomCTA } from "@/components/BottomCTA";
import { Footer } from "@/components/Footer";
import { FloatingOrbs } from "@/components/FloatingOrbs";
import { ShieldCheck, Zap } from "lucide-react";

function PricingPlans() {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("annual");

  return (
    <section id="pricing" className="py-24 relative z-10 border-t border-border/40 scroll-mt-20">
      <div className="container mx-auto px-6 max-w-5xl text-center">
        <div className="space-y-4 mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
            Pricing Plans
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight">Subtle & transparent pricing</h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-md mx-auto">
            Start studying for free, or unlock premium performance analytics and unlimited AI features.
          </p>

          {/* Monthly / Annual Toggle Switch */}
          <div className="flex items-center justify-center space-x-3 pt-6">
            <span className={`text-xs font-semibold ${billingCycle === "monthly" ? "text-foreground" : "text-muted-foreground"}`}>
              Billed Monthly
            </span>
            <button 
              onClick={() => setBillingCycle(billingCycle === "monthly" ? "annual" : "monthly")}
              className="w-11 h-6 rounded-full bg-muted border border-border p-0.5 transition relative flex items-center cursor-pointer"
              aria-label="Toggle billing cycle"
            >
              <div 
                className={`w-5 h-5 rounded-full bg-white shadow-md transition-all ${billingCycle === "annual" ? "translate-x-5" : "translate-x-0"}`} 
              />
            </button>
            <span className={`text-xs font-semibold flex items-center space-x-1.5 ${billingCycle === "annual" ? "text-foreground" : "text-muted-foreground"}`}>
              <span>Billed Annually</span>
              <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-1.5 py-0.2 rounded font-bold">
                Save 25%
              </span>
            </span>
          </div>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto items-stretch">
          {/* Free Plan */}
          <div className="glass-panel p-8 rounded-3xl border border-border/80 flex flex-col justify-between text-left relative overflow-hidden transition duration-300">
            <div>
              <h3 className="text-xl font-bold">Basic Scholar</h3>
              <p className="text-xs text-muted-foreground mt-1">Perfect for essential revisions and simple concept checks.</p>
              
              <div className="my-6">
                <span className="text-4xl font-extrabold">₹0</span>
                <span className="text-xs text-muted-foreground ml-1">forever free</span>
              </div>

              <ul className="space-y-3.5 text-xs text-muted-foreground border-t border-border/60 pt-6">
                <li className="flex items-center space-x-2">
                  <ShieldCheck size={14} className="text-secondary" />
                  <span>Create note workspaces</span>
                </li>
                <li className="flex items-center space-x-2">
                  <ShieldCheck size={14} className="text-secondary" />
                  <span>Basic AI notes summary list</span>
                </li>
                <li className="flex items-center space-x-2">
                  <ShieldCheck size={14} className="text-secondary" />
                  <span>Standard Easy-difficulty revision quizzes</span>
                </li>
                <li className="flex items-center space-x-2">
                  <ShieldCheck size={14} className="text-secondary" />
                  <span>Academic tasks milestone logger</span>
                </li>
              </ul>
            </div>

            <div className="pt-8">
              <Link 
                href="/register" 
                className="w-full py-3.5 bg-muted hover:bg-muted/80 border border-border text-foreground rounded-xl text-xs font-bold transition flex items-center justify-center cursor-pointer active:scale-98"
              >
                Try for free
              </Link>
            </div>
          </div>

          {/* Premium Plan */}
          <div className="glass-panel p-8 rounded-3xl border-2 border-primary flex flex-col justify-between text-left relative overflow-hidden transition duration-300 shadow-xl shadow-primary/5">
            <div className="absolute top-3 right-3 bg-primary/10 text-primary border border-primary/20 text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md">
              Popular
            </div>
            <div>
              <h3 className="text-xl font-bold flex items-center space-x-2">
                <span>Synapto Premium</span>
                <Zap size={16} className="text-primary shrink-0" />
              </h3>
              <p className="text-xs text-muted-foreground mt-1">Unlock detailed analytics, custom difficulties, and unlimited AI.</p>
              
              <div className="my-6">
                {billingCycle === "annual" ? (
                  <div>
                    <span className="text-4xl font-extrabold">₹90</span>
                    <span className="text-xs text-muted-foreground ml-1">/ month</span>
                    <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-1">₹1,080 billed annually (Save ₹360!)</p>
                  </div>
                ) : (
                  <div>
                    <span className="text-4xl font-extrabold">₹120</span>
                    <span className="text-xs text-muted-foreground ml-1">/ month</span>
                    <p className="text-[10px] text-muted-foreground font-medium mt-1">Billed month-to-month</p>
                  </div>
                )}
              </div>

              <ul className="space-y-3.5 text-xs text-muted-foreground border-t border-border/60 pt-6">
                <li className="flex items-center space-x-2">
                  <ShieldCheck size={14} className="text-primary" />
                  <span className="font-semibold text-foreground">Unlimited workspaces & notes</span>
                </li>
                <li className="flex items-center space-x-2">
                  <ShieldCheck size={14} className="text-primary" />
                  <span>Deep AI synthesis & summaries</span>
                </li>
                <li className="flex items-center space-x-2">
                  <ShieldCheck size={14} className="text-primary" />
                  <span className="font-semibold text-foreground">Custom Difficulties (Easy, Medium, Hard)</span>
                </li>
                <li className="flex items-center space-x-2">
                  <ShieldCheck size={14} className="text-primary" />
                  <span className="font-semibold text-foreground">AI Performance Analytics & Reports</span>
                </li>
                <li className="flex items-center space-x-2">
                  <ShieldCheck size={14} className="text-primary" />
                  <span>Personalized study schedules & tips</span>
                </li>
                <li className="flex items-center space-x-2">
                  <ShieldCheck size={14} className="text-primary" />
                  <span>Unlimited floating AI Assistant Chat</span>
                </li>
              </ul>
            </div>

              <div className="pt-8">
                <Link 
                  href="/register?plan=premium" 
                  className="w-full py-3.5 bg-primary text-primary-foreground hover:opacity-95 rounded-xl text-xs font-bold transition flex items-center justify-center cursor-pointer active:scale-98 shadow-md shadow-primary/10"
                >
                  Explore plans
                </Link>
              </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground bg-grid-pattern relative overflow-x-hidden font-sans flex flex-col justify-between">
      <FloatingOrbs />
      <Navbar />
      <main className="flex-1">
        <Hero />
        <Stats />
        <FeatureNotes />
        <FeatureQuiz />
        <FeatureTasks />
        <FeatureAssistant />
        <PricingPlans />
        <BottomCTA />
      </main>
      <Footer />
    </div>
  );
}
