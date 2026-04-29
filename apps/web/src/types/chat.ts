export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: string
}

export interface ChatConversation {
  id: string
  employeeId: string
  messages: ChatMessage[]
  intent?: string
  createdAt: string
}

export interface SendMessageRequest {
  message: string
  conversationId?: string
}

export interface SendMessageResponse {
  message: ChatMessage
  conversationId: string
}