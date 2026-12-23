import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import { CAREERS } from "../src/data/careers";
import { QUESTIONS } from "../src/data/questions";
import { SKILL_BY_ID } from "../src/data/skills";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const J = (x: unknown) => JSON.parse(JSON.stringify(x)) as Prisma.InputJsonValue;
/** Safe to run again: it updates what is there and never touches people's data. */
async function main() {
  for (const c of CAREERS) {
    const data = { title: c.title, industry: c.industry, summary: c.what, emerging: !!c.emerging, content: J(c) };
    await db.career.upsert({ where: { slug: c.slug }, create: { slug: c.slug, ...data }, update: data });
    await db.careerSkill.deleteMany({ where: { careerSlug: c.slug } });
    await db.careerSkill.createMany({ data: c.skills.map((s) => ({ careerSlug: c.slug, skillId: s.id, name: SKILL_BY_ID[s.id].name, level: s.level })) });
  }
  for (const q of QUESTIONS) { const data = { kind: q.kind, title: q.title, core: q.core ?? null, content: J(q), active: true }; await db.assessmentQuestion.upsert({ where: { id: q.id }, create: { id: q.id, ...data }, update: data }); }
  console.log(`Seeded ${CAREERS.length} careers and ${QUESTIONS.length} questions.`);
}
main().then(() => db.$disconnect()).catch(async (e) => { console.error(e); await db.$disconnect(); process.exit(1); });
