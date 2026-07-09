"use client";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";

const stats = [
  { value: "10,000+", label: "Students Enrolled" },
  { value: "500K+", label: "Notes Processed" },
  { value: "2M+", label: "Questions Generated" },
  { value: "98%", label: "Improved Recall" },
];

export function Stats() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  return (
    <section className="py-20 border-y bg-primary/[0.03] dark:bg-background/50 backdrop-blur-md relative z-10">
      <div className="container mx-auto px-6">
        <div 
          ref={ref}
          className="grid grid-cols-2 md:grid-cols-4 gap-8 divide-x divide-border"
        >
          {stats.map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="text-center px-4"
            >
              <h4 className="text-3xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-br from-foreground to-muted-foreground mb-2">
                {stat.value}
              </h4>
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                {stat.label}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
