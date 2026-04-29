import { ChatConversation, SendMessageRequest, SendMessageResponse } from "@/types/chat"

export async function getConversations(): Promise<ChatConversation[]> {
  const res = await fetch("/api/chat/conversations", {
    cache: "no-store",
  })
  if (!res.ok) throw new Error("Failed to fetch conversations")
  return res.json()
}

export async function getConversation(
  id: string
): Promise<ChatConversation | null> {
  const res = await fetch(`/api/chat/conversations/${id}`, {
    cache: "no-store",
  })
  if (!res.ok) return null
  return res.json()
}

export async function sendMessage(
  data: SendMessageRequest
): Promise<SendMessageResponse> {
  const res = await fetch("/api/chat/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error("Failed to send message")
  return res.json()
}