"use client";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { KanbanSquare, Clock, ArrowRight } from "lucide-react";

export function FeatureTasks() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  const tasks = [
    { title: "Review Chapter 4", time: "25 min", tag: "High Priority", color: "text-red-500", bg: "bg-red-500/10", border: "border-red-500/20" },
    { title: "Neuroscience Quiz", time: "15 min", tag: "Active Recall", color: "text-primary", bg: "bg-primary/10", border: "border-primary/20" },
    { title: "Read Paper on Synapses", time: "45 min", tag: "Reading", color: "text-blue-500", bg: "bg-blue-500/10", border: "border-blue-500/20" }
  ];

  return (
    <section className="py-24 relative z-10">
      <div className="container mx-auto px-6">
        <div className="flex flex-col lg:flex-row items-center gap-16">
          
          <motion.div 
            ref={ref}
            initial={{ opacity: 0, x: -50 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8 }}
            className="flex-1 space-y-6"
          >
            <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-accent text-accent-foreground mb-2">
              <KanbanSquare className="w-6 h-6" />
            </div>
            <h2 className="text-4xl md:text-5xl font-bold leading-tight">
              AI-Driven Study Planner
            </h2>
            <p className="text-lg text-muted-foreground">
              Don't just make a to-do list. Let AI analyze your upcoming exams, past performance, and energy levels to orchestrate the perfect study session timeline.
            </p>
            
            <button className="mt-4 flex items-center gap-2 text-primary font-medium hover:gap-3 transition-all">
              Explore Productivity Tools <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={isInView ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="flex-1 w-full"
          >
            <div className="glass-panel rounded-2xl p-6 relative">
              <div className="flex justify-between items-center mb-6 border-b pb-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" /> Today's Optimal Plan
                </h3>
                <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded-md font-medium">AI Generated</span>
              </div>
              
              <div className="space-y-4 relative before:absolute before:inset-y-0 before:left-[11px] before:w-[2px] before:bg-border before:z-0">
                {tasks.map((task, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, x: 20 }}
                    animate={isInView ? { opacity: 1, x: 0 } : {}}
                    transition={{ duration: 0.5, delay: 0.4 + (i * 0.1) }}
                    className="relative z-10 flex gap-4"
                  >
                    <div className="mt-1 w-6 h-6 rounded-full bg-background border-2 border-primary flex-shrink-0 flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                    </div>
                    <div className={`flex-1 p-4 rounded-xl border ${task.border} bg-card shadow-sm hover:shadow-md transition-shadow`}>
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium text-sm">{task.title}</h4>
                        <span className="text-xs font-mono text-muted-foreground">{task.time}</span>
                      </div>
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md ${task.bg} ${task.color}`}>
                        {task.tag}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
}
