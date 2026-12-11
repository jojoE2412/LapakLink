"use client";

'use client';

import { motion } from 'framer-motion';
import { forwardRef, type ReactNode } from 'react';

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
  duration?: number;
  ease?: [number, number, number, number];
}

const ScrollReveal = forwardRef<HTMLDivElement, ScrollRevealProps>(function ScrollReveal(
  { children, className, delay = 0, distance = 28, duration = 0.5, ease = [0.22, 1, 0.36, 1] },
  ref,
) {
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: false, amount: "some" }}
      transition={{ duration, ease, delay }}
    >
      {children}
    </motion.div>
  );
});

export default ScrollReveal;
