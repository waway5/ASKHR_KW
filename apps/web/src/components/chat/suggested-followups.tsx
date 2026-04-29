"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Sparkles, Lightbulb } from "lucide-react"
import { Badge } from "@/components/ui/badge"

interface SuggestedFollowupsProps {
  onSelect: (suggestion: string) => void
  conversationContext?: string
}

const defaultSuggestions = [
  "Berapa sisa cuti (PTO) saya?",
  "Bagaimana cara mengajukan kerja remote?",
  "Tampilkan kebijakan cuti sakit",
  "Siapa HRBP saya?",
]

export function SuggestedFollowups({ onSelect, conversationContext }: SuggestedFollowupsProps) {
  const [suggestions, setSuggestions] = useState<string[]>(defaultSuggestions)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!conversationContext) return

    async function generateSuggestions() {
      setLoading(true)
      try {
        const response = await fetch("/api/suggestions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ context: conversationContext }),
        })

        if (response.ok) {
          const data = await response.json()
          if (data.suggestions?.length > 0) {
            setSuggestions(data.suggestions)
          }
        }
      } catch (error) {
        console.error("Failed to get suggestions:", error)
      } finally {
        setLoading(false)
      }
    }

    const timeout = setTimeout(generateSuggestions, 2000)
    return () => clearTimeout(timeout)
  }, [conversationContext])

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-wrap gap-2"
    >
      <div className="flex items-center gap-1 text-xs text-muted-foreground w-full mb-1">
        <Lightbulb className="h-3 w-3" />
        <span>Saran pertanyaan lanjutan</span>
      </div>

      {loading ? (
        <div className="flex gap-2">
          <Badge variant="secondary" className="animate-pulse">Memuat...</Badge>
        </div>
      ) : (
        suggestions.slice(0, 4).map((suggestion, index) => (
          <Badge
            key={index}
            variant="secondary"
            className="cursor-pointer hover:bg-secondary/80 transition-colors"
            onClick={() => onSelect(suggestion)}
          >
            <Sparkles className="mr-1 h-3 w-3" />
            {suggestion.length > 40 ? suggestion.slice(0, 40) + "..." : suggestion}
          </Badge>
        ))
      )}
    </motion.div>
  )
}
