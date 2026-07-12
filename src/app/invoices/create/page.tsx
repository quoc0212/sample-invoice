"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  invoiceFormSchema,
  CURRENCIES,
  type InvoiceFormValues,
} from "@/lib/schemas";

const generateDefaults = () => {
  const now = new Date();
  const dueDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const toDateInput = (d: Date) => d.toISOString().split("T")[0];

  return {
    invoiceDate: toDateInput(now),
    dueDate: toDateInput(dueDate),
  };
};

const generateInvoiceIdentifiers = () => {
  const timestamp = Date.now();
  return {
    invoiceReference: `#${timestamp}`,
    invoiceNumber: `INV${timestamp}`,
  };
};

export default function CreateInvoicePage() {
  const router = useRouter();
  const [submitStatus, setSubmitStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const { invoiceDate: defaultInvoiceDate, dueDate: defaultDueDate } =
    generateDefaults();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      currency: "GBP",
      invoiceDate: defaultInvoiceDate,
      dueDate: defaultDueDate,
    },
  });

  // 2. Handle form submit logic
  const onSubmit: SubmitHandler<InvoiceFormValues> = async (data) => {
    setSubmitStatus(null);

    const { invoiceReference, invoiceNumber } = generateInvoiceIdentifiers();

    // Build the full payload matching 101 Digital's required structure
    // Ensure the "items" array contains exactly one element
    const payload = {
      invoices: [
        {
          bankAccount: {
            bankId: "",
            sortCode: "09-01-01",
            accountNumber: "12345678",
            accountName: "John Terry",
          },
          customer: {
            firstName: data.firstName,
            lastName: data.lastName,
            contact: {
              email: data.email,
              mobileNumber: "+6597594971",
            },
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
          documents: [
            {
              documentId: "96ea7d60-89ed-4c3b-811c-d2c61f5feab2",
              documentName: "Bill",
              documentUrl: "http://url.com/#123",
            },
          ],
          invoiceReference,
          invoiceNumber,
          currency: data.currency,
          invoiceDate: data.invoiceDate,
          dueDate: data.dueDate,
          description:
            data.description ||
            `Invoice is issued to ${data.firstName} ${data.lastName}`,
          customFields: [{ key: "invoiceCustomField", value: "value" }],
          extensions: [
            { addDeduct: "ADD", value: 10, type: "PERCENTAGE", name: "tax" },
          ],
          // Assessment rule: exactly one line item
          items: [
            {
              itemReference: "itemRef",
              description: data.itemName,
              quantity: data.quantity,
              rate: data.rate,
              itemName: data.itemName,
              itemUOM: "KG",
              customFields: [
                { key: "taxiationAndDiscounts_Name", value: "VAT" },
              ],
              extensions: [],
            },
          ],
        },
      ],
    };

    try {
      const res = await fetch("/api/invoices/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      if (!res.ok) {
        throw new Error("Failed to create the invoice");
      }

      // Show success message
      setSubmitStatus({
        type: "success",
        message:
          "Invoice created successfully! Redirecting to the home page...",
      });

      // Redirect to home page after 2 seconds
      setTimeout(() => {
        router.push("/");
      }, 2000);
    } catch (err) {
      if (err instanceof Error) {
        setSubmitStatus({ type: "error", message: err.message });
      } else {
        setSubmitStatus({
          type: "error",
          message: "An unexpected error occurred",
        });
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 p-4 sm:p-8">
      <div className="max-w-2xl mx-auto bg-gray-800 rounded-lg shadow p-4 sm:p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-100">
            Create New Invoice
          </h1>
          <button
            onClick={() => router.push("/")}
            className="text-gray-400 hover:text-gray-200"
          >
            Back
          </button>
        </div>

        {submitStatus && (
          <div
            className={`p-4 mb-6 rounded-md ${submitStatus.type === "success" ? "bg-green-900/40 text-green-300" : "bg-red-900/40 text-red-300"}`}
          >
            {submitStatus.message}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300">
                Last Name
              </label>
              <input
                type="text"
                {...register("lastName")}
                className="mt-1 block w-full px-3 py-2 border border-gray-600 bg-gray-900 text-gray-100 rounded-md shadow-sm focus:outline-none focus:ring-blue-500"
              />
              {errors.lastName && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.lastName.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300">
                First Name
              </label>
              <input
                type="text"
                {...register("firstName")}
                className="mt-1 block w-full px-3 py-2 border border-gray-600 bg-gray-900 text-gray-100 rounded-md shadow-sm focus:outline-none focus:ring-blue-500"
              />
              {errors.firstName && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.firstName.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300">
              Customer Email
            </label>
            <input
              type="email"
              {...register("email")}
              className="mt-1 block w-full px-3 py-2 border border-gray-600 bg-gray-900 text-gray-100 rounded-md shadow-sm focus:outline-none focus:ring-blue-500"
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-400">
                {errors.email.message}
              </p>
            )}
          </div>

          <hr className="my-4 border-gray-700" />
          <h3 className="text-lg font-medium text-gray-100">Invoice Details</h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300">
                Currency
              </label>
              <select
                {...register("currency")}
                className="mt-1 block w-full px-3 py-2 border border-gray-600 bg-gray-900 text-gray-100 rounded-md shadow-sm focus:outline-none focus:ring-blue-500"
              >
                {CURRENCIES.map((currency) => (
                  <option key={currency} value={currency}>
                    {currency}
                  </option>
                ))}
              </select>
              {errors.currency && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.currency.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300">
                Invoice Date
              </label>
              <input
                type="date"
                {...register("invoiceDate")}
                className="mt-1 block w-full px-3 py-2 border border-gray-600 bg-gray-900 text-gray-100 rounded-md shadow-sm focus:outline-none focus:ring-blue-500"
              />
              {errors.invoiceDate && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.invoiceDate.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300">
                Due Date
              </label>
              <input
                type="date"
                {...register("dueDate")}
                className="mt-1 block w-full px-3 py-2 border border-gray-600 bg-gray-900 text-gray-100 rounded-md shadow-sm focus:outline-none focus:ring-blue-500"
              />
              {errors.dueDate && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.dueDate.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300">
              Description (optional)
            </label>
            <textarea
              {...register("description")}
              rows={2}
              className="mt-1 block w-full px-3 py-2 border border-gray-600 bg-gray-900 text-gray-100 rounded-md shadow-sm focus:outline-none focus:ring-blue-500"
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-400">
                {errors.description.message}
              </p>
            )}
          </div>

          <hr className="my-4 border-gray-700" />
          <h3 className="text-lg font-medium text-gray-100">
            Item Details (limited to 1 line item)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label className="block text-sm font-medium text-gray-300">
                Item / Service Name
              </label>
              <input
                type="text"
                {...register("itemName")}
                className="mt-1 block w-full px-3 py-2 border border-gray-600 bg-gray-900 text-gray-100 rounded-md shadow-sm focus:outline-none focus:ring-blue-500"
              />
              {errors.itemName && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.itemName.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300">
                Quantity
              </label>
              <input
                type="number"
                step="1"
                {...register("quantity", { valueAsNumber: true })}
                className="mt-1 block w-full px-3 py-2 border border-gray-600 bg-gray-900 text-gray-100 rounded-md shadow-sm focus:outline-none focus:ring-blue-500"
              />
              {errors.quantity && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.quantity.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300">
                Rate
              </label>
              <input
                type="number"
                {...register("rate", { valueAsNumber: true })}
                className="mt-1 block w-full px-3 py-2 border border-gray-600 bg-gray-900 text-gray-100 rounded-md shadow-sm focus:outline-none focus:ring-blue-500"
              />
              {errors.rate && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.rate.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="submit"
              disabled={isSubmitting || submitStatus?.type === "success"}
              className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-gray-800 disabled:opacity-50"
            >
              {isSubmitting ? "Processing..." : "Create Invoice"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
