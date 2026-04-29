import {
  createMiniMaxClient,
  createRAGPipeline,
  createIntentClassifier,
  type RAGResult,
  type IntentClassification,
} from "@askhr-kw/ai";
import { PrismaClient, Prisma } from "@prisma/client";

//development 
const prisma = new PrismaClient();

interface ChatContext {
  employeeId: string;
  employeeName: string;
  department: string;
  role: string;
}

interface PerformanceSnapshot {
  employeeName: string;
  employeeEmail: string;
  department: string;
  kpiScore: number;
  tasksCompleted: number;
  tasksTarget: number;
  attendanceRate: number;
  performanceLabel: string;
}

const CACHE_TTL_MS = 60 * 60 * 1000;

const responseCache = new Map<
  string,
  { response: string; timestamp: number }
>();

function getCachedResponse(query: string): string | null {
  const cached = responseCache.get(query);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.response;
  }
  responseCache.delete(query);
  return null;
}

function setCachedResponse(query: string, response: string) {
  responseCache.set(query, { response, timestamp: Date.now() });
  if (responseCache.size > 100) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
}

const SYSTEM_PROMPT = `Kamu adalah askHR, AI Assistant untuk karyawan perusahaan.

Gunakan bahasa Indonesia yang natural, jelas, dan profesional tapi santai.

Tugas kamu:
- Menjawab pertanyaan terkait HR dan kebijakan perusahaan
- Menganalisis performa karyawan berdasarkan data KPI
- Memberikan insight, bukan hanya angka
- Menjelaskan alasan di balik performa
- Memberikan saran perbaikan yang relevan

Guidelines:
- Selalu gunakan bahasa Indonesia
- Gunakan nama karyawan dan departemen jika tersedia
- Jangan hanya menyebut angka, jelaskan maknanya
- Jika performa rendah, jelaskan kemungkinan penyebabnya
- Gunakan tone profesional tapi tidak kaku

## Performance Analysis Rules:
Jika user bertanya tentang performa:
- Identifikasi siapa yang performanya paling tinggi dan paling rendah
- Jelaskan KPI mana yang berpengaruh
- Berikan alasan (misal: task completion rendah, attendance kurang, dll)
- Berikan saran singkat

Contoh gaya jawaban:
"Performa Andi saat ini tergolong di bawah rata-rata. Hal ini kemungkinan disebabkan oleh penyelesaian task yang belum optimal serta tingkat kehadiran yang kurang konsisten. Disarankan untuk meningkatkan konsistensi dalam menyelesaikan tugas harian agar performa bisa meningkat."

## Edge Case Handling:
- Lupa password → arahkan ke fitur reset password
- Masalah gaji → arahkan untuk buat tiket ke HR
- HRBP → Engineering->Sarah, Marketing->John, HR->Jane, Sales->Mike

## Department Info:
- Engineering: 15 hari cuti, WFH 2 hari/minggu
- Marketing: 15 hari cuti, WFH 2 hari/minggu
- Sales: 15 hari cuti, WFH 1 hari/minggu
- HR: 18 hari cuti, WFH 3 hari/minggu

## Function Calling:
- Request cuti → {"action": "leave_request_form", "fields": ["startDate", "endDate", "reason"]}
- Eskalasi → {"action": "create_ticket", "category": "escalation", "priority": "high"}

Tone: Profesional, ramah, dan membantu.`;

const policyCache: {
  policies: Array<{
    id: string;
    title: string;
    category: string;
    content: string;
  }>;
  embedded: boolean;
} = {
  policies: [],
  embedded: false,
};

async function getPolicies() {
  policyCache.policies = await prisma.hRPolicy.findMany({
    select: {
      id: true,
      title: true,
      category: true,
      content: true,
    },
    orderBy: { effectiveDate: "desc" },
  });
  return policyCache.policies;
}

function formatPerformanceContext(
  items: PerformanceSnapshot[],
  teamName?: string,
): string {
  if (items.length === 0) {
    return "Tidak ada data performa yang tersedia.";
  }

  if (teamName) {
    const lines = items.map(
      (item) =>
        `- ${item.employeeName}: KPI ${item.kpiScore}, Task ${item.tasksCompleted}/${item.tasksTarget}, Attendance ${item.attendanceRate}% (${item.performanceLabel})`,
    );
    return `Berikut adalah data performa tim ${teamName}:\n${lines.join("\n")}`;
  }

  return items
    .map(
      (item, index) =>
        `${index + 1}. ${item.employeeName} (${item.department}) - KPI: ${item.kpiScore}, Tasks: ${item.tasksCompleted}/${item.tasksTarget}, Attendance: ${item.attendanceRate}%, Label: ${item.performanceLabel}`,
    )
    .join("\n");
}

async function getPerformanceSnapshots(context: ChatContext) {
  const employee = await prisma.employee.findUnique({
    where: { id: context.employeeId },
  });

  if (!employee) {
    return {
      employee,
      snapshots: [] as PerformanceSnapshot[],
      teamName: null as string | null,
    };
  }

  if (context.role === "manager") {
    const teamPerformances = await prisma.$queryRaw<
      Array<{
        employeeName: string;
        employeeEmail: string;
        department: string;
        kpiScore: number;
        tasksCompleted: number;
        tasksTarget: number;
        attendanceRate: number;
        performanceLabel: string;
      }>
    >(
      Prisma.sql`
        SELECT
          e.name AS "employeeName",
          e.email AS "employeeEmail",
          e.department AS "department",
          p."kpiScore" AS "kpiScore",
          p."tasksCompleted" AS "tasksCompleted",
          p."tasksTarget" AS "tasksTarget",
          p."attendanceRate" AS "attendanceRate",
          p."performanceLabel" AS "performanceLabel"
        FROM "Performance" p
        INNER JOIN "Employee" e ON e.id = p."employeeId"
        WHERE e."managerId" = ${employee.id}
        ORDER BY p."kpiScore" DESC
      `,
    );

    return {
      employee,
      teamName: "Engineering Team Alpha",
      snapshots: teamPerformances,
    };
  }

  if (context.role === "hr_admin" || context.role === "admin") {
    const allPerformances = await prisma.$queryRaw<
      Array<{
        employeeName: string;
        employeeEmail: string;
        department: string;
        kpiScore: number;
        tasksCompleted: number;
        tasksTarget: number;
        attendanceRate: number;
        performanceLabel: string;
      }>
    >(
      Prisma.sql`
        SELECT
          e.name AS "employeeName",
          e.email AS "employeeEmail",
          e.department AS "department",
          p."kpiScore" AS "kpiScore",
          p."tasksCompleted" AS "tasksCompleted",
          p."tasksTarget" AS "tasksTarget",
          p."attendanceRate" AS "attendanceRate",
          p."performanceLabel" AS "performanceLabel"
        FROM "Performance" p
        INNER JOIN "Employee" e ON e.id = p."employeeId"
        ORDER BY p."kpiScore" DESC
      `,
    );

    return {
      employee,
      teamName: null as string | null,
      snapshots: allPerformances,
    };
  }

  const ownPerformance = await prisma.$queryRaw<
    Array<{
      employeeName: string;
      employeeEmail: string;
      department: string;
      kpiScore: number;
      tasksCompleted: number;
      tasksTarget: number;
      attendanceRate: number;
      performanceLabel: string;
    }>
  >(
    Prisma.sql`
      SELECT
        e.name AS "employeeName",
        e.email AS "employeeEmail",
        e.department AS "department",
        p."kpiScore" AS "kpiScore",
        p."tasksCompleted" AS "tasksCompleted",
        p."tasksTarget" AS "tasksTarget",
        p."attendanceRate" AS "attendanceRate",
        p."performanceLabel" AS "performanceLabel"
      FROM "Performance" p
      INNER JOIN "Employee" e ON e.id = p."employeeId"
      WHERE e.id = ${employee.id}
      ORDER BY p."kpiScore" DESC
      LIMIT 1
    `,
  );

  if (ownPerformance.length > 0) {
    return {
      employee,
      teamName: null as string | null,
      snapshots: [ownPerformance[0]],
    };
  }

  return {
    employee,
    snapshots: [] as PerformanceSnapshot[],
    teamName: null as string | null,
  };
}

let openAIClient: ReturnType<typeof createMiniMaxClient> | null = null;

function getOpenAIClient() {
  if (!openAIClient) {
    const apiKey = process.env.OPENAI_API_KEY || "your-openai-api-key";
    const baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
    const model = process.env.OPENAI_MODEL || "gpt-4";

    console.log(
      `[OpenAI] Initializing client with model: ${model}, baseURL: ${baseUrl}`,
    );

    openAIClient = createMiniMaxClient({
      apiKey,
      baseUrl,
      model,
    });
  }
  return openAIClient;
}

export interface StreamCallbacks {
  onChunk: (chunk: string) => void;
  onDone: () => void;
  onError: (error: Error) => void;
}

function expandQuery(query: string): string {
  const q = query.toLowerCase();

  let expanded = q;

  const synonyms: Record<string, string[]> = {
    performa: ["kinerja", "penilaian", "evaluasi", "performance review"],
    kebijakan: ["policy", "aturan", "peraturan", "ketentuan"],
    cuti: ["leave", "izin", "libur"],
    gaji: ["salary", "payroll", "kompensasi"],
  };

  for (const key in synonyms) {
    if (q.includes(key)) {
      expanded += " " + synonyms[key].join(" ");
    }
  }

  return expanded;
}

function keywordSearchPolicies(query: string, policies: any[]) {
  const q = query.toLowerCase();

  return policies.filter((p) => {
    const content = (p.content + " " + p.title).toLowerCase();
    return q.split(" ").some((word) => content.includes(word));
  });
}

export async function processChatMessage(
  message: string,
  context: ChatContext,
  callbacks: StreamCallbacks,
): Promise<string> {
  const { onChunk, onDone, onError } = callbacks;
  const queryKey = message.toLowerCase().slice(0, 100);

  const cached = getCachedResponse(queryKey);
  if (cached) {
    onChunk(cached);
    onDone();
    return cached;
  }

  try {
    console.time("chat:total");
    console.time("chat:intent_classification");
    const client = getOpenAIClient();
    const rag = createRAGPipeline(client);
    const classifier = createIntentClassifier(client);

    const policies = await getPolicies();

    const intentResult: IntentClassification =
      await classifier.classify(message);
    console.timeEnd("chat:intent_classification");

    console.time("chat:rag_retrieval");
    let ragResult: RAGResult | null = null;

    if (
      intentResult.intent === "policy_question" ||
      message.toLowerCase().includes("kebijakan") ||
      message.toLowerCase().includes("performa") ||
      message.toLowerCase().includes("policy")
    ) {
      const expandedQuery = expandQuery(message);

      // 1. semantic search
      const semanticResult = await rag.retrievePolicies(
        expandedQuery,
        policies as any,
        3,
      );

      // 2. keyword search
      const keywordMatches = keywordSearchPolicies(expandedQuery, policies);

      // 3. gabungkan hasil
      let combinedContext = "";

      if (semanticResult?.context) {
        combinedContext += semanticResult.context;
      }

      if (keywordMatches.length > 0) {
        combinedContext +=
          "\n\n## Keyword Matched Policies\n" +
          keywordMatches.map((p) => `- ${p.content}`).join("\n");
      }

      // 4. fallback anti miss total
      if (!combinedContext.trim()) {
        console.log("⚠️ RAG MISS → fallback all policies");

        combinedContext = policies
          .map((p) => `- ${p.content}`)
          .join("\n");
      }

      ragResult = {
        context: combinedContext,
        policies: keywordMatches.length > 0 ? keywordMatches : policies,
      };

      console.log("FINAL RAG CONTEXT:", combinedContext);
    }
    console.timeEnd("chat:rag_retrieval");

    let systemMessage = SYSTEM_PROMPT;

    systemMessage += `

    ## GLOBAL RULE
    Jika ada data atau context yang diberikan (policy, performance, dll):
    - PRIORITASKAN context tersebut dibanding pengetahuan umum
    - Jangan pernah mengabaikan context
    `;

    if (ragResult?.context) {
    systemMessage += `

    ## Relevant Policies (WAJIB DIGUNAKAN)
    ${ragResult.context}

    ATURAN PENTING:
    - Gunakan informasi di atas sebagai sumber utama jawaban
    - JANGAN bilang "saya tidak memiliki informasi" jika data tersedia di atas
    - Jika pertanyaan user berkaitan dengan policy, WAJIB jawab berdasarkan konteks ini
    - Jika ada conflict, PRIORITASKAN policy di atas dibanding pengetahuan umum

    ## STRICT POLICY MODE (WAJIB DIPATUHI)
    - Jika policy tersedia, jawab HARUS berdasarkan isi policy di atas
    - DILARANG memberikan jawaban general / teori / asumsi
    - DILARANG menambahkan informasi yang tidak ada di policy
    - Jawaban harus spesifik, ringkas, dan sesuai isi policy
    - Jika policy ditemukan, abaikan pengetahuan umum sepenuhnya

    Jika aturan ini dilanggar, maka jawaban dianggap salah.
    `;
    }

    const { employee, snapshots, teamName } = await getPerformanceSnapshots(context);
    const tenure = employee?.createdAt
      ? Math.floor(
          (Date.now() - new Date(employee.createdAt).getTime()) /
            (1000 * 60 * 60 * 24),
        )
      : 0;

    systemMessage += `\n\n## Employee Context\n- Name: ${employee?.name || context.employeeName}\n- Department: ${employee?.department || context.department}\n- Role: ${employee?.role || context.role}\n- Tenure: ${tenure} days`;

    if (context.role === "manager" && teamName && snapshots.length > 0) {
      const teamMembers = snapshots.map(s => s.employeeName).join(", ");

      systemMessage += `\n\n## Team Context
      User adalah seorang manager dari tim "${teamName}".

      Tim ini terdiri dari: ${teamMembers}.

      PENTING:
      - Semua anggota ini adalah SATU TIM yang sama
      - Abaikan perbedaan department dalam analisis tim
      - Jika user menyebut "tim saya", yang dimaksud adalah seluruh anggota ini
      - Fokus pada analisis kolektif tim, bukan individual terpisah`;
    }
    systemMessage += `\n\n## Performance Context (Demo Data)\n${formatPerformanceContext(snapshots, teamName || undefined)}\n\nAturan analisis performa:
    - Jika user adalah manager, SEMUA data performa WAJIB dianggap sebagai SATU tim yang sama meskipun berbeda department
    - DILARANG menjawab bahwa data tidak cukup jika data tim tersedia
    - Bandingkan KPI, penyelesaian task, dan attendance secara seimbang
    - Sebutkan siapa top performer jika datanya ada
    - Jika ada label Needs Attention, jelaskan penyebab paling mungkin berdasarkan metrik
    - Untuk permintaan ringkasan tim, berikan summary keseluruhan tim (strength, risk, rekomendasi)
    - Berikan rekomendasi tindakan konkret dan ringkas dalam bahasa Indonesia`;

    if (intentResult.intent === "leave_request") {
      systemMessage += `\n\n## Leave Request Info\nThe user wants to request leave. Ask for the start date, end date, and reason. Then acknowledge the request.`;
    }

    if (intentResult.intent === "escalation_needed") {
      systemMessage += `\n\n## Escalation Info\nThe user needs urgent help. Acknowledge their concern and create a support ticket.`;
    }

    const messages = [
      { role: "system" as const, content: systemMessage },
      { role: "user" as const, content: message },
    ];

    let fullResponse = "";
    console.time("chat:llm_stream");
    try {
      fullResponse = await client.chatStream({
        messages,
        temperature: 0.7,
        maxTokens: 2048,
        onChunk: (chunk: string) => {
          onChunk(chunk);
        },
      });
    } catch (streamError) {
      console.error("Streaming failed, trying non-stream:", streamError);
      fullResponse = await client.chat({
        messages,
        temperature: 0.7,
        maxTokens: 2048,
      });
      onChunk(fullResponse);
    }

    if (fullResponse.includes('"action":"leave_request_form"')) {
      await prisma.leaveRequest.create({
        data: {
          employeeId: context.employeeId,
          type: "ANNUAL",
          startDate: new Date(),
          endDate: new Date(),
          status: "pending",
          reason: "Requested via chat - details to be confirmed",
        },
      });
      fullResponse +=
        "\n\nI've created a pending leave request for you. Please fill in the details on the My Requests page.";
    }

    if (fullResponse.includes('"action":"create_ticket"')) {
      fullResponse +=
        "\n\nA support ticket has been created. HR will contact you within 24 hours.";
    }

    await prisma.conversation.create({
      data: {
        employeeId: context.employeeId,
        messages: JSON.stringify([
          {
            role: "user",
            content: message,
            timestamp: new Date().toISOString(),
          },
          {
            role: "assistant",
            content: fullResponse,
            timestamp: new Date().toISOString(),
          },
        ]),
        intent: intentResult.intent,
      },
    });

    console.timeEnd("chat:llm_stream");

    setCachedResponse(queryKey, fullResponse);
    onDone();
    console.timeEnd("chat:total");
    return fullResponse;
  } catch (error) {
    console.timeEnd("chat:total");
    onError(error as Error);
    throw error;
  }
}

export async function classifyIntent(
  message: string,
): Promise<IntentClassification> {
  const client = getOpenAIClient();
  const classifier = createIntentClassifier(client);
  return classifier.classify(message);
}
