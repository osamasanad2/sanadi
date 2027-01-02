import { describe, expect, it } from "vitest";
import { parseProfile, recommendedModules, visibleHrefs } from "./onboarding-logic";

describe("sector onboarding", () => {
  it("recommends sector modules and adds Saudi e-invoicing", () => {
    expect(recommendedModules("hospital", "egypt")).toContain("appointments");
    expect(recommendedModules("commercial", "saudi")).toContain("einvoicing");
    expect(recommendedModules("saudi-office", "saudi")).toEqual(["einvoicing", "reports"]);
  });

  it("hides irrelevant nav for a trader without e-invoicing", () => {
    const hrefs = visibleHrefs({
      country: "egypt", sector: "commercial", size: "small", branches: 1, employees: 3,
      modules: ["pos", "inventory", "reports"], savedAt: "2027-01-02"
    });
    expect(hrefs?.has("/registrations/")).toBe(false);
    expect(hrefs?.has("/reports/")).toBe(true);
    expect(hrefs?.has("/onboarding/")).toBe(true);
    expect(hrefs?.has("/ai-studio/")).toBe(true);
    expect(hrefs?.has("/marketplace/")).toBe(true);
  });

  it("parses saved profiles defensively", () => {
    expect(parseProfile("not json")).toBeNull();
    const parsed = parseProfile(JSON.stringify({
      country: "saudi", sector: "clinic", size: "medium", branches: 2, employees: 9,
      modules: ["appointments", "bogus"], savedAt: "x"
    }));
    expect(parsed?.modules).toEqual(["appointments"]);
    expect(parsed?.branches).toBe(2);
  });
});
