import { describe, it, expect } from "vitest";
import { normalizeInvoice, toDisplayString } from "@/lib/invoice";

describe("toDisplayString", () => {
  it("passes through strings", () => {
    expect(toDisplayString("Paid")).toBe("Paid");
  });

  it("stringifies numbers", () => {
    expect(toDisplayString(42)).toBe("42");
  });

  it("returns empty string for null/undefined", () => {
    expect(toDisplayString(null)).toBe("");
    expect(toDisplayString(undefined)).toBe("");
  });

  it("extracts value from a { key, value } object", () => {
    expect(toDisplayString({ key: "status", value: "Paid" })).toBe("Paid");
  });

  it("falls back to key when value is missing", () => {
    expect(toDisplayString({ key: "Pending" })).toBe("Pending");
  });
});

describe("normalizeInvoice", () => {
  it("extracts top-level and nested fields from a full API invoice", () => {
    const raw = {
      invoiceId: "abc-123",
      invoiceNumber: "INV123456701",
      invoiceReference: "#123456",
      invoiceDate: "2021-05-27",
      dueDate: "2021-06-04",
      currency: "GBP",
      status: "Paid",
      description: "Invoice is issued to Akila Jayasinghe",
      customer: {
        firstName: "Nguyen",
        lastName: "Dung",
        contact: { email: "nguyendung2@101digital.io" },
      },
      items: [
        {
          itemName: "Honda Motor",
          quantity: 1,
          rate: 1000,
        },
      ],
    };

    const result = normalizeInvoice(raw);

    expect(result).toEqual({
      invoiceId: "abc-123",
      invoiceNumber: "INV123456701",
      invoiceReference: "#123456",
      invoiceDate: "2021-05-27",
      dueDate: "2021-06-04",
      currency: "GBP",
      status: "Paid",
      description: "Invoice is issued to Akila Jayasinghe",
      customerName: "Nguyen Dung",
      customerEmail: "nguyendung2@101digital.io",
      itemName: "Honda Motor",
      quantity: "1",
      rate: "1000",
    });
  });

  it("returns empty strings for missing/malformed input instead of throwing", () => {
    expect(() => normalizeInvoice(null)).not.toThrow();
    expect(() => normalizeInvoice(undefined)).not.toThrow();
    expect(() => normalizeInvoice("not-an-object")).not.toThrow();

    const result = normalizeInvoice({});
    expect(result.invoiceNumber).toBe("");
    expect(result.customerName).toBe("");
    expect(result.itemName).toBe("");
  });

  it("handles a customer with only a first name", () => {
    const result = normalizeInvoice({
      customer: { firstName: "Nguyen" },
    });
    expect(result.customerName).toBe("Nguyen");
  });

  it("falls back to a single 'name' field when firstName/lastName are absent", () => {
    const result = normalizeInvoice({
      customer: { name: "test2845edited" },
    });
    expect(result.customerName).toBe("test2845edited");
  });

  it("extracts the active status from the real API's status array shape", () => {
    const result = normalizeInvoice({
      status: [{ key: "Paid", value: true }],
    });
    expect(result.status).toBe("Paid");
  });

  it("picks the flag whose value is true when multiple status entries exist", () => {
    const result = normalizeInvoice({
      status: [
        { key: "Due", value: false },
        { key: "Paid", value: true },
      ],
    });
    expect(result.status).toBe("Paid");
  });

  it("falls back to the first status entry's key when none is flagged true", () => {
    const result = normalizeInvoice({
      status: [{ key: "Due", value: false }],
    });
    expect(result.status).toBe("Due");
  });

  it("returns an empty string for an empty status array", () => {
    const result = normalizeInvoice({ status: [] });
    expect(result.status).toBe("");
  });

  it("still supports a plain string status", () => {
    const result = normalizeInvoice({ status: "Paid" });
    expect(result.status).toBe("Paid");
  });
});
