import { expect, it } from "vitest";
import { convert } from "../scripts/import-wages";
/* Made-up numbers in the shape of the Job Bank file. */
const csv = `NOC_CNP,NOC_Title_eng,prov,ER_Code_Code_RE,ER_Name,Low_Wage_Salaire_Minium,Median_Wage_Salaire_Median,High_Wage_Salaire_Maximal,Reference_Period,Annual_Wage_Flag\nNOC_72200,"Electricians (except industrial, and power system)",NAT,ER00,Canada,20.00,30.00,45.00,2024-2025,0\nNOC_72200,Electricians,ON,ER3500,Ontario,22,33,48,2024-2025,0\nNOC_31102,General practitioners,NAT,ER00,Canada,100000,200000,300000,2021,1\n`;
it("reads national rows only, and turns hourly pay into annual", () => { const r = convert("CA", csv, new Set(["72200", "31102"])); expect(r["72200"]).toEqual({ title: "Electricians (except industrial, and power system)", low: 39000, median: 58500, high: 87800, date: "2024-2025" }); expect(r["31102"].median).toBe(200000); });
it("refuses a file it does not understand", () => { expect(() => convert("CA", "a,b\n1,2", new Set())).toThrow(/No column/); });
