import { describe, it, expect } from "vitest";
import {
  loginSchema,
  invoicesQuerySchema,
  createInvoicePayloadSchema,
  invoiceFormSchema,
} from "@/lib/schemas";

describe("loginSchema", () => {
  it("accepts valid username/password", () => {
    const result = loginSchema.safeParse({
      username: "94756921275",
      password: "Password@12345",
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty username", () => {
    const result = loginSchema.safeParse({ username: "", password: "x" });
    expect(result.success).toBe(false);
  });

  it("rejects missing password", () => {
    const result = loginSchema.safeParse({ username: "user" });
    expect(result.success).toBe(false);
  });
});

describe("invoicesQuerySchema", () => {
  it("applies defaults when only optional params are given", () => {
    const result = invoicesQuerySchema.parse({});
    expect(result).toEqual({
      pageNum: 1,
      pageSize: 10,
      sortBy: "CREATED_DATE",
      ordering: "DESCENDING",
    });
  });

  it("coerces string query params to numbers", () => {
    const result = invoicesQuerySchema.parse({
      pageNum: "3",
      pageSize: "25",
    });
    expect(result.pageNum).toBe(3);
    expect(result.pageSize).toBe(25);
  });

  it("rejects an invalid sortBy value", () => {
    const result = invoicesQuerySchema.safeParse({ sortBy: "NOT_A_FIELD" });
    expect(result.success).toBe(false);
  });

  it("rejects pageSize above the max", () => {
    const result = invoicesQuerySchema.safeParse({ pageSize: "1000" });
    expect(result.success).toBe(false);
  });
});

describe("invoiceFormSchema", () => {
  const baseInput = {
    firstName: "Nguyen",
    lastName: "Dung",
    email: "nguyen@101digital.io",
    currency: "GBP" as const,
    invoiceDate: "2026-07-01",
    dueDate: "2026-07-08",
    itemName: "Honda Motor",
    quantity: 1,
    rate: 1000,
  };

  it("accepts a fully valid invoice form", () => {
    expect(invoiceFormSchema.safeParse(baseInput).success).toBe(true);
  });

  it("rejects an invalid email", () => {
    const result = invoiceFormSchema.safeParse({
      ...baseInput,
      email: "not-an-email",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a non-positive rate", () => {
    const result = invoiceFormSchema.safeParse({ ...baseInput, rate: 0 });
    expect(result.success).toBe(false);
  });

  it("rejects a non-positive quantity", () => {
    const result = invoiceFormSchema.safeParse({ ...baseInput, quantity: -1 });
    expect(result.success).toBe(false);
  });

  it("rejects when dueDate is before invoiceDate", () => {
    const result = invoiceFormSchema.safeParse({
      ...baseInput,
      invoiceDate: "2026-07-08",
      dueDate: "2026-07-01",
    });
    expect(result.success).toBe(false);
  });
});

describe("createInvoicePayloadSchema", () => {
  const validInvoice = {
    bankAccount: {
      bankId: "",
      sortCode: "09-01-01",
      accountNumber: "12345678",
      accountName: "John Terry",
    },
    customer: {
      firstName: "Nguyen",
      lastName: "Dung",
      contact: { email: "nguyen@101digital.io", mobileNumber: "+6597594971" },
      addresses: [
        {
          premise: "CT11",
          countryCode: "VN",
          postcode: "1000",
          county: "hoangmai",
          city: "hanoi",
          addressType: "BILLING",
        },
      ],
    },
    invoiceReference: "#123456",
    invoiceNumber: "INV123456701",
    currency: "GBP",
    invoiceDate: "2021-05-27",
    dueDate: "2021-06-04",
    items: [
      {
        itemReference: "itemRef",
        description: "Honda RC150",
        quantity: 1,
        rate: 1000,
        itemName: "Honda Motor",
        itemUOM: "KG",
      },
    ],
  };

  it("accepts a valid single-invoice payload", () => {
    const result = createInvoicePayloadSchema.safeParse({
      invoices: [validInvoice],
    });
    expect(result.success).toBe(true);
  });

  it("rejects an invoice with zero line items", () => {
    const result = createInvoicePayloadSchema.safeParse({
      invoices: [{ ...validInvoice, items: [] }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invoice with more than one line item", () => {
    const result = createInvoicePayloadSchema.safeParse({
      invoices: [
        { ...validInvoice, items: [validInvoice.items[0], validInvoice.items[0]] },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a malformed date", () => {
    const result = createInvoicePayloadSchema.safeParse({
      invoices: [{ ...validInvoice, invoiceDate: "27-05-2021" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an empty invoices array", () => {
    const result = createInvoicePayloadSchema.safeParse({ invoices: [] });
    expect(result.success).toBe(false);
  });
});
