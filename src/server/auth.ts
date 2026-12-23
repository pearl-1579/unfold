import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { db } from "./db";

const COOKIE = "unfold_session", DAYS = 30;
const hash = (t: string) => createHash("sha256").update(t).digest("hex");

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url"), expiresAt = new Date(Date.now() + DAYS * 864e5);
  await db.session.create({ data: { tokenHash: hash(token), userId, expiresAt } });
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: (process.env.APP_URL ?? "").startsWith("https"), path: "/", expires: expiresAt });
}
export async function currentUser() {
  const token = (await cookies()).get(COOKIE)?.value; if (!token) return null;
  const s = await db.session.findUnique({ where: { tokenHash: hash(token) }, include: { user: true } });
  if (!s) return null;
  if (s.expiresAt < new Date()) { await db.session.deleteMany({ where: { tokenHash: s.tokenHash } }); return null; }
  return s.user;
}
export async function endSession() {
  const jar = await cookies(), token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: hash(token) } });
  jar.delete(COOKIE);
}
export const hashPassword = (p: string) => bcrypt.hash(p, 12);
const DUMMY = bcrypt.hashSync("not-a-real-password", 12);
/** Takes the same time whether or not the account exists, so timing does not reveal who has one. */
export const checkPassword = async (p: string, h: string | null | undefined) => (await bcrypt.compare(p, h ?? DUMMY)) && !!h;
