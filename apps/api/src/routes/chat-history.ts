import { Router } from "express"
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()
export const chatHistoryRouter = Router()

chatHistoryRouter.get("/", async (req, res) => {
  try {
    const { employeeId, q } = req.query

    const where: any = {}
    if (employeeId) where.employeeId = employeeId as string

    const conversations = await prisma.conversation.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 50,
    })

    if (q) {
      const query = (q as string).toLowerCase()
      const filtered = conversations.filter((conv) => {
        const messages = JSON.parse(conv.messages || "[]")
        return messages.some(
          (m: any) => m.content?.toLowerCase().includes(query)
        )
      })

      const results = filtered.map((conv) => {
        const messages = JSON.parse(conv.messages || "[]")
        const firstUserMessage = messages.find((m: any) => m.role === "user")
        return {
          id: conv.id,
          preview: firstUserMessage?.content?.slice(0, 50) || "Conversation",
          createdAt: conv.createdAt,
        }
      })

      return res.json(results)
    }

    const results = conversations.map((conv) => {
      const messages = JSON.parse(conv.messages || "[]")
      const firstUserMessage = messages.find((m: any) => m.role === "user")
      return {
        id: conv.id,
        preview: firstUserMessage?.content?.slice(0, 50) || "Conversation",
        createdAt: conv.createdAt,
      }
    })

    res.json(results)
  } catch (error) {
    console.error("Chat history error:", error)
    res.status(500).json({ error: "Failed to fetch chat history" })
  }
})