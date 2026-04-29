import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { chatRouter } from "./routes/chat.js";
import { leaveRequestsRouter } from "./routes/leave-requests.js";
import { ticketsRouter } from "./routes/tickets.js";
import { feedbackRouter } from "./routes/feedback.js";
import { chatHistoryRouter } from "./routes/chat-history.js";
import { jobPositionsRouter } from "./routes/job-positions.js";
import { cvAnalysisRouter } from "./routes/cv-analysis.js";
import { hrPoliciesRouter } from "./routes/hr-policies.js";
import { performanceRouter } from "./routes/performance.js";
import { verifyServerEnv } from "./services/verify-env.js";

const envCandidates = [
  path.resolve(process.cwd(), ".env"),
  path.resolve(process.cwd(), "apps/api/.env"),
  path.resolve(process.cwd(), "../.env"),
];

const envPath = envCandidates.find((candidate) => fs.existsSync(candidate));
if (envPath) {
  dotenv.config({ path: envPath, override: true });
} else {
  dotenv.config({ override: true });
}

verifyServerEnv();

if (
  !process.env.DATABASE_URL?.startsWith("postgresql://") &&
  !process.env.DATABASE_URL?.startsWith("postgres://")
) {
  console.error("[ENV] Invalid DATABASE_URL loaded:", process.env.DATABASE_URL);
  throw new Error("DATABASE_URL must use postgresql:// or postgres://");
}

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/chat", chatRouter);
app.use("/api/chat/history", chatHistoryRouter);
app.use("/api/leave-requests", leaveRequestsRouter);
app.use("/api/tickets", ticketsRouter);
app.use("/api/feedback", feedbackRouter);
app.use("/api/job-positions", jobPositionsRouter);
app.use("/api/cv-analysis", cvAnalysisRouter);
app.use("/api/hr-policies", hrPoliciesRouter);
app.use("/api/performance", performanceRouter);

app.listen(PORT, () => {
  console.log(`API server running on port ${PORT}`);
});
