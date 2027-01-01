import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash } from "node:crypto";
import { requireAdmin, AdminAuthError } from "@/lib/supabase/require-admin";

export const runtime = "nodejs";

const PAGE_SIZE = 20;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const INVITATION_STATUSES = [
  "pending",
  "completed",
  "expired",
  "revoked",
] as const;

function errorResponse(error: unknown) {
  if (error instanceof AdminAuthError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  }

  console.error("Review invitation API error:", error);

  return NextResponse.json(
    { error: "An unexpected server error occurred." },
    { status: 500 },
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function escapeSearch(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/%/g, "\\%")
    .replace(/_/g, "\\_");
}

export async function GET(request: NextRequest) {
  try {
    const { supabase } = await requireAdmin();

    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search")?.trim() ?? "";
    const requestedStatus = searchParams.get("status") ?? "all";

    const status =
      requestedStatus === "all" ||
      INVITATION_STATUSES.includes(
        requestedStatus as (typeof INVITATION_STATUSES)[number],
      )
        ? requestedStatus
        : "all";

    const requestedPage = Number(searchParams.get("page") ?? 1);
    const page =
      Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    let query = supabase
      .from("review_invitations")
      .select(
        `
          id,
          customer_name,
          order_reference,
          status,
          expires_at,
          created_at,
          completed_at
        `,
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    if (status !== "all") {
      query = query.eq("status", status);
    }

    if (search) {
      const safeSearch = escapeSearch(search);

      query = query.or(
        `customer_name.ilike."%${safeSearch}%",order_reference.ilike."%${safeSearch}%"`,
      );
    }

    const { data, error, count } = await query;

    if (error) {
      throw error;
    }

    const total = count ?? 0;

    return NextResponse.json({
      success: true,
      invitations: data ?? [],
      pagination: {
        page,
        pageSize: PAGE_SIZE,
        total,
        totalPages: Math.ceil(total / PAGE_SIZE),
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase } = await requireAdmin();

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    if (!isRecord(body)) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    const customerName =
      typeof body.customer_name === "string" ? body.customer_name.trim() : "";

    const customerPhone =
      typeof body.customer_phone === "string" ? body.customer_phone.trim() : "";

    const orderReference =
      typeof body.order_reference === "string"
        ? body.order_reference.trim()
        : "";

    if (!customerName || customerName.length > 150) {
      return NextResponse.json(
        {
          error:
            "Customer name is required and must not exceed 150 characters.",
        },
        { status: 400 },
      );
    }

    if (
      !customerPhone ||
      customerPhone.length > 30 ||
      !/^[+0-9\s()-]+$/.test(customerPhone)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid customer phone number." },
        { status: 400 },
      );
    }

    if (orderReference.length > 100) {
      return NextResponse.json(
        { error: "Order reference must not exceed 100 characters." },
        { status: 400 },
      );
    }

    if (
      !Array.isArray(body.items) ||
      body.items.length < 1 ||
      body.items.length > 20
    ) {
      return NextResponse.json(
        { error: "Please add between 1 and 20 products." },
        { status: 400 },
      );
    }

    const normalizedItems: {
      product_id: string | null;
      product_name_snapshot: string;
      product_variant: string | null;
    }[] = [];

    for (const item of body.items) {
      if (!isRecord(item)) {
        return NextResponse.json(
          { error: "Invalid product information." },
          { status: 400 },
        );
      }

      const rawProductId = item.product_id;
      const productId =
        rawProductId === undefined ||
        rawProductId === null ||
        rawProductId === ""
          ? null
          : typeof rawProductId === "string"
            ? rawProductId.trim()
            : "invalid";

      const productName =
        typeof item.product_name === "string" ? item.product_name.trim() : "";

      const productVariant =
        typeof item.product_variant === "string"
          ? item.product_variant.trim()
          : "";

      if (
        productId === "invalid" ||
        (productId !== null && !UUID_REGEX.test(productId))
      ) {
        return NextResponse.json(
          { error: "Invalid product ID." },
          { status: 400 },
        );
      }

      if (!productName || productName.length > 200) {
        return NextResponse.json(
          {
            error:
              "Each product must have a valid name (maximum 200 characters).",
          },
          { status: 400 },
        );
      }

      if (productVariant.length > 150) {
        return NextResponse.json(
          { error: "Product variant must not exceed 150 characters." },
          { status: 400 },
        );
      }

      normalizedItems.push({
        product_id: productId,
        product_name_snapshot: productName,
        product_variant: productVariant || null,
      });
    }

    // Verify that every linked product still exists and is active.
    const linkedProductIds = [
      ...new Set(
        normalizedItems
          .map((item) => item.product_id)
          .filter((id): id is string => id !== null),
      ),
    ];

    if (linkedProductIds.length > 0) {
      const { data: products, error: productsError } = await supabase
        .from("products")
        .select("id, name")
        .in("id", linkedProductIds)
        .eq("is_active", true);

      if (productsError) {
        throw productsError;
      }

      const productMap = new Map(
        (products ?? []).map((product) => [product.id, product.name]),
      );

      if (productMap.size !== linkedProductIds.length) {
        return NextResponse.json(
          {
            error:
              "One or more selected products are unavailable or inactive. Please refresh and try again.",
          },
          { status: 400 },
        );
      }

      // Use the actual database product name for linked products.
      for (const item of normalizedItems) {
        if (item.product_id) {
          const databaseName = productMap.get(item.product_id);

          if (databaseName) {
            item.product_name_snapshot = databaseName;
          }
        }
      }
    }

    // Store only the SHA-256 hash. The raw token is shown to the customer.
    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");

    // The RPC creates the invitation and its items atomically.
    const { data: invitation, error: invitationError } = await supabase.rpc(
      "create_review_invitation",
      {
        p_customer_name: customerName,
        p_customer_phone: customerPhone,
        p_order_reference: orderReference || null,
        p_token_hash: tokenHash,
        p_items: normalizedItems,
      },
    );

    if (invitationError) {
      throw invitationError;
    }

    if (!invitation || typeof invitation !== "object") {
      throw new Error("Invitation creation returned an invalid response.");
    }

    const reviewUrl = new URL(
      `/review/${rawToken}`,
      request.nextUrl.origin,
    ).toString();

    return NextResponse.json(
      {
        success: true,
        message: "Review invitation created successfully.",
        invitation,
        review_url: reviewUrl,
      },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
