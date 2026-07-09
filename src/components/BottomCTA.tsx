"use client";

import { motion } from "framer-motion";
import { Button } from "./ui/button";
import Link from "next/link";

export function BottomCTA() {
  return (
    <section className="py-32 relative z-10 overflow-hidden">
      <div className="absolute inset-0 bg-primary/5" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl h-[500px] bg-primary/30 dark:bg-primary/20 blur-[100px] dark:blur-[120px] rounded-full pointer-events-none" />
      
      <div className="container mx-auto px-6 relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="max-w-3xl mx-auto glass-panel rounded-3xl p-12 md:p-16 border-primary/20 shadow-2xl shadow-primary/10 dark:shadow-none"
        >
          <h2 className="text-4xl md:text-5xl font-extrabold mb-6">
            Ready to upgrade your mind?
          </h2>
          <p className="text-xl text-muted-foreground mb-10 max-w-xl mx-auto">
            Join thousands of top-tier students who have already transformed the way they learn with Synapto AI.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register" className="w-full sm:w-auto">
              <Button size="lg" className="rounded-full text-lg px-8 h-14 w-full sm:w-auto shadow-[0_0_40px_hsl(var(--primary)/0.4)]">
                Start for Free
              </Button>
            </Link>
            <p className="text-sm text-muted-foreground mt-4 sm:mt-0 sm:absolute sm:-bottom-8">
              No credit card required. Cancel anytime.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
