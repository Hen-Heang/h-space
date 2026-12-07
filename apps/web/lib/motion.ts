// Shared page-entrance animation variants (motion/react).
//
// Deliberately quiet: a short fade with a tiny stagger and no slide, so a page
// settles in place instead of rising into view. Reduced-motion users get no
// movement either way (`MotionConfig reducedMotion="user"` in app-providers).

export function staggerContainer(staggerChildren = 0.015) {
  return {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren } },
  } as const
}

export const containerVariants = staggerContainer()

export const itemVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.15, ease: "easeOut" } },
} as const
