"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { normalizeInvoice, type Invoice } from "@/lib/invoice";

const SORT_OPTIONS = [
  { value: "CREATED_DATE", label: "Created date" },
  { value: "INVOICE_DATE", label: "Invoice date" },
  { value: "DUE_DATE", label: "Due date" },
] as const;

export default function Home() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pageNum, setPageNum] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState<string>("CREATED_DATE");
  const [ordering, setOrdering] = useState<"ASCENDING" | "DESCENDING">(
    "DESCENDING",
  );

  const [debouncedKeyword, setDebouncedKeyword] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKeyword(keyword), 500);
    return () => clearTimeout(timer);
  }, [keyword]);

  useEffect(() => {
    const fetchInvoices = async () => {
      setLoading(true);
      setError(null);

      try {
        const query = new URLSearchParams({
          pageNum: pageNum.toString(),
          pageSize: pageSize.toString(),
          sortBy,
          ordering,
        });

        if (debouncedKeyword) query.append("keyword", debouncedKeyword);
        if (statusFilter) query.append("status", statusFilter);

        const res = await fetch(`/api/invoices?${query.toString()}`);

        if (res.status === 401) {
          router.push("/login");
          return;
        }

        if (!res.ok) {
          throw new Error("Failed to load invoices");
        }

        const data = await res.json();
        const rawInvoices = Array.isArray(data?.data) ? data.data : [];
        setInvoices(rawInvoices.map(normalizeInvoice));
      } catch (error) {
        if (error instanceof Error) {
          setError(error.message);
        } else {
          setError(String(error) || "An unexpected error occurred");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchInvoices();
  }, [
    pageNum,
    debouncedKeyword,
    statusFilter,
    router,
    pageSize,
    sortBy,
    ordering,
  ]);

  return (
    <div className="min-h-screen bg-gray-900 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
          <h1 className="text-2xl font-bold text-gray-100">Invoices</h1>
          <button
            onClick={() => router.push("/invoices/create")}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-500"
          >
            + New Invoice
          </button>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap gap-4 mb-6 bg-gray-800 p-4 rounded-lg shadow-sm">
          <input
            type="text"
            placeholder="Search by invoice number (e.g. INV...)"
            className="border border-gray-600 bg-gray-900 text-gray-100 placeholder-gray-500 rounded-md px-4 py-2 flex-1 min-w-45 focus:ring-blue-500 focus:border-blue-500"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPageNum(1);
            }}
          />
          <select
            className="border border-gray-600 bg-gray-900 text-gray-100 rounded-md px-4 py-2 focus:ring-blue-500"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPageNum(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="Paid">Paid</option>
            <option value="Due">Due</option>
          </select>
          <select
            className="border border-gray-600 bg-gray-900 text-gray-100 rounded-md px-4 py-2 focus:ring-blue-500"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPageNum(1);
            }}
            aria-label="Sort by"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                Sort: {option.label}
              </option>
            ))}
          </select>
          <select
            className="border border-gray-600 bg-gray-900 text-gray-100 rounded-md px-4 py-2 focus:ring-blue-500"
            value={ordering}
            onChange={(e) => {
              setOrdering(e.target.value as "ASCENDING" | "DESCENDING");
              setPageNum(1);
            }}
            aria-label="Sort order"
          >
            <option value="DESCENDING">Descending</option>
            <option value="ASCENDING">Ascending</option>
          </select>
          <select
            className="border border-gray-600 bg-gray-900 text-gray-100 rounded-md px-4 py-2 focus:ring-blue-500"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPageNum(1);
            }}
            aria-label="Rows per page"
          >
            {[10, 20, 50].map((size) => (
              <option key={size} value={size}>
                {size} / page
              </option>
            ))}
          </select>
        </div>

        {/* Data table */}
        <div className="bg-gray-800 rounded-lg shadow overflow-x-auto">
          {error && (
            <div className="p-4 text-red-400 bg-red-900/40">{error}</div>
          )}

          <table className="min-w-full divide-y divide-gray-700">
            <thead className="bg-gray-900/60">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                  Invoice #
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                  Created
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                  Due
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                  Currency
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-gray-800 divide-y divide-gray-700">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-4 text-center text-gray-400"
                  >
                    Loading...
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-4 text-center text-gray-400"
                  >
                    No invoices found
                  </td>
                </tr>
              ) : (
                invoices.map((inv, index) => (
                  <tr
                    key={inv.invoiceId || inv.invoiceNumber || index}
                    className="hover:bg-gray-700 cursor-pointer"
                    onClick={() =>
                      router.push(
                        `/invoices/${encodeURIComponent(inv.invoiceNumber)}`,
                      )
                    }
                  >
                    <td className="px-6 py-4 font-medium text-blue-400">
                      <Link
                        href={`/invoices/${encodeURIComponent(inv.invoiceNumber)}`}
                        className="hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {inv.invoiceNumber}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-gray-200">
                      {inv.invoiceDate}
                    </td>
                    <td className="px-6 py-4 text-gray-200">{inv.dueDate}</td>
                    <td className="px-6 py-4 text-gray-200">{inv.currency}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${
                          inv.status === "Paid"
                            ? "bg-green-900/60 text-green-300"
                            : "bg-yellow-900/60 text-yellow-300"
                        }`}
                      >
                        {inv.status || "N/A"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Basic pagination */}
        <div className="flex justify-between items-center mt-6">
          <button
            disabled={pageNum === 1}
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
            className="px-4 py-2 border border-gray-600 rounded-md bg-gray-800 text-gray-100 disabled:opacity-50 hover:bg-gray-700"
          >
            Previous
          </button>
          <span className="text-gray-400">Page {pageNum}</span>
          <button
            disabled={invoices.length < pageSize}
            onClick={() => setPageNum((p) => p + 1)}
            className="px-4 py-2 border border-gray-600 rounded-md bg-gray-800 text-gray-100 disabled:opacity-50 hover:bg-gray-700"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
