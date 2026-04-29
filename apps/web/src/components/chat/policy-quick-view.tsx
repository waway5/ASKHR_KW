"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronDown, FileText, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface PolicyQuickViewProps {
  title: string
  category: string
  content: string
  highlightedTerms?: string[]
}

export function PolicyQuickView({
  title,
  category,
  content,
  highlightedTerms = [],
}: PolicyQuickViewProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  const highlightText = (text: string) => {
    if (highlightedTerms.length === 0) return text

    const regex = new RegExp(`(${highlightedTerms.join("|")})`, "gi")
    const parts = text.split(regex)

    return parts.map((part, i) => {
      const isHighlighted = highlightedTerms.some(
        (term) => term.toLowerCase() === part.toLowerCase()
      )
      return isHighlighted ? (
        <mark
          key={i}
          className="bg-yellow-200 px-1 rounded dark:bg-yellow-800"
        >
          {part}
        </mark>
      ) : (
        part
      )
    })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-md"
    >
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold">{title}</CardTitle>
            </div>
            <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded">
              {category}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-3">
            {highlightText(content.slice(0, 150))}
            {content.length > 150 && !isExpanded && "..."}
          </p>

          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="border-t pt-3 mt-3"
              >
                <p className="text-sm">{highlightText(content)}</p>
              </motion.div>
            )}
          </AnimatePresence>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full mt-2"
          >
            {isExpanded ? (
              "Show Less"
            ) : (
              <>
                <ChevronDown className="mr-2 h-4 w-4" />
                View Full Policy
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  )
}