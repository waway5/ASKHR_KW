"use client"

import { useState, useRef, useEffect, ReactNode } from "react"
import { motion } from "framer-motion"
import { Send, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"

interface ChatInputProps {
  onSendMessage: (message: string) => void
  isLoading: boolean
  renderSpeechInput?: (isDisabled: boolean) => ReactNode
}

const quickActions = [
  { label: "Ajukan Cuti", message: "Saya ingin mengajukan cuti" },
  { label: "Cek Slip Gaji", message: "Bagaimana cara melihat slip gaji saya?" },
  { label: "Kebijakan HR", message: "Tampilkan kebijakan HR" },
  { label: "Cuti Sakit", message: "Bagaimana aturan cuti sakit?" },
]

export function ChatInput({ onSendMessage, isLoading, renderSpeechInput }: ChatInputProps) {
  const [message, setMessage] = useState("")
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`
    }
  }, [message])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim() || isLoading) return
    onSendMessage(message.trim())
    setMessage("")
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  const handleQuickAction = (actionMessage: string) => {
    setMessage(actionMessage)
    setTimeout(() => {
      onSendMessage(actionMessage)
      setMessage("")
    }, 100)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="mb-3 flex flex-wrap gap-2">
        {quickActions.map((action) => (
          <Badge
            key={action.label}
            variant="secondary"
            className="cursor-pointer gap-1 hover:bg-purple-100 hover:text-purple-700 transition-colors border-purple-200"
            onClick={() => handleQuickAction(action.message)}
          >
            <Sparkles className="h-3 w-3 text-purple-600" />
            {action.label}
          </Badge>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-3">
        {renderSpeechInput?.(isLoading)}
        <div className="flex-1 relative">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message..."
            className="min-h-[44px] max-h-[150px] resize-none pr-12 border-purple-200 focus:border-purple-400 focus:ring-purple-400 rounded-xl"
            disabled={isLoading}
          />
        </div>
        <Button
          type="submit"
          size="icon"
          disabled={!message.trim() || isLoading}
          className="h-[44px] w-[44px] rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:shadow-lg transition-all duration-300"
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </motion.div>
  )
}