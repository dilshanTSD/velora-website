"use client";

import { useEffect, useState } from "react";

type Product = {
  id: string;
  name: string;
};

type InvitationItem = {
  product_id: string | null;
  product_name: string;
  product_variant: string;
};

type CreatedInvitation = {
  customer_name: string;
  order_reference: string | null;
  expires_at: string;
};

type Props = {
  products: Product[];
};

export default function InvitationForm({ products }: Props) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [orderReference, setOrderReference] = useState("");

  const [items, setItems] = useState<InvitationItem[]>([
    {
      product_id: null,
      product_name: "",
      product_variant: "",
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reviewUrl, setReviewUrl] = useState("");
  const [createdInvitation, setCreatedInvitation] =
    useState<CreatedInvitation | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [reviewUrl]);

  function updateItem(
    index: number,
    field: keyof InvitationItem,
    value: string | null,
  ) {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  function addItem() {
    if (items.length >= 20) return;

    setItems((current) => [
      ...current,
      {
        product_id: null,
        product_name: "",
        product_variant: "",
      },
    ]);
  }

  function removeItem(index: number) {
    if (items.length === 1) return;

    setItems((current) =>
      current.filter((_, itemIndex) => itemIndex !== index),
    );
  }

  function handleProductSelect(index: number, productId: string) {
    if (!productId) {
      setItems((current) =>
        current.map((item, itemIndex) =>
          itemIndex === index
            ? {
                ...item,
                product_id: null,
                product_name: "",
              }
            : item,
        ),
      );
      return;
    }

    const selectedProduct = products.find(
      (product) => product.id === productId,
    );

    if (!selectedProduct) return;

    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              product_id: selectedProduct.id,
              product_name: selectedProduct.name,
            }
          : item,
      ),
    );
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(reviewUrl);
      setCopied(true);
    } catch {
      setError("Unable to copy the link. Please copy it manually.");
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setReviewUrl("");
    setCreatedInvitation(null);
    setCopied(false);

    if (!customerName.trim() || !customerPhone.trim()) {
      setError("Please enter the customer name and phone number.");
      return;
    }

    if (items.some((item) => !item.product_name.trim())) {
      setError("Please select or enter a product for every item.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          order_reference: orderReference.trim() || null,
          items: items.map((item) => ({
            product_id: item.product_id,
            product_name: item.product_name.trim(),
            product_variant: item.product_variant.trim() || null,
          })),
        }),
      });

      const result: unknown = await response.json();

      if (!result || typeof result !== "object") {
        throw new Error("Invalid server response.");
      }

      const data = result as {
        error?: string;
        review_url?: string;
        invitation?: CreatedInvitation;
      };

      if (!response.ok) {
        throw new Error(data.error || "Unable to create invitation.");
      }

      if (!data.review_url || !data.invitation) {
        throw new Error("Invitation was created but link was not returned.");
      }

      setReviewUrl(data.review_url);
      setCreatedInvitation(data.invitation);

      setCustomerName("");
      setCustomerPhone("");
      setOrderReference("");
      setItems([
        {
          product_id: null,
          product_name: "",
          product_variant: "",
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-[#eadfd9] bg-white shadow-sm">
      <div className="border-b border-[#f0e7e2] px-5 py-5 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#b58b78]">
          Customer Experience
        </p>

        <h2 className="mt-2 font-serif text-xl text-[#59433f]">
          Create Review Invitation
        </h2>

        <p className="mt-2 text-sm text-[#947d72]">
          Generate a personalised review link for your customer.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-[#59433f]">
              Customer Name *
            </label>

            <input
              required
              maxLength={150}
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Enter customer name"
              className="min-h-12 w-full rounded-xl border border-[#eadfd9] bg-[#fffdfb] px-4 text-sm outline-none focus:border-[#c58b9c]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[#59433f]">
              Phone Number *
            </label>

            <input
              required
              maxLength={30}
              value={customerPhone}
              onChange={(event) => setCustomerPhone(event.target.value)}
              placeholder="+94 7X XXX XXXX"
              className="min-h-12 w-full rounded-xl border border-[#eadfd9] bg-[#fffdfb] px-4 text-sm outline-none focus:border-[#c58b9c]"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-[#59433f]">
            Order Reference
            <span className="ml-2 text-xs font-normal text-[#a28d83]">
              Optional
            </span>
          </label>

          <input
            maxLength={100}
            value={orderReference}
            onChange={(event) => setOrderReference(event.target.value)}
            placeholder="e.g. VL-ORD-001"
            className="min-h-12 w-full rounded-xl border border-[#eadfd9] bg-[#fffdfb] px-4 text-sm outline-none focus:border-[#c58b9c]"
          />
        </div>

        <div className="border-t border-[#f0e7e2] pt-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-lg text-[#59433f]">
                Ordered Products
              </h3>

              <p className="mt-1 text-xs text-[#a28d83]">
                Add the products included in the customer&apos;s order.
              </p>
            </div>

            <span className="rounded-full bg-[#faf1f3] px-3 py-1 text-xs font-semibold text-[#a45f78]">
              {items.length}/20
            </span>
          </div>

          <div className="space-y-4">
            {items.map((item, index) => (
              <div
                key={index}
                className="rounded-xl border border-[#eee3dc] bg-[#fffdfb] p-4"
              >
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#a28d83]">
                    Product {index + 1}
                  </p>

                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="text-xs font-medium text-red-500 hover:text-red-700"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#806f68]">
                      Select Existing Product
                    </label>

                    <select
                      value={item.product_id ?? ""}
                      onChange={(event) =>
                        handleProductSelect(index, event.target.value)
                      }
                      className="min-h-11 w-full rounded-lg border border-[#eadfd9] bg-white px-3 text-sm outline-none focus:border-[#c58b9c]"
                    >
                      <option value="">Custom / Enter Manually</option>

                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {!item.product_id && (
                    <div>
                      <label className="mb-2 block text-xs font-medium text-[#806f68]">
                        Product Name *
                      </label>

                      <input
                        required
                        maxLength={200}
                        value={item.product_name}
                        onChange={(event) =>
                          updateItem(index, "product_name", event.target.value)
                        }
                        placeholder="e.g. Chocolate Cake"
                        className="min-h-11 w-full rounded-lg border border-[#eadfd9] bg-white px-3 text-sm outline-none focus:border-[#c58b9c]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#806f68]">
                      Variant / Size
                      <span className="ml-2 font-normal text-[#a28d83]">
                        Optional
                      </span>
                    </label>

                    <input
                      maxLength={150}
                      value={item.product_variant}
                      onChange={(event) =>
                        updateItem(index, "product_variant", event.target.value)
                      }
                      placeholder="e.g. 1kg / Custom Design"
                      className="min-h-11 w-full rounded-lg border border-[#eadfd9] bg-white px-3 text-sm outline-none focus:border-[#c58b9c]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={items.length >= 20}
            onClick={addItem}
            className="mt-4 min-h-11 rounded-xl border border-dashed border-[#c9a99a] px-4 text-sm font-semibold text-[#98735e] transition hover:bg-[#faf7f4] disabled:opacity-40"
          >
            + Add Another Product
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#8e7067] px-6 text-sm font-semibold text-white transition hover:bg-[#765950] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Generating Invitation..." : "Generate Review Invitation"}
        </button>

        {reviewUrl && createdInvitation && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
            <div className="flex items-center gap-2">
              <span className="text-lg text-emerald-600">✓</span>

              <h3 className="font-semibold text-emerald-800">
                Invitation Created Successfully
              </h3>
            </div>

            <p className="mt-3 text-sm text-emerald-800">
              Customer: {createdInvitation.customer_name}
            </p>

            <p className="mt-1 text-xs text-emerald-700">
              Expires:{" "}
              {new Date(createdInvitation.expires_at).toLocaleDateString(
                "en-LK",
              )}
            </p>

            <label className="mb-2 mt-5 block text-xs font-semibold text-[#806f68]">
              Customer Review Link
            </label>

            <input
              readOnly
              value={reviewUrl}
              onFocus={(event) => event.currentTarget.select()}
              className="min-h-11 w-full rounded-lg border border-[#d9e8d8] bg-white px-3 text-xs text-[#59433f] outline-none"
            />

            <button
              type="button"
              onClick={copyLink}
              className="mt-3 min-h-11 w-full rounded-xl bg-[#547b5c] px-4 text-sm font-semibold text-white transition hover:bg-[#42664a]"
            >
              {copied ? "✓ Copied Successfully" : "Copy Review Link"}
            </button>

            <p className="mt-3 text-xs leading-5 text-emerald-800">
              This secure link is displayed only once. Save or share it with the
              customer now.
            </p>
          </div>
        )}
      </form>
    </section>
  );
}
