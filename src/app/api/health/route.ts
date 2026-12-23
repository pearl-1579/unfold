import { route } from "@/server/http";
import { aiStatus } from "@/server/ai";
import { db } from "@/server/db";
export const GET = route({ open: true }, async () => ({ ok: true, careers: await db.career.count(), questions: await db.assessmentQuestion.count(), ai: aiStatus() }));
