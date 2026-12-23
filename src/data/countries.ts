import type { Career, Country, Pay } from "../core/types";
import { payFor } from "./wages";

export interface CountryPack {
  code: Country; name: string; inName: string; currency?: string; locale: string;
  /** Used only as question options. These are our own steps, not statistics. */
  incomeBands: number[];
  eduLabels: Record<number, string>;
  licences: Record<string, string>;
  edu: Record<string, { usual?: number; floor?: number; text: string }>;
  payLevel: Record<string, number>;
  certs: Record<string, string[]>;
  training: { title: string; url: string; note: string }[];
  jobs: { title: string; url: string }[];
  wageLookup: { title: string; url: string };
  payNote: string;
}
const EDU = { 1: "School", 2: "Trade or vocational certificate", 3: "Diploma or associate degree", 4: "Bachelor's degree", 5: "Master's degree", 6: "Doctorate or professional degree" };

export const COUNTRY_PACKS: Record<Country, CountryPack> = {
  IN: {
    code: "IN", name: "India", inName: "in India", currency: "INR", locale: "en-IN", incomeBands: [500000, 1000000, 2000000, 4000000],
    eduLabels: { ...EDU, 1: "Class 10 or 12", 2: "ITI or vocational certificate", 3: "Diploma or polytechnic", 6: "Doctorate or MBBS / MD" },
    payNote: "India does not publish official pay by occupation, so pay is shown as a relative level that we estimated, not a figure.",
    licences: {
      "registered-nurse": "Register with your State Nursing Council after a GNM diploma or B.Sc. Nursing.", doctor: "MBBS through NEET-UG, then registration with a State Medical Council or the National Medical Commission.",
      physiotherapist: "A BPT is the entry degree. Check your state's council for registration rules under the allied health law.", "occupational-therapist": "A BOT is the entry degree. Check state registration rules.",
      radiographer: "A diploma or B.Sc. in radiography or medical imaging.", "lab-technologist": "A DMLT or B.Sc. MLT is the usual entry.", "dental-hygienist": "A two-year hygienist diploma and registration with the State Dental Council.",
      lawyer: "LLB (three years after a degree, or a five-year integrated course), enrolment with a State Bar Council, and the All India Bar Examination.", accountant: "Chartered Accountant status comes from ICAI exams plus articleship. CMA is an alternative.",
      actuary: "Exams of the Institute of Actuaries of India.", "financial-planner": "NISM certification, and SEBI registration to give investment advice.", "school-teacher": "A degree plus B.Ed., and a Teacher Eligibility Test for government schools.",
      "special-educator": "B.Ed. in Special Education and registration with the Rehabilitation Council of India.", "clinical-psychologist": "Rehabilitation Council of India registration after an approved postgraduate programme.",
      electrician: "ITI electrician trade, then a state wireman or supervisor licence.", "hvac-technician": "ITI refrigeration and air conditioning trade.", "aircraft-mechanic": "Aircraft Maintenance Engineer licence from DGCA under CAR-66.",
      "policy-analyst": "The civil services route is the UPSC or a state PSC examination.", counsellor: "No single national licence. A master's in psychology or counselling is the usual expectation.",
    },
    edu: {
      physiotherapist: { usual: 4, floor: 4, text: "A Bachelor of Physiotherapy (BPT)." }, "occupational-therapist": { usual: 4, floor: 4, text: "A Bachelor of Occupational Therapy (BOT)." },
      lawyer: { usual: 4, floor: 4, text: "An LLB, either after a degree or as a five-year integrated course." }, "clinical-psychologist": { usual: 5, floor: 5, text: "A master's in psychology plus an approved clinical programme." },
      "urban-planner": { usual: 4, floor: 4, text: "B.Plan. or M.Plan." }, "dental-hygienist": { usual: 3, floor: 3, text: "A hygienist diploma after class 12." }, "sales-executive": { usual: 4, floor: 1, text: "Many employers list a degree, though results count for more." },
    },
    payLevel: { "software-developer": 4, "devops-engineer": 4, "cybersecurity-analyst": 4, "product-manager": 5, "ux-designer": 3, "data-analyst": 3, "data-scientist": 5, "data-engineer": 4, "ml-engineer": 5, "accountant": 5, "financial-analyst": 3, "sales-executive": 2, "digital-marketer": 2, "content-strategist": 2, "brand-manager": 4, "hr-specialist": 2, "registered-nurse": 1, "doctor": 5, "health-manager": 3, "mechanical-engineer": 2, "civil-engineer": 2, "electrical-engineer": 2, "lawyer": 4, "school-teacher": 2, "graphic-designer": 2, "operations-manager": 3, electrician: 1, "hvac-technician": 1, carpenter: 1, chef: 2, photographer: 1, "renewable-technician": 1, "aircraft-mechanic": 3, physiotherapist: 1, "occupational-therapist": 1, radiographer: 1, "lab-technologist": 1, "dental-hygienist": 1, "social-worker": 1, counsellor: 2, "special-educator": 1, journalist: 2, paralegal: 1, "event-planner": 2, "it-support": 1, "environmental-scientist": 2, "gis-analyst": 2 },
    certs: { accountant: ["CA (ICAI)", "CMA (ICMAI)", "ACCA"], "hr-specialist": ["MBA or PGDM in HR", "SHRM or CIPD (multinationals)"], "financial-planner": ["NISM Series X-A and X-B", "CFP (FPSB India)"], "civil-engineer": ["GATE (public sector and M.Tech.)"], "mechanical-engineer": ["GATE (public sector and M.Tech.)"], "electrical-engineer": ["GATE (public sector and M.Tech.)"] },
    training: [{ title: "SWAYAM", url: "https://swayam.gov.in", note: "Free university courses from the Government of India, with low-cost exams." }, { title: "Skill India Digital Hub", url: "https://www.skillindiadigital.gov.in", note: "Government-backed vocational courses." }],
    jobs: [{ title: "National Career Service", url: "https://www.ncs.gov.in" }, { title: "Naukri", url: "https://www.naukri.com" }, { title: "Apprenticeship India", url: "https://www.apprenticeshipindia.gov.in" }],
    wageLookup: { title: "National Career Service", url: "https://www.ncs.gov.in" },
  },
  CA: {
    code: "CA", name: "Canada", inName: "in Canada", currency: "CAD", locale: "en-CA", incomeBands: [55000, 80000, 110000, 150000],
    eduLabels: { ...EDU, 1: "High school", 2: "Trade certificate or apprenticeship", 3: "College diploma" },
    payNote: "Job Bank publishes low, median and high wages for almost every occupation, nationally and by province.",
    licences: {
      "registered-nurse": "Registration with your provincial nursing college, including the NCLEX-RN.", doctor: "Medical degree, residency and a licence from your provincial college.", physiotherapist: "A master's in physiotherapy and registration with the provincial college.",
      "occupational-therapist": "A master's in occupational therapy, the national exam and provincial registration.", radiographer: "An accredited programme and CAMRT certification; provincial registration in some provinces.", "lab-technologist": "An accredited programme and CSMLS certification.",
      "dental-hygienist": "An accredited diploma, the national exam and provincial registration.", lawyer: "A law degree (JD), articling or an equivalent, and your provincial law society's bar process.", paralegal: "Ontario licenses paralegals through the Law Society of Ontario. Other provinces differ.",
      accountant: "CPA designation through your provincial CPA body.", actuary: "Actuarial exams leading to the Canadian Institute of Actuaries.", "financial-planner": "Provincial registration for the products you sell; CFP through FP Canada is the common planning credential.",
      "school-teacher": "A Bachelor of Education and certification from your province.", "special-educator": "Teacher certification plus additional qualifications in special education.", "clinical-psychologist": "Provincial registration. Some provinces accept a master's, others need a doctorate.",
      counsellor: "Rules differ by province; some regulate psychotherapy or counselling, others do not.", "social-worker": "Registration with your provincial college of social workers.", "civil-engineer": "P.Eng. licence from your provincial regulator to take responsibility for designs.",
      "mechanical-engineer": "P.Eng. licence from your provincial regulator to take responsibility for designs.", "electrical-engineer": "P.Eng. licence from your provincial regulator to take responsibility for designs.", electrician: "Apprenticeship and a certificate of qualification; the Red Seal lets you work across provinces.",
      "hvac-technician": "Apprenticeship as a refrigeration and air conditioning mechanic, with Red Seal available.", "aircraft-mechanic": "Aircraft Maintenance Engineer licence from Transport Canada.", "urban-planner": "Registered Professional Planner through your provincial institute.",
    },
    edu: {
      physiotherapist: { usual: 5, floor: 5, text: "A master's in physiotherapy." }, "occupational-therapist": { usual: 5, floor: 5, text: "A master's in occupational therapy." }, "clinical-psychologist": { usual: 6, floor: 5, text: "A doctorate in many provinces; a master's in some." },
      lawyer: { usual: 6, floor: 6, text: "A JD, normally after an undergraduate degree." }, "registered-nurse": { usual: 4, floor: 4, text: "A Bachelor of Science in Nursing in most provinces." }, "it-support": { usual: 3, floor: 1, text: "A college diploma is common; certificates are accepted." },
    },
    payLevel: { electrician: 4, carpenter: 3, "hvac-technician": 4, "aircraft-mechanic": 4, "registered-nurse": 4 },
    certs: { accountant: ["CPA (Canada)"], "hr-specialist": ["CPHR, or CHRP / CHRL in Ontario"], "financial-planner": ["CFP or QAFP (FP Canada)"], "civil-engineer": ["P.Eng."], electrician: ["Red Seal endorsement"] },
    training: [{ title: "Job Bank: training and careers", url: "https://www.jobbank.gc.ca/career-planning", note: "Government career planning, with local programmes." }, { title: "Red Seal Program", url: "https://www.red-seal.ca", note: "Trades standards recognised across Canada." }],
    jobs: [{ title: "Job Bank", url: "https://www.jobbank.gc.ca" }, { title: "Indeed Canada", url: "https://ca.indeed.com" }, { title: "GC Jobs", url: "https://www.canada.ca/en/services/jobs/opportunities/government.html" }],
    wageLookup: { title: "Job Bank wage search", url: "https://www.jobbank.gc.ca/trend-analysis/search-wages" },
  },
  US: {
    code: "US", name: "United States", inName: "in the United States", currency: "USD", locale: "en-US", incomeBands: [50000, 80000, 120000, 170000],
    eduLabels: { ...EDU, 1: "High school or GED", 3: "Associate degree" },
    payNote: "Figures are national medians from the Bureau of Labor Statistics. Pay varies widely by state.",
    licences: {
      "registered-nurse": "State licence, including the NCLEX-RN.", doctor: "MD or DO, the USMLE or COMLEX, residency and a state licence.", physiotherapist: "Doctor of Physical Therapy (DPT), the national exam and a state licence.", "occupational-therapist": "A master's or doctorate, the NBCOT exam and a state licence.",
      radiographer: "An accredited programme and ARRT certification; most states also license.", "lab-technologist": "Certification such as ASCP; some states also license.", "dental-hygienist": "An accredited programme, national and clinical exams, and a state licence.",
      lawyer: "A JD and admission to a state bar.", accountant: "CPA licence from your state board to sign audits.", actuary: "Exams of the Society of Actuaries or Casualty Actuarial Society.", "financial-planner": "Securities licences or adviser registration; CFP is the main planning credential.",
      "school-teacher": "A state teaching licence for public schools.", "special-educator": "A state licence with a special education endorsement.", "clinical-psychologist": "A doctorate, supervised hours, the EPPP and a state licence.", counsellor: "A master's, supervised hours and a state licence.",
      "social-worker": "State licence for clinical and many other roles.", "civil-engineer": "PE licence to sign off designs: FE exam, experience, then the PE exam.", electrician: "Apprenticeship, then a state or local licence.", "hvac-technician": "EPA Section 608 certification to handle refrigerants; many states also license.",
      "aircraft-mechanic": "FAA Airframe and Powerplant certificate.", "interior-designer": "Some states restrict the title or permit drawings; NCIDQ is the common exam.", "urban-planner": "No general licence; AICP is the professional credential.",
    },
    edu: { physiotherapist: { usual: 6, floor: 6, text: "A Doctor of Physical Therapy." }, lawyer: { usual: 6, floor: 6, text: "A JD after a bachelor's degree." }, "clinical-psychologist": { usual: 6, floor: 6, text: "A doctorate (PhD or PsyD)." }, counsellor: { usual: 5, floor: 5, text: "A master's in counselling plus supervised hours." }, "social-worker": { usual: 4, floor: 4, text: "A BSW; clinical roles need an MSW." } },
    payLevel: {}, certs: { "hr-specialist": ["SHRM-CP", "PHR"], accountant: ["CPA"], "civil-engineer": ["FE, then PE"] },
    training: [{ title: "Apprenticeship.gov", url: "https://www.apprenticeship.gov", note: "Paid, registered apprenticeships." }, { title: "CareerOneStop", url: "https://www.careeronestop.org", note: "Local training and funding, sponsored by the Department of Labor." }],
    jobs: [{ title: "USAJOBS", url: "https://www.usajobs.gov" }, { title: "CareerOneStop job finder", url: "https://www.careeronestop.org" }, { title: "LinkedIn Jobs", url: "https://www.linkedin.com/jobs" }],
    wageLookup: { title: "BLS Occupational Outlook Handbook", url: "https://www.bls.gov/ooh/" },
  },
  GB: {
    code: "GB", name: "United Kingdom", inName: "in the UK", currency: "GBP", locale: "en-GB", incomeBands: [28000, 40000, 55000, 80000],
    eduLabels: { ...EDU, 1: "GCSEs or A levels", 2: "NVQ, BTEC or apprenticeship", 3: "HND or foundation degree" },
    payNote: "Figures are government going rates or NHS pay scales, not survey averages.",
    licences: {
      "registered-nurse": "Registration with the Nursing and Midwifery Council (NMC).", doctor: "GMC registration and a licence to practise.", physiotherapist: "Registration with the HCPC.", "occupational-therapist": "Registration with the HCPC.", radiographer: "Registration with the HCPC.",
      "lab-technologist": "Biomedical scientists register with the HCPC.", "dental-hygienist": "Registration with the General Dental Council.", lawyer: "Solicitors in England and Wales qualify through the SQE and two years of qualifying work experience. Scotland and Northern Ireland have their own routes.",
      accountant: "Chartered or certified status through ICAEW, ACCA, CIMA or ICAS.", actuary: "Exams of the Institute and Faculty of Actuaries.", "financial-planner": "A Level 4 diploma and authorisation under FCA rules.", "school-teacher": "Qualified Teacher Status (QTS) for most state schools in England.",
      "special-educator": "QTS plus specialist training.", "clinical-psychologist": "An approved doctorate and HCPC registration.", counsellor: "Not regulated by law. Employers expect membership of a register such as BACP.", "social-worker": "Registration with Social Work England or the national equivalent.",
      electrician: "A Level 3 qualification and the AM2 assessment.", "hvac-technician": "F-Gas certification to handle refrigerants.", "aircraft-mechanic": "UK CAA Part 66 licence.", "civil-engineer": "No licence needed to practise; Chartered Engineer (CEng) is the respected standard.",
    },
    edu: {
      physiotherapist: { usual: 4, floor: 4, text: "An approved physiotherapy degree or degree apprenticeship." }, "occupational-therapist": { usual: 4, floor: 4, text: "An approved OT degree or degree apprenticeship." }, lawyer: { usual: 4, floor: 4, text: "Any degree or equivalent, then the SQE." },
      counsellor: { usual: 3, floor: 3, text: "A counselling diploma with supervised placement hours." }, "data-analyst": { usual: 4, floor: 1, text: "A degree or a data apprenticeship." }, "clinical-psychologist": { usual: 6, floor: 6, text: "An approved doctorate, usually NHS-funded." }, radiographer: { usual: 4, floor: 4, text: "An approved radiography degree." },
    },
    payLevel: { doctor: 5, "school-teacher": 3 }, certs: { "hr-specialist": ["CIPD Level 3 or 5"], accountant: ["ACCA", "ACA", "CIMA"], "project-manager": ["PRINCE2", "APM qualifications"] },
    training: [{ title: "Find an apprenticeship", url: "https://www.gov.uk/apply-apprenticeship", note: "Paid routes in, at every level." }, { title: "National Careers Service", url: "https://nationalcareers.service.gov.uk", note: "Free advice and courses. Availability changes, so check." }],
    jobs: [{ title: "Find a job (GOV.UK)", url: "https://www.gov.uk/find-a-job" }, { title: "NHS Jobs", url: "https://www.jobs.nhs.uk" }, { title: "Civil Service Jobs", url: "https://www.civilservicejobs.service.gov.uk" }],
    wageLookup: { title: "National Careers Service profiles", url: "https://nationalcareers.service.gov.uk/explore-careers" },
  },
  AU: {
    code: "AU", name: "Australia", inName: "in Australia", currency: "AUD", locale: "en-AU", incomeBands: [70000, 95000, 130000, 180000],
    eduLabels: { ...EDU, 1: "Year 10 or 12", 2: "Certificate III or IV (TAFE)", 3: "Diploma" },
    payNote: "Jobs and Skills Australia publishes median full-time earnings by occupation. We hold a few so far; use the lookup for the rest.",
    licences: {
      "registered-nurse": "Registration with the Nursing and Midwifery Board through Ahpra.", doctor: "Registration with the Medical Board through Ahpra.", physiotherapist: "Registration with the Physiotherapy Board through Ahpra.", "occupational-therapist": "Registration through Ahpra.",
      radiographer: "Registration with the Medical Radiation Practice Board through Ahpra.", "dental-hygienist": "Registration with the Dental Board through Ahpra.", lawyer: "A law degree, practical legal training, and admission in your state or territory.", accountant: "CA ANZ or CPA Australia for professional status.",
      actuary: "Qualification through the Actuaries Institute.", "financial-planner": "An approved degree, the financial adviser exam and a professional year.", "school-teacher": "Registration with your state or territory teaching authority.", "special-educator": "Teacher registration plus specialist study.",
      "clinical-psychologist": "Registration with the Psychology Board through Ahpra.", counsellor: "Not licensed by law. PACFA and ACA are the main registers.", electrician: "Certificate III apprenticeship and a state electrical licence.", "hvac-technician": "Certificate III and an ARC refrigerant handling licence.",
      "aircraft-mechanic": "CASA Part 66 licence.", "civil-engineer": "Registration is required in some states, including Queensland; CPEng is the professional standard.",
    },
    edu: { physiotherapist: { usual: 4, floor: 4, text: "An accredited physiotherapy degree." }, "occupational-therapist": { usual: 4, floor: 4, text: "An accredited OT degree." }, lawyer: { usual: 4, floor: 4, text: "An LLB or JD, then practical legal training." }, counsellor: { usual: 3, floor: 3, text: "A diploma or degree accepted by a register." }, "clinical-psychologist": { usual: 5, floor: 5, text: "A postgraduate clinical degree." }, "urban-planner": { usual: 4, floor: 4, text: "An accredited planning degree." } },
    payLevel: { electrician: 4, "hvac-technician": 3, carpenter: 3, "aircraft-mechanic": 4, "registered-nurse": 4, "school-teacher": 4 }, certs: { accountant: ["CA ANZ", "CPA Australia"], "hr-specialist": ["AHRI certification"] },
    training: [{ title: "Your Career", url: "https://www.yourcareer.gov.au", note: "Government career guidance and course finder." }, { title: "Australian Apprenticeships", url: "https://www.apprenticeships.gov.au", note: "Paid apprenticeships and traineeships." }],
    jobs: [{ title: "Workforce Australia", url: "https://www.workforceaustralia.gov.au" }, { title: "SEEK", url: "https://www.seek.com.au" }, { title: "APS Jobs", url: "https://www.apsjobs.gov.au" }],
    wageLookup: { title: "Jobs and Skills Australia profiles", url: "https://www.jobsandskills.gov.au/data/occupation-and-industry-profiles" },
  },
  XX: {
    code: "XX", name: "Another country", inName: "where you live", locale: "en", incomeBands: [], eduLabels: EDU, licences: {}, edu: {}, payLevel: {}, certs: {},
    payNote: "We do not hold pay data for your country yet, so pay is shown as a relative level only.",
    training: [{ title: "OpenLearn", url: "https://www.open.edu/openlearn/", note: "Free courses, open worldwide." }], jobs: [{ title: "LinkedIn Jobs", url: "https://www.linkedin.com/jobs" }],
    wageLookup: { title: "ILOSTAT, International Labour Organization", url: "https://ilostat.ilo.org" },
  },
};
export const COUNTRY_LIST = Object.values(COUNTRY_PACKS);

/** A career as it applies in one country: local education, licence, certificates and pay. */
export interface LocalCareer extends Career {
  country: Country; localPay?: Pay; localPayLevel: number; payLevelBasis: "figure" | "estimate"; licence?: string; localEduLabel: string;
}
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0; };
const cache = new WeakMap<Career[], Map<Country, LocalCareer[]>>();

export function localise(careers: Career[], country: Country = "XX"): LocalCareer[] {
  let byCountry = cache.get(careers);
  if (!byCountry) cache.set(careers, (byCountry = new Map()));
  const hit = byCountry.get(country);
  if (hit) return hit;
  const pack = COUNTRY_PACKS[country];
  const pays = new Map(careers.map((c) => [c.slug, c.pay[country]]));
  const known = [...pays.values()].filter(Boolean).map((p) => p!.mid);
  const mid = median(known);
  // Levels are relative to other careers in the same country, so ten or more figures are needed to rank.
  const canRank = known.length >= 10;
  const out = careers.map((c): LocalCareer => {
    const p = pays.get(c.slug);
    const ratio = p && canRank ? p.mid / mid : 0;
    const level = ratio ? (ratio < 0.7 ? 1 : ratio < 0.92 ? 2 : ratio < 1.15 ? 3 : ratio < 1.45 ? 4 : 5) : pack.payLevel[c.slug] ?? c.payLevel;
    const e = pack.edu[c.slug];
    const edu = e ? { ...c.edu, usual: e.usual ?? c.edu.usual, floor: e.floor ?? c.edu.floor, text: e.text } : c.edu;
    return { ...c, edu, certs: pack.certs[c.slug] ?? c.certs, country, localPay: p, localPayLevel: level, payLevelBasis: ratio ? "figure" : "estimate", licence: pack.licences[c.slug], localEduLabel: pack.eduLabels[edu.usual] };
  });
  byCountry.set(country, out);
  return out;
}
export const attachPay = (c: Career): Career => ({ ...c, pay: Object.fromEntries((["US", "CA", "GB", "AU", "IN"] as Country[]).map((k) => [k, payFor(c, k)]).filter(([, p]) => p)) });
export function money(n: number, pack: CountryPack): string {
  if (pack.code === "IN") return n >= 1e7 ? `₹${+(n / 1e7).toFixed(1)} crore` : `₹${+(n / 1e5).toFixed(1)} lakh`;
  if (!pack.currency) return String(n);
  return new Intl.NumberFormat(pack.locale, { style: "currency", currency: pack.currency, maximumFractionDigits: 0 }).format(n);
}
