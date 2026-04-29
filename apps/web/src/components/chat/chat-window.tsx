"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ChatBubble } from "./chat-bubble"
import { TypingIndicator } from "./typing-indicator"
import { ChatInput } from "./chat-input"
import { SpeechInput } from "./speech-input"
import { SuggestedFollowups } from "./suggested-followups"
import { ChatMessage } from "@/types/chat"
import { useStreamController } from "@/hooks/use-stream"
import { MessageSquare } from "lucide-react"

const defaultMessages: ChatMessage[] = [
  {
    id: "welcome",
    role: "assistant",
    content: "Halo! 👋 Saya askHR. Saya bisa bantu kamu cek kebijakan HR, ajukan cuti, atau bahkan menganalisis performa tim. Mau mulai dari mana?",
    timestamp: new Date().toISOString(),
  },
]

export function ChatWindow() {
  const [messages, setMessages] = useState<ChatMessage[]>(defaultMessages)
  const [conversationId, setConversationId] = useState<string | undefined>()
  const scrollRef = useRef<HTMLDivElement>(null)
  const { streamMessage, cancelStream, isLoading } = useStreamController()

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" })
    }
  }, [messages])

  const handleSendMessage = useCallback(async (content: string) => {
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      timestamp: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, userMessage])

    const assistantMessageId = crypto.randomUUID()
    setMessages((prev) => [
      ...prev,
      {
        id: assistantMessageId,
        role: "assistant",
        content: "",
        timestamp: new Date().toISOString(),
      },
    ])

    try {
      await streamMessage(
        content,
        (chunk) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessageId
                ? { ...m, content: m.content + chunk }
                : m
            )
          )
        },
        () => {}
      )
    } catch (error) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMessageId
            ? { ...m, content: "I encountered an error. Please try again." }
            : m
        )
      )
    }
  }, [streamMessage])

  const handleVoiceTranscript = useCallback((transcript: string) => {
    if (transcript.trim()) {
      handleSendMessage(transcript)
    }
  }, [handleSendMessage])

  const lastAssistantMessage = messages
    .slice()
    .reverse()
    .find((m) => m.role === "assistant" && m.content)

  return (
    <div className="flex h-full flex-col bg-gradient-to-br from-violet-50/50 via-purple-50/50 to-fuchsia-50/50">
      <div className="bg-white/70 backdrop-blur-lg border-b border-purple-100 px-6 py-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 flex items-center justify-center shadow-lg">
              <MessageSquare className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold gradient-text">Chat with HR Assistant</h1>
              <p className="text-sm text-purple-600/70">
                Ask me anything about HR policies and benefits
              </p>
            </div>
          </div>
          {isLoading && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={cancelStream}
              className="px-4 py-2 text-sm bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-full hover:shadow-lg transition-all duration-300 font-medium"
            >
              Stop generating
            </motion.button>
          )}
        </div>
      </div>

      <ScrollArea className="flex-1 px-6 py-4">
        <div className="flex flex-col gap-4 pb-4 max-w-4xl mx-auto">
          <AnimatePresence>
            {messages.map((message) => (
              <ChatBubble
                key={message.id}
                message={message}
                showFeedback={message.role === "assistant" && message.content.length > 50}
              />
            ))}
          </AnimatePresence>

          <AnimatePresence>
            {isLoading && <TypingIndicator />}
          </AnimatePresence>

          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      <div className="bg-white/70 backdrop-blur-lg border-t border-purple-100 px-6 py-4">
        <div className="max-w-4xl mx-auto">
          {lastAssistantMessage && !isLoading && (
            <div className="mb-4">
              <SuggestedFollowups
                onSelect={handleSendMessage}
                conversationContext={lastAssistantMessage.content}
              />
            </div>
          )}

          <ChatInput
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            renderSpeechInput={(isDisabled) => (
              <SpeechInput onTranscript={handleVoiceTranscript} isDisabled={isDisabled} />
            )}
          />
        </div>
      </div>
    </div>
  )
}