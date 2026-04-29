"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ChatMessage } from "@/types/chat";
import { Copy, ThumbsUp, ThumbsDown } from "lucide-react";

interface ChatBubbleProps {
  message: ChatMessage;
  showFeedback?: boolean;
}

export function ChatBubble({ message, showFeedback = false }: ChatBubbleProps) {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);

  const isUser = message.role === "user";

  const formatStableTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const hh = String(date.getUTCHours()).padStart(2, "0");
    const mm = String(date.getUTCMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFeedback = async (type: "up" | "down") => {
    setFeedback(type);
    try {
      await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messageId: message.id,
          type,
          content: message.content,
        }),
      });
    } catch (error) {
      console.error("Failed to submit feedback:", error);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={cn("flex gap-3", isUser ? "flex-row-reverse" : "flex-row")}
    >
      <Avatar className="h-10 w-10 mt-1 shadow-md">
        <AvatarImage src={isUser ? undefined : "/assistant.png"} />
        <AvatarFallback
          className={
            isUser
              ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-bold"
              : "bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold"
          }
        >
          {isUser ? "U" : "HR"}
        </AvatarFallback>
      </Avatar>

      <div
        className={cn(
          "max-w-[75%] rounded-2xl px-4 py-3 shadow-md",
          isUser
            ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white rounded-br-md"
            : "bg-white/80 backdrop-blur-sm border border-purple-100 rounded-bl-md",
        )}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap text-sm leading-relaxed">
            {message.content}
          </p>
        ) : (
          <div className="prose prose-sm max-w-none prose-p:leading-relaxed prose-headings:text-purple-900">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {message.content}
            </ReactMarkdown>
          </div>
        )}

        <div className="mt-2 flex items-center justify-between gap-2">
          <p
            className={cn(
              "text-xs",
              isUser ? "text-white/70" : "text-purple-400",
            )}
          >
            {formatStableTime(message.timestamp)} UTC
          </p>

          {!isUser && (
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 hover:bg-purple-100"
                onClick={handleCopy}
                title={copied ? "Copied!" : "Copy"}
              >
                <Copy className="h-3 w-3 text-purple-600" />
              </Button>

              {showFeedback && !feedback && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 hover:bg-green-100"
                    onClick={() => handleFeedback("up")}
                    title="Helpful"
                  >
                    <ThumbsUp className="h-3 w-3 text-green-600" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 hover:bg-red-100"
                    onClick={() => handleFeedback("down")}
                    title="Not helpful"
                  >
                    <ThumbsDown className="h-3 w-3 text-red-600" />
                  </Button>
                </>
              )}

              {feedback && (
                <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                  {feedback === "up" ? "Thanks!" : "Feedback logged"}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
