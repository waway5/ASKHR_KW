import { MiniMaxClient } from "./mini-max"

export type Intent =
  | "leave_request"
  | "policy_question"
  | "payroll_inquiry"
  | "general_chat"
  | "escalation_needed"

export interface IntentClassification {
  intent: Intent
  confidence: number
  extractEntities?: Record<string, string>
}

export interface Policy {
  id: string
  title: string
  category: string
  content: string
  embedding?: number[]
}

export interface RAGResult {
  policies: Policy[]
  context: string
}

export class RAGPipeline {
  private miniMax: MiniMaxClient

  constructor(miniMax: MiniMaxClient) {
    this.miniMax = miniMax
  }

  async embedPolicies(policies: Policy[]): Promise<void> {
    for (const policy of policies) {
      const text = `${policy.title}: ${policy.content}`
      const embedding = await this.miniMax.embeddings(text)
      policy.embedding = embedding
    }
  }

  async retrievePolicies(
    query: string,
    policies: Policy[],
    topK: number = 3
  ): Promise<RAGResult> {
    const queryEmbedding = await this.miniMax.embeddings(query)

    const similarities = policies
      .map((policy) => {
        if (!policy.embedding) return { policy, similarity: 0 }
        const similarity = this.cosineSimilarity(queryEmbedding, policy.embedding)
        return { policy, similarity }
      })
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK)

    const relevantPolicies = similarities.map((s) => s.policy)
    const context = relevantPolicies
      .map((p) => `## ${p.title} (${p.category})\n${p.content}`)
      .join("\n\n")

    return { policies: relevantPolicies, context }
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0)
    const magA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0))
    const magB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0))
    return dotProduct / (magA * magB)
  }
}

export class IntentClassifier {
  private miniMax: MiniMaxClient

  constructor(miniMax: MiniMaxClient) {
    this.miniMax = miniMax
  }

  async classify(message: string): Promise<IntentClassification> {
    const prompt = `
Classify the following HR assistant message into exactly one category.
Categories:
- leave_request: User wants to request time off, sick leave, vacation, or other leave
- policy_question: User asks about company policies, benefits, procedures
- payroll_inquiry: User asks about salary, paystub, compensation, taxes
- general_chat: General conversation, greetings, small talk
- escalation_needed: User is upset, wants to talk to manager, reports problem, needs urgent help

Message: "${message}"

Respond with JSON only in this exact format:
{"intent": "category_name", "confidence": 0.95, "extractEntities": {"entity": "value"}}
`

    try {
      const response = await this.miniMax.chat({
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        maxTokens: 500,
      })

      const parsed = JSON.parse(response) as IntentClassification
      return parsed
    } catch {
      return {
        intent: "general_chat",
        confidence: 0.5,
      }
    }
  }
}

export function createRAGPipeline(miniMax: MiniMaxClient): RAGPipeline {
  return new RAGPipeline(miniMax)
}

export function createIntentClassifier(
  miniMax: MiniMaxClient
): IntentClassifier {
  return new IntentClassifier(miniMax)
}