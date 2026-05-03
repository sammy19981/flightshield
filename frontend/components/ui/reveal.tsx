"use client";

/**
 * Reveal — single source of truth for the "fade-up on scroll" motion that
 * runs across every dashboard. Keeps animations consistent + cheap (one
 * IntersectionObserver per element via Framer Motion's whileInView).
 */

import { motion, type HTMLMotionProps } from "framer-motion";
import * as React from "react";

interface Props extends Omit<HTMLMotionProps<"div">, "ref"> {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  asChild?: boolean;
}

export function Reveal({
  children,
  delay = 0,
  y = 14,
  className,
  ...rest
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
