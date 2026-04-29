import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"

const mockResponses: Record<string, string> = {
  default:
    "I'd be happy to help you with that! Could you please provide more details about your specific question? I'm here to assist with PTO requests, company policies, payroll information, and more.",
  pto: "To request Paid Time Off (PTO), you can submit your request through the HR portal. Here are the key points:\n\n• You get 15 days of PTO per year\n• Requests must be submitted at least 2 weeks in advance\n• Up to 5 days can carry over to the next year\n\nWould you like me to help you submit a PTO request?",
  paystub: "You can view your paystub through the employee self-service portal. Here's how:\n\n1. Log in to the HR system\n2. Navigate to 'Payroll' > 'Pay History'\n3. Select the pay period you want to view\n\nIf you need access to the portal, please contact your HR administrator.",
  sick: "Our sick leave policy provides:\n\n• 10 days of sick leave per year\n• A doctor's note is required for absences longer than 3 consecutive days\n• Sick leave does not carry over and is not paid out upon separation\n\nIf you're feeling unwell, please prioritize your health and notify your manager.",
  policy:
    "Here are our key HR policies:\n\n1. **Paid Time Off (PTO)**: 15 days/year, request 2 weeks in advance\n2. **Remote Work**: Up to 2 days/week with manager approval\n3. **Sick Leave**: 10 days/year, doctor's note for 3+ days\n4. **Performance Reviews**: Bi-annual reviews in June and December\n\nWhich policy would you like more details on?",
}

function extractIntent(message: string): string | null {
  const lower = message.toLowerCase()
  if (lower.includes("pto") || lower.includes("time off") || lower.includes("vacation")) {
    return "pto"
  }
  if (lower.includes("paystub") || lower.includes("payroll") || lower.includes("salary")) {
    return "paystub"
  }
  if (lower.includes("sick") || lower.includes("illness") || lower.includes("doctor")) {
    return "sick"
  }
  if (lower.includes("policy") || lower.includes("policies")) {
    return "policy"
  }
  return null
}

export async function POST(req: NextRequest) {
  const session = await auth()

  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { message, conversationId } = body

    await new Promise((resolve) => setTimeout(resolve, 1000))

    const intent = extractIntent(message)
    const responseText = intent
      ? mockResponses[intent] || mockResponses.default
      : mockResponses.default

    const assistantMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: responseText,
      timestamp: new Date().toISOString(),
    }

    return NextResponse.json({
      message: assistantMessage,
      conversationId: conversationId || crypto.randomUUID(),
    })
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    )
  }
}