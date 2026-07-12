import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

const CURRENCY_OPTIONS = ["GBP", "USD", "EUR", "SGD", "VND"] as const;

export const invoiceFormSchema = z
  .object({
    firstName: z.string().trim().min(1, "Please enter the customer's first name"),
    lastName: z.string().trim().min(1, "Please enter the customer's last name"),
    email: z.string().trim().email("Invalid email format"),
    currency: z.enum(CURRENCY_OPTIONS),
    invoiceDate: z.string().min(1, "Please select an invoice date"),
    dueDate: z.string().min(1, "Please select a due date"),
    description: z.string().trim().max(500).optional(),
    itemName: z.string().trim().min(1, "Please enter the item/service name"),
    quantity: z
      .number({ message: "Please enter a valid quantity" })
      .positive("Quantity must be greater than 0"),
    rate: z
      .number({ message: "Please enter a valid number" })
      .positive("Rate must be greater than 0"),
  })
  .refine((data) => new Date(data.dueDate) >= new Date(data.invoiceDate), {
    message: "Due date must be on or after the invoice date",
    path: ["dueDate"],
  });

export type InvoiceFormValues = z.infer<typeof invoiceFormSchema>;
export const CURRENCIES = CURRENCY_OPTIONS;


export const invoicesQuerySchema = z.object({
  pageNum: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  sortBy: z.enum(["CREATED_DATE", "INVOICE_DATE", "DUE_DATE"]).default("CREATED_DATE"),
  ordering: z.enum(["ASCENDING", "DESCENDING"]).default("DESCENDING"),
  keyword: z.string().trim().max(100).optional(),
  status: z.string().trim().max(50).optional(),
});

export type InvoicesQueryInput = z.infer<typeof invoicesQuerySchema>;

const addressSchema = z.object({
  premise: z.string().min(1),
  countryCode: z.string().min(2).max(2),
  postcode: z.string().min(1),
  county: z.string().min(1),
  city: z.string().min(1),
  addressType: z.string().min(1),
});

const bankAccountSchema = z.object({
  bankId: z.string().optional().default(""),
  sortCode: z.string().min(1),
  accountNumber: z.string().min(1),
  accountName: z.string().min(1),
});

const customFieldSchema = z.object({
  key: z.string(),
  value: z.union([z.string(), z.number()]),
});

const extensionSchema = z.object({
  addDeduct: z.enum(["ADD", "DEDUCT"]),
  value: z.number(),
  type: z.enum(["PERCENTAGE", "FIXED_VALUE"]),
  name: z.string(),
});

const invoiceItemSchema = z.object({
  itemReference: z.string().min(1),
  description: z.string().min(1),
  quantity: z.number().positive(),
  rate: z.number().positive(),
  itemName: z.string().min(1),
  itemUOM: z.string().min(1),
  customFields: z.array(customFieldSchema).optional().default([]),
  extensions: z.array(extensionSchema).optional().default([]),
});

const invoiceSchema = z.object({
  bankAccount: bankAccountSchema,
  customer: z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    contact: z.object({
      email: z.string().email(),
      mobileNumber: z.string().min(1),
    }),
    addresses: z.array(addressSchema).min(1),
  }),
  documents: z
    .array(
      z.object({
        documentId: z.string(),
        documentName: z.string(),
        documentUrl: z.string(),
      }),
    )
    .optional()
    .default([]),
  invoiceReference: z.string().min(1),
  invoiceNumber: z.string().min(1),
  currency: z.string().length(3),
  invoiceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD"),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD"),
  description: z.string().optional().default(""),
  customFields: z.array(customFieldSchema).optional().default([]),
  extensions: z.array(extensionSchema).optional().default([]),
  // Requirement: each invoice must contain a single line item only.
  items: z.array(invoiceItemSchema).length(1, "Exactly one line item is required"),
});

export const createInvoicePayloadSchema = z.object({
  invoices: z.array(invoiceSchema).min(1),
});

export type CreateInvoicePayloadInput = z.infer<typeof createInvoicePayloadSchema>;
