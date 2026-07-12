"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { normalizeInvoice, type Invoice } from "@/lib/invoice";

export default function InvoiceDetailPage() {
  const router = useRouter();
  const params = useParams<{ invoiceNumber: string }>();
  const invoiceNumber = decodeURIComponent(params.invoiceNumber ?? "");

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!invoiceNumber) return;

    const fetchInvoice = async () => {
      setLoading(true);
      setError(null);

      try {
        const query = new URLSearchParams({
          keyword: invoiceNumber,
          pageNum: "1",
          pageSize: "10",
          sortBy: "CREATED_DATE",
          ordering: "DESCENDING",
        });

        const res = await fetch(`/api/invoices?${query.toString()}`);

        if (res.status === 401) {
          router.push("/login");
          return;
        }

        if (!res.ok) {
          throw new Error("Failed to load invoice data");
        }

        const data = await res.json();
        const rawInvoices = Array.isArray(data?.data) ? data.data : [];
        const normalized = rawInvoices.map(normalizeInvoice);
        const match =
          normalized.find(
            (item: Invoice) => item.invoiceNumber === invoiceNumber,
          ) ??
          normalized[0] ??
          null;

        if (!match) {
          setError("Invoice not found");
        }
        setInvoice(match);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "An unexpected error occurred",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchInvoice();
  }, [invoiceNumber, router]);

  return (
    <div className="min-h-screen bg-gray-900 p-4 sm:p-8">
      <div className="max-w-2xl mx-auto bg-gray-800 rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-100">Invoice Details</h1>
          <button
            onClick={() => router.push("/")}
            className="text-gray-400 hover:text-gray-200"
          >
            Back
          </button>
        </div>

        {loading ? (
          <p className="text-gray-400">Loading...</p>
        ) : error ? (
          <div className="p-4 rounded-md bg-red-900/40 text-red-300">
            {error}
          </div>
        ) : invoice ? (
          <dl className="divide-y divide-gray-700">
            <DetailRow label="Invoice Number" value={invoice.invoiceNumber} />
            <DetailRow label="Reference" value={invoice.invoiceReference} />
            <DetailRow label="Status" value={invoice.status || "N/A"} />
            <DetailRow label="Invoice Date" value={invoice.invoiceDate} />
            <DetailRow label="Due Date" value={invoice.dueDate} />
            <DetailRow label="Currency" value={invoice.currency} />
            <DetailRow label="Customer" value={invoice.customerName} />
            <DetailRow label="Customer Email" value={invoice.customerEmail} />
            <DetailRow label="Item / Service" value={invoice.itemName} />
            <DetailRow label="Quantity" value={invoice.quantity} />
            <DetailRow label="Rate" value={invoice.rate} />
            <DetailRow label="Description" value={invoice.description} />
          </dl>
        ) : null}
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-3 grid grid-cols-3 gap-4">
      <dt className="text-sm font-medium text-gray-400">{label}</dt>
      <dd className="text-sm text-gray-100 col-span-2 wrap-break-word">
        {value || "-"}
      </dd>
    </div>
  );
}
