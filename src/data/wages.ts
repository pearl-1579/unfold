import type { Career, Country, Pay } from "../core/types";
import caImported from "./wages/ca.json";
import auImported from "./wages/au.json";

/* ------------------------------------------------------------------ United States
 * BLS Employment Projections, "Occupational projections and worker characteristics",
 * median annual wage 2025. Retrieved December 2026. */
const US: Record<string, [string, number]> = {
  "11-1021": ["General and operations managers", 105770], "11-2021": ["Marketing managers", 166790], "11-9111": ["Medical and health services managers", 123860],
  "13-1020": ["Buyers and purchasing agents", 77710], "13-1071": ["Human resources specialists", 75940], "13-1081": ["Logisticians", 82320],
  "13-1082": ["Project management specialists", 102320], "13-1111": ["Management analysts", 101860], "13-1121": ["Meeting, convention, and event planners", 61160],
  "13-1151": ["Training and development specialists", 69280], "13-1161": ["Market research analysts and marketing specialists", 78760], "13-2011": ["Accountants and auditors", 83680],
  "13-2051": ["Financial and investment analysts", 102740], "13-2052": ["Personal financial advisors", 105070], "15-1212": ["Information security analysts", 129180],
  "15-1221": ["Computer and information research scientists", 140300], "15-1232": ["Computer user support specialists", 61860], "15-1243": ["Database architects", 139500],
  "15-1244": ["Network and computer systems administrators", 99130], "15-1252": ["Software developers", 135980], "15-1255": ["Web and digital interface designers", 104000],
  "15-2011": ["Actuaries", 130000], "15-2051": ["Data scientists", 120230], "17-1021": ["Cartographers and photogrammetrists", 81390], "17-2051": ["Civil engineers", 100840],
  "17-2071": ["Electrical engineers", 120630], "17-2141": ["Mechanical engineers", 104110], "19-1042": ["Medical scientists, except epidemiologists", 103410],
  "19-2041": ["Environmental scientists and specialists", 82220], "19-3011": ["Economists", 124720], "19-3032": ["Industrial-organizational psychologists", 193950],
  "19-3033": ["Clinical and counseling psychologists", 100580], "19-3051": ["Urban and regional planners", 89320], "21-1018": ["Substance abuse, behavioral disorder, and mental health counselors", 59350],
  "21-1020": ["Social workers", 61780], "23-1011": ["Lawyers", 159670], "23-2011": ["Paralegals and legal assistants", 62890], "25-2031": ["Secondary school teachers", 72040],
  "25-2050": ["Special education teachers", 67170], "25-9031": ["Instructional coordinators", 77440], "27-1014": ["Special effects artists and animators", 102030],
  "27-1021": ["Commercial and industrial designers", 83910], "27-1024": ["Graphic designers", 62960], "27-1025": ["Interior designers", 67190],
  "27-3023": ["News analysts, reporters, and journalists", 62200], "27-3031": ["Public relations specialists", 74750], "27-3042": ["Technical writers", 90390],
  "27-3043": ["Writers and authors", 76910], "27-4014": ["Sound engineering technicians", 73130], "27-4021": ["Photographers", 44660], "27-4032": ["Film and video editors", 75420],
  "29-1122": ["Occupational therapists", 100330], "29-1123": ["Physical therapists", 102760], "29-1141": ["Registered nurses", 97550], "29-1210": ["Physicians", 271090],
  "29-1292": ["Dental hygienists", 98100], "29-2010": ["Clinical laboratory technologists and technicians", 62930], "29-2034": ["Radiologic technologists and technicians", 80110],
  "35-1011": ["Chefs and head cooks", 62470], "41-3091": ["Sales representatives of services", 69990], "47-2031": ["Carpenters", 60580], "47-2111": ["Electricians", 63190],
  "49-3011": ["Aircraft mechanics and service technicians", 79870], "49-9021": ["Heating, air conditioning, and refrigeration mechanics", 61010], "49-9081": ["Wind turbine service technicians", 64120],
};

/* ------------------------------------------------------------------ United Kingdom
 * GOV.UK Skilled Worker visa going rates (standard, lower). Page updated 22 July 2025. */
const GB: Record<string, [string, number, number]> = {
  "1171": ["Health services and public health managers and directors", 50300, 41600], "2112": ["Biological scientists", 40300, 30700], "2115": ["Social and humanities scientists", 40400, 28000],
  "2121": ["Civil engineers", 50400, 39200], "2122": ["Mechanical engineers", 46800, 38400], "2123": ["Electrical engineers", 58700, 47100], "2131": ["IT project managers", 58200, 42600],
  "2133": ["IT business analysts, architects and systems designers", 54900, 42400], "2134": ["Programmers and software development professionals", 54700, 40000],
  "2135": ["Cyber security professionals", 48500, 35300], "2137": ["IT network professionals", 45600, 38100], "2139": ["IT professionals not elsewhere classified", 52300, 38700],
  "2141": ["Web design professionals", 43800, 31300], "2142": ["Graphic and multimedia designers", 33400, 26200], "2412": ["Solicitors and lawyers", 51600, 39000],
  "2421": ["Chartered and certified accountants", 49200, 36900], "2422": ["Finance and investment analysts and advisers", 45800, 34200], "2431": ["Management consultants and business analysts", 50200, 36000],
  "2432": ["Marketing and commercial managers", 50100, 39900], "2433": ["Actuaries, economists and statisticians", 55100, 40700], "2440": ["Business and financial project management professionals", 56500, 43300],
  "2452": ["Chartered architectural technologists, planning officers and consultants", 35800, 28200], "2492": ["Newspaper and periodical broadcast journalists and reporters", 34000, 25500],
  "2493": ["Public relations professionals", 37000, 30100], "3132": ["IT user support technicians", 33400, 27700], "3412": ["Authors, writers and translators", 36100, 29800],
  "3416": ["Arts officers, producers and directors", 38100, 28800], "3417": ["Photographers, audio-visual and broadcasting equipment operators", 33400, 25400], "3421": ["Interior designers", 35200, 29600],
  "3429": ["Design occupations not elsewhere classified", 39300, 29800], "3520": ["Legal associate professionals", 33400, 26400], "3544": ["Data analysts", 34900, 28600],
  "3551": ["Buyers and procurement officers", 35500, 29300], "3554": ["Advertising and marketing associate professionals", 33400, 26300], "3556": ["Sales accounts and business development managers", 55200, 40500],
  "3557": ["Events managers and organisers", 33400, 25000], "3571": ["Human resources and industrial relations officers", 33400, 27100], "3574": ["Other vocational and industrial trainers", 34500, 28200],
  "5225": ["Air-conditioning and refrigeration installers and repairers", 41100, 35500], "5234": ["Aircraft maintenance and related trades", 45000, 34800],
  "5241": ["Electricians and electrical fitters", 38800, 31500], "5316": ["Carpenters and joiners", 33400, 27800], "5434": ["Chefs", 33400, 25000],
};
const GB_PROXY = new Set(["data-engineer", "customer-success", "ai-automation", "game-designer", "actuary", "policy-analyst", "gis-analyst", "renewable-technician", "paralegal", "video-editor", "data-scientist", "ml-engineer", "ux-researcher", "logistics-analyst", "financial-planner"]);
/* NHS Agenda for Change, basic pay from April 2024: Band 5 29,970-36,483; Band 6 37,338-44,962; Band 7 46,148-52,809; Band 8a 53,755-60,504 */
const B5 = [29970, 36483], B6 = [37338, 44962], B7 = [46148, 52809], B8 = [53755, 60504];
const NHS: Record<string, [string, number[]][]> = {
  "registered-nurse": [["Band 5, newly registered", B5], ["Band 6, specialist", B6], ["Band 7, advanced", B7]],
  physiotherapist: [["Band 5, newly registered", B5], ["Band 6, specialist", B6], ["Band 7, advanced", B7]],
  "occupational-therapist": [["Band 5, newly registered", B5], ["Band 6, specialist", B6], ["Band 7, advanced", B7]],
  radiographer: [["Band 5, newly registered", B5], ["Band 6, specialist", B6], ["Band 7, advanced", B7]],
  "lab-technologist": [["Band 5, newly registered", B5], ["Band 6, specialist", B6], ["Band 7, advanced", B7]],
  "clinical-psychologist": [["Band 6, in training", B6], ["Band 7, newly qualified", B7], ["Band 8a, senior", B8]],
};

/* India publishes no official pay by occupation, so we hold no figures and show an estimated level instead. */

interface Imported { title: string; low?: number; median: number; high?: number; date: string }
const CA = caImported as Record<string, Imported>;
const AU = auImported as Record<string, Imported>;

export const WAGE_SOURCES = {
  US: { source: "US Bureau of Labor Statistics, Employment Projections", url: "https://www.bls.gov/emp/tables/occupational-projections-and-characteristics.htm", date: "2025 median, published 2026" },
  GB: { source: "GOV.UK, Skilled Worker visa going rates", url: "https://www.gov.uk/government/publications/skilled-worker-visa-going-rates-for-eligible-occupations/skilled-worker-visa-going-rates-for-eligible-occupation-codes", date: "updated 22 July 2025" },
  NHS: { source: "NHS Health Careers, Agenda for Change pay rates", url: "https://www.healthcareers.nhs.uk/working-health/working-nhs/nhs-pay-and-benefits/agenda-change-pay-rates", date: "from April 2024" },
  CA: { source: "Government of Canada Job Bank wages", url: "https://www.jobbank.gc.ca/trend-analysis/search-wages", date: "" },
  AU: { source: "Jobs and Skills Australia, from the ABS Employee Earnings and Hours survey", url: "https://www.jobsandskills.gov.au/data/occupation-and-industry-profiles", date: "May 2025" },
};

export function payFor(career: Pick<Career, "slug" | "codes" | "usOutlook">, country: Country): Pay | undefined {
  const { slug, codes } = career;
  if (country === "US" && codes.US && US[codes.US]) {
    const [category, mid] = US[codes.US];
    return { country, kind: "official-median", currency: "USD", mid, midLabel: "Median, all experience levels", category, proxy: career.usOutlook?.proxy, ...WAGE_SOURCES.US,
      caveat: "Employees only. The official table gives one median and does not split by experience." };
  }
  if (country === "GB") {
    if (NHS[slug]) {
      const levels = NHS[slug].map(([label, [low, high]]) => ({ label, low, high }));
      return { country, kind: "official-scale", currency: "GBP", mid: levels[1].low, midLabel: `${levels[1].label}, starting point`, levels, category: "NHS Agenda for Change", ...WAGE_SOURCES.NHS,
        caveat: "NHS basic pay before London supplements. Newer pay awards may apply, and private employers differ." };
    }
    const row = codes.GB ? GB[codes.GB] : undefined;
    if (row) return { country, kind: "official-going-rate", currency: "GBP", mid: row[1], midLabel: "Standard going rate", category: row[0], proxy: GB_PROXY.has(slug), ...WAGE_SOURCES.GB,
      levels: [{ label: "Lower rate, often used for new entrants", low: row[2] }, { label: "Standard going rate", low: row[1] }],
      caveat: "Salary thresholds the government sets for sponsored workers, on a 37.5-hour week. A guide to typical pay, not a survey of it." };
  }
  const imp = country === "CA" ? CA[codes.CA ?? ""] : country === "AU" ? AU[codes.AU ?? ""] : undefined;
  if (imp) {
    const src = country === "CA" ? WAGE_SOURCES.CA : WAGE_SOURCES.AU;
    const levels = imp.low && imp.high ? [{ label: "Low, about the lowest tenth", low: imp.low }, { label: "Median", low: imp.median }, { label: "High, about the top tenth", low: imp.high }] : undefined;
    return { country, kind: "official-median", currency: country === "CA" ? "CAD" : "AUD", mid: imp.median, midLabel: country === "CA" ? "National median" : "Median, full-time non-managerial", levels, category: imp.title, ...src, date: imp.date,
      caveat: country === "CA" ? "Hourly wage converted at 37.5 hours for 52 weeks." : "Weekly earnings multiplied by 52, before tax." };
  }
  return undefined;
}
