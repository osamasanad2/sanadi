import { describe, expect, it } from "vitest";
import { documentDraftFromName, filterCatalog, parseSetupPrompt, partnerCommission, planQuote } from "./ecosystem-logic";

describe("ecosystem preview logic", () => {
  it("parses an Arabic Saudi office setup prompt into a reviewable draft", () => {
    const draft = parseSetupPrompt("مكتب تعقيب في السعودية عنده 3 فروع و12 موظفين ويحتاج فوترة إلكترونية وواتساب");
    expect(draft.country).toBe("saudi");
    expect(draft.sector).toBe("office");
    expect(draft.branches).toBe(3);
    expect(draft.employees).toBe(12);
    expect(draft.modules).toContain("compliance-radar");
    expect(draft.missing).toEqual([]);
  });

  it("flags missing setup facts instead of pretending certainty", () => {
    const draft = parseSetupPrompt("أريد نظامًا لأعمالي");
    expect(draft.missing).toContain("country");
    expect(draft.confidence).toBeLessThan(70);
  });

  it("creates a synthetic document draft with review warnings", () => {
    const draft = documentDraftFromName("فاتورة-نجد.pdf");
    expect(draft.supplier).toContain("نجد");
    expect(draft.warnings).toContain("supplier-tax-id");
    expect(draft.tax).toBeGreaterThan(0);
  });

  it("filters marketplace catalog and calculates partner commission", () => {
    expect(filterCatalog("api", "developer")).toHaveLength(1);
    expect(partnerCommission(25, 100)).toEqual({ gross: 2500, commission: 500, annual: 6000 });
  });

  it("quotes plans deterministically with yearly preview discount", () => {
    expect(planQuote("office", 20, 50, false).monthly).toBe(179);
    expect(planQuote("growth", 10, 5, true)).toEqual({ monthly: 89, billed: 908, yearlySaving: 160 });
  });
});
