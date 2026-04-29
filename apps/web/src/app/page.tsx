"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, MessageSquare, FileText, BarChart3 } from "lucide-react"

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-violet-50 via-purple-50 to-fuchsia-50">
      <div className="container mx-auto px-4 py-16">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            className="mx-auto mb-8 h-24 w-24 rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 flex items-center justify-center shadow-2xl"
          >
            <MessageSquare className="h-12 w-12 text-white" />
          </motion.div>
          
          <h1 className="text-5xl font-bold gradient-text mb-4">
            ASKHR KW
          </h1>
          <p className="text-xl text-purple-600/70 mb-8 max-w-2xl mx-auto">
            AI-Powered HR Assistant for Kuwait
          </p>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-2xl p-8 max-w-2xl mx-auto border border-purple-100"
          >
            <p className="text-lg text-purple-900 mb-6">
              Welcome to ASKHR KW - Your intelligent HR assistant. 
              Get answers to your HR questions instantly.
            </p>
            <Link href="/login">
              <Button className="bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:shadow-lg transition-all duration-300 text-white font-semibold px-8 py-6 text-lg rounded-xl">
                Get Started
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto"
          >
            {[
              { icon: MessageSquare, title: "Instant Answers", desc: "Get HR answers in seconds" },
              { icon: FileText, title: "Policy Lookup", desc: "Search company policies easily" },
              { icon: BarChart3, title: "Smart Analytics", desc: "HR insights and reports" },
            ].map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 + i * 0.1 }}
                className="bg-white/60 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-purple-100 hover:shadow-xl transition-all duration-300"
              >
                <feature.icon className="h-8 w-8 text-purple-600 mb-3" />
                <h3 className="font-semibold text-purple-900 mb-2">{feature.title}</h3>
                <p className="text-sm text-purple-600/70">{feature.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </main>
  )
}
