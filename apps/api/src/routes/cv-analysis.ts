import { Router } from "express";
import multer from "multer";
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";
import OpenAI from "openai";

const router = Router();
const prisma = new PrismaClient();
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
});

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = "uploads/cv";
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOC, and DOCX files are allowed"));
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Get all CV analyses
router.get("/", async (req, res) => {
  try {
    const analyses = await prisma.cVAnalysis.findMany({
      include: { jobPosition: true },
      orderBy: { createdAt: "desc" },
    });
    res.json(analyses);
  } catch (error) {
    console.error("Error fetching CV analyses:", error);
    res.status(500).json({ error: "Failed to fetch CV analyses" });
  }
});

// Upload and analyze CV
router.post("/upload", upload.single("cv"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No CV file uploaded" });
    }

    const { jobPositionId, candidateName } = req.body;
    const fileName = req.file.originalname;
    const mimeType = req.file.mimetype;
    const effectiveJobPositionId = jobPositionId || null;

    if (!openai.apiKey) {
      return res
        .status(500)
        .json({ error: "OpenAI API key is not configured" });
    }

    if (!effectiveJobPositionId) {
      return res.status(400).json({ error: "Target job position is required" });
    }

    const jobIds = String(effectiveJobPositionId)
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);

    const jobPositions = await prisma.jobPosition.findMany({
      where: { id: { in: jobIds } },
    });

    if (jobPositions.length === 0) {
      return res.status(404).json({ error: "Job position not found" });
    }

    console.log(
      `[CV ANALYSIS] Starting analysis for ${fileName} -> ${jobPositions.map((job) => job.title).join(", ")}`,
    );

    const cvText = await extractText(req.file.path, mimeType);
    const analysisPrompt = `
You are an expert HR analyst. Analyze the candidate CV against the job description below.

Job Positions:
${jobPositions.map((job) => `- ${job.title} (${job.code}): ${job.description}`).join("\n")}

CV Text:
${cvText}

Return JSON only in this format:
{
  "candidateName": "string",
  "skills": ["skill1", "skill2"],
  "experience": "short summary",
  "matchPercentage": 0,
  "reasoning": "brief explanation"
}
`;

    let parsed: any = {
      candidateName: candidateName || null,
      skills: [],
      experience: "",
      matchPercentage: 0,
      reasoning: "",
      jobMatches: [],
    };

    try {
      const result = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a precise HR CV screening assistant.",
          },
          { role: "user", content: analysisPrompt },
        ],
        temperature: 0.2,
        response_format: { type: "json_object" },
      });

      const content = result.choices[0]?.message?.content || "{}";
      parsed = JSON.parse(content);
    } catch (aiError) {
      console.error("OpenAI analysis failed, falling back:", aiError);

      const keywordScores = jobPositions.map((job) => {
        const fallbackText =
          `${job.title} ${job.description} ${cvText}`.toLowerCase();
        return {
          jobPositionId: job.id,
          title: job.title,
          matchPercentage: getKeywordScore(
            fallbackText,
            job.description.toLowerCase(),
          ),
        };
      });

      const bestJob = keywordScores.sort(
        (a, b) => b.matchPercentage - a.matchPercentage,
      )[0];
      parsed = {
        candidateName: candidateName || null,
        skills: extractFallbackSkills(cvText),
        experience: summarizeExperience(cvText),
        matchPercentage: bestJob?.matchPercentage || 0,
        jobMatches: keywordScores,
        reasoning:
          "Fallback keyword match because AI analysis was unavailable.",
      };
    }

    const jobMatches = jobPositions
      .map((job) => {
        const jobScore = calculateJobScore(
          cvText,
          job.title,
          job.description,
          parsed.skills || [],
          parsed.experience || "",
        );
        const jobReason = generateJobReason(
          job.title,
          job.description,
          parsed.experience || "",
          parsed.skills || [],
          cvText,
          jobScore,
        );

        return {
          jobPositionId: job.id,
          title: job.title,
          code: job.code,
          matchPercentage: jobScore,
          reasoning: jobReason,
        };
      })
      .sort((a, b) => b.matchPercentage - a.matchPercentage);

    parsed.jobMatches = jobMatches;
    parsed.matchPercentage =
      jobMatches[0]?.matchPercentage || parsed.matchPercentage || 0;
    parsed.reasoning = jobMatches[0]?.reasoning || parsed.reasoning || "";

    const analysis = await prisma.cVAnalysis.create({
      data: {
        candidateName: parsed.candidateName || candidateName || null,
        fileName,
        fileUrl: req.file.path,
        jobPositionId: jobPositions[0].id,
        status: "completed",
        matchPercentage:
          typeof parsed.matchPercentage === "number"
            ? parsed.matchPercentage
            : null,
        skills: JSON.stringify(parsed.skills || []),
        experience: parsed.experience || null,
        analysisResult: JSON.stringify({ ...parsed, jobMatches }),
      },
      include: { jobPosition: true },
    });

    console.log(
      `[CV ANALYSIS] Completed analysis for ${analysis.candidateName || fileName} -> ${jobPositions.map((job) => job.title).join(", ")} (${analysis.matchPercentage ?? 0}%)`,
    );
    return res.status(201).json(analysis);
  } catch (error) {
    console.error("Error uploading CV:", error);
    res.status(500).json({ error: "Failed to upload CV" });
  }
});

export { router as cvAnalysisRouter };

async function extractText(filePath: string, mimeType: string) {
  if (mimeType === "application/pdf") {
    const buffer = fs.readFileSync(filePath);
    const result = await (pdfParse as any)(buffer);
    return result.text;
  }

  if (
    mimeType === "application/msword" ||
    mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }

  throw new Error("Unsupported file type");
}

function getKeywordScore(text: string, jobDescription: string) {
  const keywords = Array.from(
    new Set(
      jobDescription.split(/[^a-z0-9]+/i).filter((word) => word.length > 4),
    ),
  );
  if (keywords.length === 0) return 0;

  const matches = keywords.filter((keyword) => text.includes(keyword)).length;
  return Math.min(100, Math.round((matches / keywords.length) * 100));
}

function extractFallbackSkills(cvText: string) {
  const commonSkills = [
    "communication",
    "leadership",
    "analysis",
    "excel",
    "finance",
    "risk",
    "customer service",
    "sales",
    "banking",
    "compliance",
    "project management",
    "problem solving",
    "teamwork",
  ];

  const lower = cvText.toLowerCase();
  return commonSkills.filter((skill) => lower.includes(skill));
}

function summarizeExperience(cvText: string) {
  const lines = cvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.slice(0, 3).join(" ").slice(0, 280);
}

function calculateJobScore(
  cvText: string,
  jobTitle: string,
  jobDescription: string,
  skills: string[],
  experience: string,
) {
  const cvLower = cvText.toLowerCase();
  const jobLower = jobDescription.toLowerCase();
  const titleLower = jobTitle.toLowerCase();

  // 1. Cocokkan kata kunci di job description
  const jobWords = Array.from(new Set(jobLower.split(/[^a-z0-9]+/i))).filter(
    (w) => w.length > 4,
  );
  const matchedJobWords = jobWords.filter((word) =>
    cvLower.includes(word),
  ).length;
  const requiredScore = (matchedJobWords / Math.max(jobWords.length, 1)) * 50;

  // 2. Cocokkan skill
  const matchedSkills = skills.filter((s) =>
    cvLower.includes(s.toLowerCase()),
  ).length;
  const skillScore = (matchedSkills / Math.max(skills.length, 1)) * 30;

  // 3. Cocokkan judul job dengan kata di CV
  const titleWords = titleLower
    .split(/[^a-z0-9]+/i)
    .filter((w) => w.length > 3);
  const titleHits = titleWords.filter((w) => cvLower.includes(w)).length;
  const titleScore = (titleHits / Math.max(titleWords.length, 1)) * 20;

  // 4. Cocokkan pengalaman (jika ada)
  const expLower = (experience || "").toLowerCase();
  const expWords = jobWords.filter((w) => expLower.includes(w));
  const expScore = (expWords.length / Math.max(jobWords.length, 1)) * 20;

  const totalScore = requiredScore + skillScore + titleScore + expScore;

  // Pastikan skor minimal 2% jika CV ada isinya, maksimal 100%
  const minScore = cvLower.length > 50 ? 2 : 0;
  return Math.min(100, Math.max(minScore, Math.round(totalScore)));
}

function generateJobReason(
  jobTitle: string,
  jobDescription: string,
  experience: string,
  skills: string[],
  cvText: string,
  score: number,
) {
  const matchedSkills = skills.slice(0, 4).join(", ") || "relevant background";
  const experienceSnippet = experience || summarizeExperience(cvText);
  return `${jobTitle} matches at ${score}% because the CV shows ${matchedSkills} and experience aligned with ${jobDescription.slice(0, 120)}... Summary: ${experienceSnippet}`;
}
