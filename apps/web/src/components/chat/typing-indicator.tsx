"use client"

import { motion } from "framer-motion"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

export function TypingIndicator() {
  const dotVariants = {
    animate: (i: number) => ({
      scale: [1, 1.5, 1],
      opacity: [0.5, 1, 0.5],
      transition: {
        duration: 0.6,
        repeat: Infinity,
        delay: i * 0.15,
      },
    }),
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="flex gap-3"
    >
      <Avatar className="h-10 w-10 mt-1 shadow-md">
        <AvatarFallback className="bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold">HR</AvatarFallback>
      </Avatar>

      <div className="flex items-center gap-1 rounded-2xl bg-white/80 backdrop-blur-sm px-4 py-4 shadow-md border border-purple-100">
        <motion.div
          className="h-2.5 w-2.5 rounded-full bg-gradient-to-r from-violet-500 to-purple-500"
          variants={dotVariants}
          custom={0}
          animate="animate"
        />
        <motion.div
          className="h-2.5 w-2.5 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500"
          variants={dotVariants}
          custom={1}
          animate="animate"
        />
        <motion.div
          className="h-2.5 w-2.5 rounded-full bg-gradient-to-r from-fuchsia-500 to-pink-500"
          variants={dotVariants}
          custom={2}
          animate="animate"
        />
      </div>
    </motion.div>
  )
}