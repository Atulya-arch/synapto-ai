"use client";

import { motion } from "framer-motion";
import { Button } from "./ui/button";
import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";

export function Hero() {
  const { status } = useSession();
  return (
    <section className="relative min-h-[100dvh] flex items-center justify-center pt-20 pb-20 overflow-hidden">
      <div className="container mx-auto px-6 relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-panel mb-8 text-sm font-medium text-primary"
        >
          <Sparkles className="w-4 h-4" />
          <span>The next generation of study tools</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="text-5xl md:text-7xl lg:text-8xl font-extrabold tracking-tight mb-8 max-w-5xl mx-auto leading-tight"
        >
          Thought moving at <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">speed.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="text-lg md:text-2xl text-muted-foreground mb-10 max-w-2xl mx-auto"
        >
          A premium command center for your mind. Go from overwhelmed to in control with an AI-powered study ecosystem.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.4 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          {status === "authenticated" ? (
            <Link href="/dashboard" className="w-full sm:w-auto">
              <Button size="lg" className="rounded-full text-lg px-8 h-14 w-full sm:w-auto cursor-pointer">
                Go to Dashboard
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          ) : (
            <Link href="/register" className="w-full sm:w-auto">
              <Button size="lg" className="rounded-full text-lg px-8 h-14 w-full sm:w-auto cursor-pointer">
                Start Learning Free
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          )}
          <Button 
            size="lg" 
            variant="glass" 
            className="rounded-full text-lg px-8 h-14 w-full sm:w-auto cursor-pointer"
            onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}
          >
            See How It Works
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.8 }}
          className="mt-20 max-w-4xl mx-auto relative"
        >
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent z-10 h-full w-full pointer-events-none" />
          
          <div className="glass-panel rounded-2xl p-2 shadow-2xl shadow-pink-100/60 dark:shadow-2xl relative">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-secondary/10 rounded-2xl animate-pulse" />
            <div className="bg-card rounded-xl border overflow-hidden relative shadow-xl shadow-pink-100 dark:shadow-none">
              {/* Fake UI Header */}
              <div className="h-12 border-b bg-muted/30 flex items-center px-4 gap-4">
                <div className="flex gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500/80" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                  <div className="w-3 h-3 rounded-full bg-green-500/80" />
                </div>
                <div className="flex-1 max-w-md mx-auto bg-background rounded-md h-7 border text-xs flex items-center px-3 text-muted-foreground justify-center">
                  synapto.ai / workspace
                </div>
              </div>
              {/* Fake UI Body */}
              <div className="h-[400px] flex">
                <div className="w-48 border-r bg-muted/30 dark:bg-muted/10 p-4 space-y-4">
                  <div className="h-6 w-24 bg-primary/20 rounded-md" />
                  <div className="h-4 w-full bg-muted rounded-md" />
                  <div className="h-4 w-5/6 bg-muted rounded-md" />
                  <div className="h-4 w-full bg-muted rounded-md" />
                </div>
                <div className="flex-1 p-8 space-y-6">
                  <div className="h-8 w-1/3 bg-foreground/10 rounded-md" />
                  <div className="space-y-3">
                    <div className="h-4 w-full bg-foreground/5 rounded-md" />
                    <div className="h-4 w-full bg-foreground/5 rounded-md" />
                    <div className="h-4 w-4/5 bg-foreground/5 rounded-md" />
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-4">
                    <div className="h-32 bg-primary/5 rounded-xl border border-primary/20 p-4">
                      <div className="h-6 w-8 bg-primary/30 rounded-md mb-3" />
                      <div className="h-3 w-3/4 bg-primary/20 rounded-md mb-2" />
                      <div className="h-3 w-1/2 bg-primary/20 rounded-md" />
                    </div>
                    <div className="h-32 bg-secondary/5 rounded-xl border border-secondary/20 p-4">
                      <div className="h-6 w-8 bg-secondary/30 rounded-md mb-3" />
                      <div className="h-3 w-3/4 bg-secondary/20 rounded-md mb-2" />
                      <div className="h-3 w-1/2 bg-secondary/20 rounded-md" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
