"use client";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { Brain, CheckCircle2, XCircle, Sparkles } from "lucide-react";

export function FeatureQuiz() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  // Confetti dots for the correct answer
  const confetti = Array.from({ length: 15 });

  return (
    <section className="py-24 relative z-10 bg-[rgba(255,120,172,0.04)] dark:bg-muted/30">
      <div className="container mx-auto px-6">
        <div className="flex flex-col-reverse lg:flex-row items-center gap-16">
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={isInView ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="flex-1 w-full"
          >
            <div className="relative">
              <div className="absolute top-1/4 right-1/4 w-64 h-64 bg-secondary/15 dark:bg-secondary/30 blur-[80px] rounded-full pointer-events-none" />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
                {/* Active Quiz Card */}
                <div className="md:col-span-2 glass-panel rounded-2xl p-6 border-primary/30 shadow-2xl shadow-primary/10">
                  <div className="flex justify-between items-center mb-6">
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-secondary/20 text-secondary border border-secondary/30">
                      Hard Difficulty
                    </span>
                    <span className="text-sm font-mono text-muted-foreground">02:45</span>
                  </div>
                  
                  <h3 className="text-lg font-medium mb-6">
                    Which neurotransmitter is most directly associated with reward-motivated behavior and learning?
                  </h3>
                  
                  <div className="space-y-3">
                    <div className="p-4 rounded-xl border border-destructive/50 bg-destructive/10 flex justify-between items-center text-sm">
                      Serotonin
                      <XCircle className="w-5 h-5 text-destructive" />
                    </div>
                    
                    <div className="relative">
                      {isInView && confetti.map((_, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 1, scale: 0, x: "50%", y: "50%" }}
                          animate={{ 
                            opacity: 0, 
                            scale: Math.random() * 1.5 + 0.5,
                            x: `${(Math.random() - 0.5) * 200}%`,
                            y: `${(Math.random() - 0.5) * 200}%`,
                          }}
                          transition={{ duration: 1.5, ease: "easeOut", delay: 1 }}
                          className="absolute right-4 top-1/2 w-2 h-2 rounded-full z-20 pointer-events-none"
                          style={{
                            backgroundColor: ['#22c55e', '#FF78AC', '#A8D5E3', '#eab308'][Math.floor(Math.random() * 4)]
                          }}
                        />
                      ))}
                      <motion.div 
                        initial={{ scale: 1 }}
                        animate={isInView ? { scale: [1, 1.02, 1] } : {}}
                        transition={{ delay: 1, duration: 0.5 }}
                        className="p-4 rounded-xl border border-green-500/50 bg-green-500/10 flex justify-between items-center text-sm ring-2 ring-green-500/50 ring-offset-2 ring-offset-background relative z-10"
                      >
                        Dopamine
                        <motion.div
                          initial={{ scale: 0, rotate: -180 }}
                          animate={isInView ? { scale: 1, rotate: 0 } : {}}
                          transition={{ type: "spring", delay: 1 }}
                        >
                          <CheckCircle2 className="w-5 h-5 text-green-500" />
                        </motion.div>
                      </motion.div>
                    </div>

                    <div className="p-4 rounded-xl border bg-card hover:bg-accent transition-colors text-sm text-muted-foreground">
                      Acetylcholine
                    </div>
                  </div>
                </div>

                {/* AI Feedback Card */}
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={isInView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: 1.5, duration: 0.5 }}
                  className="glass-panel rounded-2xl p-5 border-l-4 border-l-primary"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Brain className="w-4 h-4 text-primary" />
                    <span className="text-sm font-bold">AI Insight</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    You frequently confuse Serotonin and Dopamine. Remember: Dopamine = Drive/Reward, Serotonin = Mood/Satisfaction.
                  </p>
                </motion.div>

                {/* Stats Card */}
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={isInView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: 1.7, duration: 0.5 }}
                  className="glass-panel rounded-2xl p-5 flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Current Streak</p>
                    <p className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-500">12 Days</p>
                  </div>
                  <div className="w-12 h-12 rounded-full border-4 border-primary/30 border-t-primary flex items-center justify-center relative">
                    <Sparkles className="w-4 h-4 text-primary absolute -top-2 -right-2" />
                    <span className="text-xs font-bold">85%</span>
                  </div>
                </motion.div>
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
            <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-secondary/10 text-secondary mb-2">
              <Brain className="w-6 h-6" />
            </div>
            <h2 className="text-4xl md:text-5xl font-bold leading-tight">
              Adaptive Quiz Engine
            </h2>
            <p className="text-lg text-muted-foreground">
              Stop reviewing what you already know. Our AI creates targeted quizzes that probe your weak points, adapting difficulty in real-time based on your performance.
            </p>
            
            <div className="grid grid-cols-2 gap-6 mt-8">
              <div>
                <h4 className="text-xl font-bold mb-2">Spaced Repetition</h4>
                <p className="text-sm text-muted-foreground">Optimized review schedules built mathematically around your forgetting curve.</p>
              </div>
              <div>
                <h4 className="text-xl font-bold mb-2">Deep Analytics</h4>
                <p className="text-sm text-muted-foreground">Granular insights into your knowledge gaps and learning velocity.</p>
              </div>
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
}
