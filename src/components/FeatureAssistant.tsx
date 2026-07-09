"use client";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { MessageSquare, Zap, Cpu } from "lucide-react";

export function FeatureAssistant() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section className="py-24 relative z-10 bg-[rgba(255,120,172,0.04)] dark:bg-muted/30">
      <div className="container mx-auto px-6">
        <div className="flex flex-col-reverse lg:flex-row items-center gap-16">
          
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="flex-1 w-full flex justify-center"
          >
            <div className="w-full max-w-sm glass-panel rounded-3xl p-4 shadow-2xl relative border-primary/20">
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-primary/15 dark:bg-primary/30 blur-2xl rounded-full" />
              
              {/* Chat Header */}
              <div className="flex items-center gap-3 pb-4 border-b">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary p-[2px]">
                  <div className="w-full h-full bg-card rounded-full flex items-center justify-center">
                    <Cpu className="w-5 h-5 text-primary" />
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold text-sm">Synapto Assistant</h4>
                  <p className="text-xs text-green-500 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> Always Active
                  </p>
                </div>
              </div>

              {/* Chat Body */}
              <div className="py-6 space-y-4 h-[300px] overflow-hidden flex flex-col justify-end">
                <div className="bg-muted p-3 rounded-2xl rounded-tl-sm w-[85%] text-sm">
                  I noticed you struggled with the "Action Potential" quiz. Want me to break it down simply?
                </div>
                <div className="bg-primary text-primary-foreground p-3 rounded-2xl rounded-tr-sm w-[75%] self-end text-sm">
                  Yes please, use an analogy.
                </div>
                <div className="bg-muted p-3 rounded-2xl rounded-tl-sm w-[90%] text-sm relative">
                  <div className="absolute -left-2 top-2 w-4 h-4 bg-primary/20 rounded-full flex items-center justify-center">
                    <Zap className="w-2 h-2 text-primary" />
                  </div>
                  Think of it like flushing a toilet: it's all or nothing. Once triggered, it fires completely, then needs a refractory period before firing again.
                </div>
              </div>

              {/* Chat Input */}
              <div className="pt-4 border-t relative">
                <div className="w-full bg-background border rounded-full h-10 px-4 text-sm flex items-center text-muted-foreground">
                  Ask anything...
                </div>
                <button className="absolute right-2 top-5 p-1.5 bg-primary text-primary-foreground rounded-full">
                  <MessageSquare className="w-3 h-3" />
                </button>
              </div>
            </div>
          </motion.div>

          <motion.div 
            ref={ref}
            initial={{ opacity: 0, x: 50 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8 }}
            className="flex-1 space-y-6"
          >
            <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-gradient-to-br from-primary to-secondary text-primary-foreground mb-2 shadow-lg shadow-primary/20">
              <Cpu className="w-6 h-6" />
            </div>
            <h2 className="text-4xl md:text-5xl font-bold leading-tight">
              Omnipresent AI Tutor
            </h2>
            <p className="text-lg text-muted-foreground">
              Stuck on a concept? The Synapto Assistant floats across all your workspaces, ready to explain complex topics using analogies tailored to your specific background knowledge.
            </p>
            
            <ul className="space-y-4 mt-8">
              {[
                "Context-Aware Explanations",
                "Socratic Questioning Mode",
                "Voice-to-Text Dictation"
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-secondary rounded-full" />
                  <span className="font-medium">{item}</span>
                </li>
              ))}
            </ul>
          </motion.div>

        </div>
      </div>
    </section>
  );
}
