import { Router } from "express"
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()
export const feedbackRouter = Router()

feedbackRouter.post("/", async (req, res) => {
  try {
    const { employeeId, messageId, type, content } = req.body

    console.log(`[FEEDBACK] Message feedback: ${type} for message ${messageId}`)
    console.log(`  Employee: ${employeeId}`)
    console.log(`  Content preview: ${content?.slice(0, 100)}...`)

    res.json({ success: true })
  } catch (error) {
    console.error("Feedback error:", error)
    res.status(500).json({ error: "Failed to save feedback" })
  }
})