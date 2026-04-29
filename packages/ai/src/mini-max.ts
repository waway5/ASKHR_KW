import OpenAI from "openai"

export interface MiniMaxConfig {
  apiKey: string
  baseUrl?: string
  model?: string
}

export interface StreamingResponse {
  text: string
  done: boolean
}

export class MiniMaxClient {
  private client: OpenAI
  private model: string

  constructor(config: MiniMaxConfig) {
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseUrl || "https://api.openai.com/v1",
    })
    this.model = config.model || "gpt-4"
  }

  async chat(options: {
    messages: OpenAI.Chat.ChatCompletionMessageParam[]
    temperature?: number
    maxTokens?: number
  }): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: options.messages,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 4096,
    })

    return response.choices[0]?.message?.content || ""
  }

  async chatStream(options: {
    messages: OpenAI.Chat.ChatCompletionMessageParam[]
    temperature?: number
    maxTokens?: number
    onChunk?: (chunk: string) => void
  }): Promise<string> {
    const stream = await this.client.chat.completions.create({
      model: this.model,
      messages: options.messages,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 4096,
      stream: true,
    })

    let fullText = ""

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || ""
      if (content) {
        fullText += content
        options.onChunk?.(content)
      }
    }

    return fullText
  }

  async embeddings(text: string | string[]): Promise<number[]> {
    const texts = Array.isArray(text) ? text : [text]

    const response = await this.client.embeddings.create({
      model: "text-embedding-3-small",
      input: texts,
    })

    return response.data[0].embedding
  }

  async json<T>(options: {
    messages: OpenAI.Chat.ChatCompletionMessageParam[]
    schema: object
  }): Promise<T> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        ...options.messages,
        {
          role: "system" as const,
          content: "You must respond with valid JSON only. No additional text.",
        },
      ],
      response_format: { type: "json_object" },
    })

    const content = response.choices[0]?.message?.content || "{}"
    return JSON.parse(content) as T
  }
}

export function createMiniMaxClient(config: MiniMaxConfig): MiniMaxClient {
  return new MiniMaxClient(config)
}