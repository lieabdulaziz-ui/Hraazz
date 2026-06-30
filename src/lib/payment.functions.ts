import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { validateAndPriceOrder, PricingError } from "@/lib/product-registry";
import { enforceRateLimit } from "@/lib/rate-limit.server";
import { fileMatchesDeclaredMime } from "@/lib/file-signature";

// -----------------------------------------------------------------------------
// Schemas
//
// SECURITY NOTE: `name`, `unitPrice`, and `modifiers[].price` below are kept
// in the schema ONLY for backward compatibility with the existing checkout
// UI payload shape (so the frontend doesn't need to change). They are never
// used for pricing — createOrder() re-derives every price server-side from
// the product registry via validateAndPriceOrder(), using only productId,
// quantity, and modifiers[].id. Any client-sent price is discarded.
// -----------------------------------------------------------------------------

export const itemSchema = z.object({
    productId: z.string().min(1).max(120),
    name: z.string().min(1).max(200).optional(),
    unitPrice: z.number().min(0).max(10_000_000).optional(),
    quantity: z.number().int().min(1).max(99),
    modifiers: z.array(z.object({ id: z.string(), name: z.string().optional(), price: z.number().optional() })).max(20).optional(),
});

const paymentMethodSchema = z.enum(["jeeb", "kuraimi"]);

export const createOrderInput = z.object({
    customerName: z.string().trim().min(2, "الاسم قصير").max(120),
    customerPhone: z.string().trim().min(7, "رقم الجوال مطلوب").max(30),
    customerEmail: z.string().trim().email("بريد غير صالح").max(255).optional().or(z.literal("")),
    customerNote: z.string().trim().max(500).optional(),
    paymentMethod: paymentMethodSchema,
    items: z.array(itemSchema).min(1, "السلة فارغة").max(200),
    totalAmount: z.number().min(1).max(100_000_000),
});

const orderIdInput = z.object({ orderId: z.string().uuid() });

export const submitReceiptInput = z.object({
    orderId: z.string().uuid(),
    paymentMethod: paymentMethodSchema,
    transactionNumber: z.string().trim().min(3, "رقم الحوالة مطلوب").max(80),
    customerNotes: z.string().trim().max(500).optional(),
    fileName: z.string().min(1).max(200),
    fileMime: z.string().min(1).max(100),
    fileBase64: z.string().min(8), // ~6 bytes minimum
});

const ALLOWED_MIME = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"]);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

// -----------------------------------------------------------------------------
// Public, anonymous server fns (server route equivalent — admin client server-side)
// -----------------------------------------------------------------------------

export const getMerchantAccounts = createServerFn({ method: "GET" }).handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
        .from("merchant_accounts")
        .select("method, account_name, account_number, instructions");
    if (error) throw new Error(error.message);
    return data ?? [];
});

export const createOrder = createServerFn({ method: "POST" })
    .inputValidator((input: unknown) => createOrderInput.parse(input))
    .handler(async ({ data }) => {
        enforceRateLimit("createOrder", { limit: 8, windowMs: 60_000 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // SECURITY: prices are NEVER taken from the client. Every item is
        // re-priced from the server-side product registry — productId and
        // quantity (and modifier ids) are the only inputs trusted here.
        let priced: ReturnType<typeof validateAndPriceOrder>;
        try {
            priced = validateAndPriceOrder(
                data.items.map((it) => ({
                    productId: it.productId,
                    quantity: it.quantity,
                    modifierIds: (it.modifiers ?? []).map((m) => m.id),
                })),
            );
        } catch (e) {
            if (e instanceof PricingError) throw new Error(e.message);
            throw e;
        }

        const { data: order, error } = await supabaseAdmin
            .from("orders")
            .insert({
                customer_name: data.customerName,
                customer_phone: data.customerPhone,
                customer_email: data.customerEmail || null,
                customer_note: data.customerNote || null,
                // Snapshot of the server-computed items (with server-verified
                // unitPrice/lineTotal at order time) — not the client payload.
                items: priced.items as unknown as never,
                total_amount: priced.total,
                payment_method: data.paymentMethod,
                payment_status: "pending",
                order_status: "pending_payment",
            })
            .select("id, order_number, total_amount, payment_method")
            .single();

        if (error || !order) throw new Error(error?.message || "تعذر إنشاء الطلب");
        return order;
    });

export const getOrderForPayment = createServerFn({ method: "GET" })
    .inputValidator((input: unknown) => orderIdInput.parse(input))
    .handler(async ({ data }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: order, error } = await supabaseAdmin
            .from("orders")
            .select(
                "id, order_number, customer_name, customer_phone, total_amount, currency, payment_method, payment_status, order_status, created_at",
            )
            .eq("id", data.orderId)
            .maybeSingle();
        if (error) throw new Error(error.message);
        if (!order) throw new Error("الطلب غير موجود");

        let merchant = null as null | {
            method: "jeeb" | "kuraimi";
            account_name: string;
            account_number: string;
            instructions: string | null;
        };
        if (order.payment_method) {
            const { data: m } = await supabaseAdmin
                .from("merchant_accounts")
                .select("method, account_name, account_number, instructions")
                .eq("method", order.payment_method)
                .maybeSingle();
            merchant = m as typeof merchant;
        }

        // Has a receipt been submitted already?
        const { count } = await supabaseAdmin
            .from("payment_receipts")
            .select("id", { count: "exact", head: true })
            .eq("order_id", data.orderId);

        return { order, merchant, hasReceipt: (count ?? 0) > 0 };
    });

export const submitReceipt = createServerFn({ method: "POST" })
    .inputValidator((input: unknown) => submitReceiptInput.parse(input))
    .handler(async ({ data }) => {
        enforceRateLimit("submitReceipt", { limit: 6, windowMs: 60_000 });

        if (!ALLOWED_MIME.has(data.fileMime.toLowerCase())) {
            throw new Error("نوع الملف غير مدعوم. ارفع JPG / PNG / WEBP / PDF فقط.");
        }
        // Decode base64 — allow optional data: URL prefix
        const b64 = data.fileBase64.includes(",") ? data.fileBase64.split(",", 2)[1] : data.fileBase64;
        const buffer = Buffer.from(b64, "base64");
        if (buffer.length === 0) throw new Error("الملف فارغ");
        if (buffer.length > MAX_FILE_BYTES) throw new Error("حجم الملف أكبر من 5 ميجابايت");

        // Real content check (magic bytes) — rejects files whose actual bytes
        // don't match the declared MIME type (e.g. a renamed .exe).
        if (!fileMatchesDeclaredMime(buffer, data.fileMime)) {
            throw new Error("محتوى الملف لا يطابق نوعه المعلن. ارفع صورة أو PDF صالح فقط.");
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // Verify order exists and is still pending
        const { data: order, error: orderErr } = await supabaseAdmin
            .from("orders")
            .select("id, payment_status")
            .eq("id", data.orderId)
            .maybeSingle();
        if (orderErr) throw new Error(orderErr.message);
        if (!order) throw new Error("الطلب غير موجود");
        if (order.payment_status === "paid") throw new Error("هذا الطلب تم اعتماده مسبقاً");

        // Reject duplicate transaction numbers up front with a clear message.
        // The DB also enforces a UNIQUE constraint as a second line of
        // defense against a race between this check and the insert below.
        const { count: dupCount } = await supabaseAdmin
            .from("payment_receipts")
            .select("id", { count: "exact", head: true })
            .eq("transaction_number", data.transactionNumber);
        if ((dupCount ?? 0) > 0) {
            throw new Error("رقم الحوالة هذا مستخدم من قبل في طلب آخر. تأكد من الرقم أو تواصل معنا.");
        }

        // Build unique storage path
        const extMap: Record<string, string> = {
            "image/jpeg": "jpg",
            "image/jpg": "jpg",
            "image/png": "png",
            "image/webp": "webp",
            "application/pdf": "pdf",
        };
        const ext = extMap[data.fileMime.toLowerCase()] ?? "bin";
        const rand = crypto.randomUUID();
        const path = `orders/${data.orderId}/${Date.now()}-${rand}.${ext}`;

        const { error: upErr } = await supabaseAdmin.storage
            .from("payment-receipts")
            .upload(path, buffer, { contentType: data.fileMime, upsert: false });
        if (upErr) throw new Error("تعذر رفع الإيصال: " + upErr.message);

        const { error: insErr } = await supabaseAdmin.from("payment_receipts").insert({
            order_id: data.orderId,
            payment_method: data.paymentMethod,
            transaction_number: data.transactionNumber,
            receipt_path: path,
            receipt_mime: data.fileMime,
            customer_notes: data.customerNotes || null,
            approval_status: "pending",
        });
        if (insErr) {
            // Best-effort cleanup
            await supabaseAdmin.storage.from("payment-receipts").remove([path]);
            // 23505 = unique_violation (race-condition fallback for the
            // pre-check above, e.g. two simultaneous submissions).
            if ((insErr as { code?: string }).code === "23505") {
                throw new Error("رقم الحوالة هذا مستخدم من قبل في طلب آخر. تأكد من الرقم أو تواصل معنا.");
            }
            throw new Error("تعذر حفظ بيانات الإيصال: " + insErr.message);
        }

        // Mark order as payment_method set (in case it changed)
        await supabaseAdmin
            .from("orders")
            .update({ payment_method: data.paymentMethod })
            .eq("id", data.orderId);

        // Enqueue "receipt received" email to customer (if email provided)
        const { data: ord } = await supabaseAdmin
            .from("orders")
            .select("order_number, customer_name, customer_email, total_amount")
            .eq("id", data.orderId)
            .maybeSingle();
        if (ord?.customer_email) {
            const { enqueueCustomerEmail } = await import("./email.server");
            await enqueueCustomerEmail({
                orderId: data.orderId,
                toEmail: ord.customer_email,
                event: "receipt_received",
                orderNumber: ord.order_number,
                customerName: ord.customer_name,
                totalAmount: Number(ord.total_amount),
            });
        }

        return { ok: true };
    });
