import { z } from "zod";
import { route } from "@/server/http";
import { chat, decideProposal, stateFor } from "@/server/service";
export const POST = route({ body: z.object({ kind: z.enum(["consult", "discover"]), message: z.string().trim().max(2000), conversationId: z.string().max(40).optional() }), limit: ["chat", 40, 600] }, async ({ user, body }) => { const conversationId = await chat(user, body.kind, body.message, body.conversationId); return { state: await stateFor(user), conversationId }; });
export const PATCH = route({ body: z.object({ messageId: z.string().max(40), proposalId: z.string().max(40), accept: z.boolean() }) }, async ({ user, body }) => { await decideProposal(user.id, body.messageId, body.proposalId, body.accept); return stateFor(user); });
