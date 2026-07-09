"use client";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { BookOpen, Sparkles, Network } from "lucide-react";

export function FeatureNotes() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="features" className="py-24 relative z-10">
      <div className="container mx-auto px-6">
        <div className="flex flex-col lg:flex-row items-center gap-16">
          
          <motion.div 
            ref={ref}
            initial={{ opacity: 0, x: -50 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8 }}
            className="flex-1 space-y-6"
          >
            <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-primary/10 text-primary mb-2">
              <BookOpen className="w-6 h-6" />
            </div>
            <h2 className="text-4xl md:text-5xl font-bold leading-tight">
              Hyper-Intelligent Workspace
            </h2>
            <p className="text-lg text-muted-foreground">
              Don't just take notes. Synapto reads along with you, automatically generating summaries, extracting key concepts, and identifying blind spots in your knowledge before you even ask.
            </p>
            
            <ul className="space-y-4 mt-8">
              {[
                "Instant AI Summarization",
                "Concept Mapping & Entity Extraction",
                "Automatic Flashcard Generation"
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center">
                    <Sparkles className="w-3 h-3 text-primary" />
                  </div>
                  <span className="font-medium">{item}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={isInView ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="flex-1 w-full"
          >
            <div className="glass-panel rounded-2xl p-2 relative">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-3/4 bg-primary/15 dark:bg-primary/20 blur-3xl rounded-full pointer-events-none" />
              
              <div className="bg-card rounded-xl border p-4 shadow-xl relative overflow-hidden">
                <div className="flex gap-4 h-[350px]">
                  {/* Text editor side */}
                  <div className="flex-[2] space-y-4 pr-4 border-r">
                    <h3 className="text-xl font-bold font-serif">Neuroplasticity & Learning</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Neuroplasticity, also known as neural plasticity, or brain plasticity, is the ability of neural networks in the brain to change through growth and reorganization. These changes range from individual neuron pathways making new connections, to systematic adjustments like cortical remapping.
                    </p>
                    <div className="h-2 w-3/4 bg-muted rounded-full" />
                    <div className="h-2 w-full bg-muted rounded-full" />
                    <div className="h-2 w-5/6 bg-muted rounded-full" />
                  </div>

                  {/* AI Panel side */}
                  <div className="flex-1 space-y-4">
                    <div className="flex items-center gap-2 text-primary text-xs font-semibold uppercase tracking-wider mb-4">
                      <Network className="w-4 h-4" /> AI Analysis
                    </div>
                    
                    <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 space-y-2">
                      <span className="text-xs font-medium text-primary">Key Concept</span>
                      <p className="text-xs font-medium">Cortical Remapping</p>
                      <p className="text-[10px] text-muted-foreground">The brain's ability to repurpose neural real estate.</p>
                    </div>

                    <div className="bg-secondary/5 border border-secondary/20 rounded-lg p-3 space-y-2">
                      <span className="text-xs font-medium text-secondary">Suggested Quiz</span>
                      <p className="text-[10px] text-muted-foreground">"Explain the difference between growth and reorganization in neural networks."</p>
                      <button className="text-[10px] bg-secondary text-secondary-foreground px-2 py-1 rounded mt-1 font-medium">Add to Deck</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
}
