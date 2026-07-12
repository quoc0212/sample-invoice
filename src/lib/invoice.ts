export interface Invoice {
  invoiceId: string;
  invoiceNumber: string;
  invoiceReference: string;
  invoiceDate: string;
  dueDate: string;
  currency: string;
  status: string;
  description: string;
  customerName: string;
  customerEmail: string;
  itemName: string;
  quantity: string;
  rate: string;
}

export type ApiValue =
  | string
  | number
  | null
  | undefined
  | { key?: unknown; value?: unknown };

export const toDisplayString = (input: ApiValue): string => {
  if (typeof input === "string") return input;
  if (typeof input === "number") return String(input);
  if (!input) return "";
  if (typeof input === "object") {
    const value = input.value;
    const key = input.key;
    if (typeof value === "string" || typeof value === "number") {
      return String(value);
    }
    if (typeof key === "string" || typeof key === "number") {
      return String(key);
    }
  }
  return "";
};

type RawRecord = Record<string, unknown>;

const asRecord = (input: unknown): RawRecord =>
  input && typeof input === "object" ? (input as RawRecord) : {};

/**
 * The invoice-service returns `status` as an array of flags, e.g.
 * `[{ "key": "Paid", "value": true }, { "key": "Due", "value": false }]`,
 * rather than a single string. Pick the entry that is currently active
 * (`value === true`), falling back to the first entry's key if none is
 * explicitly flagged.
 */
const getStatusLabel = (status: unknown): string => {
  if (Array.isArray(status)) {
    const active = status.find(
      (entry) =>
        entry &&
        typeof entry === "object" &&
        (entry as RawRecord).value === true,
    ) as RawRecord | undefined;

    const key = active?.key ?? (status[0] as RawRecord | undefined)?.key;
    return toDisplayString(key as ApiValue);
  }

  return toDisplayString(status as ApiValue);
};

export const normalizeInvoice = (raw: unknown): Invoice => {
  const invoice = asRecord(raw);
  const customer = asRecord(invoice.customer);
  const contact = asRecord(customer.contact);
  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const firstItem = asRecord(items[0]);

  return {
    invoiceId: toDisplayString(invoice.invoiceId as ApiValue),
    invoiceNumber: toDisplayString(invoice.invoiceNumber as ApiValue),
    invoiceReference: toDisplayString(invoice.invoiceReference as ApiValue),
    invoiceDate: toDisplayString(invoice.invoiceDate as ApiValue),
    dueDate: toDisplayString(invoice.dueDate as ApiValue),
    currency: toDisplayString(invoice.currency as ApiValue),
    status: getStatusLabel(invoice.status),
    description: toDisplayString(invoice.description as ApiValue),
    customerName: [
      toDisplayString(customer.firstName as ApiValue),
      toDisplayString(customer.lastName as ApiValue),
    ]
      .filter(Boolean)
      .join(" ") || toDisplayString(customer.name as ApiValue),
    customerEmail: toDisplayString(contact.email as ApiValue),
    itemName: toDisplayString(firstItem.itemName as ApiValue),
    quantity: toDisplayString(firstItem.quantity as ApiValue),
    rate: toDisplayString(firstItem.rate as ApiValue),
  };
};

