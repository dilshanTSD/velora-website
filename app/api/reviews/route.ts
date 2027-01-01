import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash } from "node:crypto";
import { getDb } from "@/lib/prisma";
import { requireAdmin, AdminAuthError } from "@/lib/supabase/require-admin";

export const runtime = "nodejs";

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

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();

    // Initialize Prisma using Cloudflare Hyperdrive.
    const prisma = getDb();

    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search")?.trim() ?? "";
    const status = searchParams.get("status") ?? "all";

    const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);

    const pageSize = 20;

    const where = {
      ...(status !== "all" ? { status } : {}),
      ...(search
        ? {
            OR: [
              {
                customer_name: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                order_reference: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
    };

    const [invitations, total] = await prisma.$transaction([
      prisma.review_invitations.findMany({
        where,
        orderBy: { created_at: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          customer_name: true,
          order_reference: true,
          status: true,
          expires_at: true,
          created_at: true,
          completed_at: true,
        },
      }),
      prisma.review_invitations.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      invitations,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAdmin();

    // Initialize Prisma using Cloudflare Hyperdrive.
    const prisma = getDb();

    const body: unknown = await request.json();

    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    const payload = body as Record<string, unknown>;

    const customerName =
      typeof payload.customer_name === "string"
        ? payload.customer_name.trim()
        : "";

    const customerPhone =
      typeof payload.customer_phone === "string"
        ? payload.customer_phone.trim()
        : "";

    const orderReference =
      typeof payload.order_reference === "string"
        ? payload.order_reference.trim()
        : null;

    const items = payload.items;

    if (!customerName || customerName.length > 150) {
      return NextResponse.json(
        { error: "Enter a valid customer name." },
        { status: 400 },
      );
    }

    if (
      !customerPhone ||
      customerPhone.length > 30 ||
      !/^[+0-9\s()-]+$/.test(customerPhone)
    ) {
      return NextResponse.json(
        { error: "Enter a valid customer phone number." },
        { status: 400 },
      );
    }

    if (orderReference !== null && orderReference.length > 100) {
      return NextResponse.json(
        { error: "Order reference is too long." },
        { status: 400 },
      );
    }

    if (!Array.isArray(items) || items.length < 1 || items.length > 20) {
      return NextResponse.json(
        { error: "Select between 1 and 20 products." },
        { status: 400 },
      );
    }

    const normalizedItems: {
      product_id: string | null;
      product_name_snapshot: string;
      product_variant: string | null;
    }[] = [];

    for (const item of items) {
      if (typeof item !== "object" || item === null || Array.isArray(item)) {
        return NextResponse.json(
          { error: "Invalid product information." },
          { status: 400 },
        );
      }

      const product = item as Record<string, unknown>;

      const productId =
        product.product_id === null ||
        product.product_id === undefined ||
        product.product_id === ""
          ? null
          : product.product_id;

      const productName =
        typeof product.product_name === "string"
          ? product.product_name.trim()
          : "";

      const variant =
        typeof product.product_variant === "string"
          ? product.product_variant.trim()
          : null;

      if (
        !productName ||
        productName.length > 200 ||
        (variant !== null && variant.length > 150) ||
        (productId !== null &&
          (typeof productId !== "string" ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
              productId,
            )))
      ) {
        return NextResponse.json(
          { error: "Invalid product information." },
          { status: 400 },
        );
      }

      normalizedItems.push({
        product_id: productId as string | null,
        product_name_snapshot: productName,
        product_variant: variant || null,
      });
    }

    // Verify every linked product exists.
    const linkedProductIds = [
      ...new Set(
        normalizedItems
          .map((item) => item.product_id)
          .filter((id): id is string => id !== null),
      ),
    ];

    if (linkedProductIds.length > 0) {
      const products = await prisma.products.findMany({
        where: {
          id: { in: linkedProductIds },
          is_active: true,
        },
        select: {
          id: true,
          name: true,
        },
      });

      if (products.length !== linkedProductIds.length) {
        return NextResponse.json(
          { error: "One or more selected products are unavailable." },
          { status: 400 },
        );
      }

      const productNames = new Map(
        products.map((product) => [product.id, product.name]),
      );

      for (const item of normalizedItems) {
        if (item.product_id) {
          item.product_name_snapshot = productNames.get(item.product_id)!;
        }
      }
    }

    // Cryptographically secure invitation token.
    const rawToken = randomBytes(32).toString("hex");

    const tokenHash = createHash("sha256").update(rawToken).digest("hex");

    const invitation = await prisma.review_invitations.create({
      data: {
        customer_name: customerName,
        customer_phone: customerPhone,
        order_reference: orderReference || null,
        token_hash: tokenHash,
        status: "pending",
        expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        created_by: user.id,
        review_invitation_items: {
          create: normalizedItems,
        },
      },
      select: {
        id: true,
        customer_name: true,
        order_reference: true,
        status: true,
        expires_at: true,
        created_at: true,
      },
    });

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
