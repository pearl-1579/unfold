import { z } from "zod";
import { factsSchema } from "@/core/ai-contract";
import { route } from "@/server/http";
import { saveAnswers, startAssessment, stateFor } from "@/server/service";
import { interpretStory } from "@/core/chat";
import { provider } from "@/server/ai";
const answer = z.object({ questionId: z.string().max(40), optionIds: z.array(z.string().max(40)).max(12).optional(), facts: factsSchema.optional(), text: z.string().max(3000).optional(), skipped: z.boolean().optional() });
export const POST = route({ limit: ["assess-start", 20, 3600] }, async ({ user }) => { await startAssessment(user.id); return stateFor(user); });
export const PUT = route({ body: z.object({ answers: z.array(answer).max(30) }), limit: ["assess", 240, 600] }, async ({ user, body }) => {
  // Free text is read here, on the server. The client never supplies its own evidence.
  const before = (await stateFor(user)).inputs.answers;
  const answers = await Promise.all(body.answers.map(async (a) => { if (!a.text?.trim() || a.skipped) return a; const old = before.find((b) => b.questionId === a.questionId && b.text === a.text); return { ...a, heard: old?.heard ?? (await interpretStory(a.text, provider()?.complete ?? null)).heard }; }));
  await saveAnswers(user.id, answers); return stateFor(user);
});
