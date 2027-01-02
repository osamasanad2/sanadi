import { describe, expect, it } from "vitest";
import { demoInvoices } from "@/data/demo";
import {
  canTransitionInvoice,
  cashflowNet,
  cashflowWeeks,
  closeProgress,
  complianceItems,
  findDuplicateInvoices,
  healthBand,
  mappingMemoryKey,
  sortCompliance,
  suggestColumnMapping
} from "./insights";

describe("platform wave insights", () => {
  it("sorts compliance by priority then due date", () => {
    const sorted = sortCompliance(complianceItems);
    expect(sorted[0].priority).toBe("critical");
    expect(sorted.at(-1)?.priority).toBe("low");
  });

  it("bands health scores", () => {
    expect(healthBand(92)).toBe("healthy");
    expect(healthBand(79)).toBe("watch");
    expect(healthBand(58)).toBe("risk");
  });

  it("computes synthetic cashflow net", () => {
    expect(cashflowNet(cashflowWeeks)).toBe(57100);
  });

  it("detects duplicate invoice groups", () => {
    const duplicate = { ...demoInvoices[0], id: "i-duplicate" };
    expect(findDuplicateInvoices([...demoInvoices, duplicate])).toEqual([[demoInvoices[0].id, "i-duplicate"]]);
  });

  it("computes close progress from known items only", () => {
    expect(closeProgress(["invoices", "reports", "unknown"])).toBe(33);
  });

  it("enforces local invoice transitions", () => {
    expect(canTransitionInvoice("draft", "validating")).toBe(true);
    expect(canTransitionInvoice("cleared", "draft")).toBe(false);
    expect(canTransitionInvoice("failed", "validating")).toBe(true);
  });

  it("suggests Arabic and English Excel mappings", () => {
    expect(suggestColumnMapping(["رقم الفاتورة", "العميل", "التاريخ", "الإجمالي", "الضريبة"], ["invoiceNumber", "client", "invoiceDate", "amount", "tax"]))
      .toEqual({ invoiceNumber: "رقم الفاتورة", client: "العميل", invoiceDate: "التاريخ", amount: "الإجمالي", tax: "الضريبة" });
    expect(suggestColumnMapping(["Invoice No", "Customer", "Date", "Total", "VAT"], ["invoiceNumber", "client", "invoiceDate", "amount", "tax"]).amount).toBe("Total");
  });

  it("scopes remembered mappings by client and header signature", () => {
    expect(mappingMemoryKey("c-1001", [" Amount ", "Tax"])).toBe("sandi-import-mapping:c-1001:amount|tax");
    expect(mappingMemoryKey("c-1002", ["Amount", "Tax"])).not.toBe(mappingMemoryKey("c-1001", ["Amount", "Tax"]));
  });
});
