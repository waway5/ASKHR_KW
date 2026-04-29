"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { getConversations, getConversation, sendMessage } from "@/lib/api"
import { ChatMessage } from "@/types/chat"

export function useConversations() {
  return useQuery({
    queryKey: ["conversations"],
    queryFn: getConversations,
  })
}

export function useConversation(id: string) {
  return useQuery({
    queryKey: ["conversation", id],
    queryFn: () => getConversation(id),
    enabled: !!id,
  })
}

export function useSendMessage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: sendMessage,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["conversation", data.conversationId] })
      queryClient.invalidateQueries({ queryKey: ["conversations"] })
    },
  })
}

export function useAddMessage(
  messages: ChatMessage[],
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>
) {
  const sendMessageMutation = useSendMessage()

  const addMessage = async (content: string, conversationId?: string) => {
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      timestamp: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, userMessage])

    try {
      const result = await sendMessageMutation.mutateAsync({
        message: content,
        conversationId,
      })

      setMessages((prev) => [...prev, result.message])
      return result.conversationId
    } catch (error) {
      setMessages((prev) => prev.filter((m) => m.id !== userMessage.id))
      throw error
    }
  }

  return { addMessage, isLoading: sendMessageMutation.isPending }
}