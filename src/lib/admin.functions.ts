import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { enforceRateLimit } from "@/lib/rate-limit.server";

type AuthedSupabase = SupabaseClient<Database>;

// Shape of the `orders` relation as selected in loadOrderAndReceipt /
// approve/reject/requestReupload below — narrows away the `any` casts that
// were previously needed to read these fields.
type ReceiptOrderRelation = {
    id: string;
    order_number: string;
    customer_name: string;
    customer_email: string | null;
    total_amount: number;
};

// ---------- helpers ----------
async function assertAdmin(supabase: AuthedSupabase, userId: string) {
    const { data, error } = await supabase.rpc("has_role", {
        _user_id: userId,
        _role: "admin",
    });
    if (error) throw new Error(error.message);
    if (!data) throw new Error("Forbidden: admin only");
}

async function assertStaffOrAdmin(supabase: AuthedSupabase, userId: string) {
    const [{ data: a }, { data: s }] = await Promise.all([
        supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
        supabase.rpc("has_role", { _user_id: userId, _role: "staff" }),
    ]);
    if (!a && !s) throw new Error("Forbidden: staff only");
}

async function recordAudit(opts: {
    receiptId: string;
    orderId: string;
    action: string;
    performedBy: string;
    performedByEmail: string | null;
    reason?: string | null;
    notes?: string | null;
    metadata?: Record<string, unknown>;
}) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("payment_audit_logs").insert({
        receipt_id: opts.receiptId,
        order_id: opts.orderId,
        action: opts.action,
        performed_by: opts.performedBy,
        performed_by_email: opts.performedByEmail,
        reason: opts.reason ?? null,
        notes: opts.notes ?? null,
        metadata: (opts.metadata ?? null) as unknown as Database["public"]["Tables"]["payment_audit_logs"]["Insert"]["metadata"],
    });
}

// ---------- check current user role ----------
export const getMyAdminInfo = createServerFn({ method: "GET" })
    .middleware([requireSupabaseAuth])
    .handler(async ({ context }) => {
        const [{ data: isAdmin }, { data: isStaff }] = await Promise.all([
            context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
            context.supabase.rpc("has_role", { _user_id: context.userId, _role: "staff" }),
        ]);
        return {
            userId: context.userId,
            email: (context.claims as { email?: string } | undefined)?.email ?? null,
            isAdmin: !!isAdmin,
            isStaff: !!isStaff,
        };
    });

// ---------- claim first admin (protected by a setup secret) ----------
export const claimFirstAdminInput = z.object({
    secret: z.string().min(1, "السر مطلوب"),
});

export function timingSafeEqual(a: string, b: string): boolean {
    // Avoid leaking secret length/content via early-exit string comparison
    // timing. Pads to equal length before comparing byte-by-byte.
    const enc = new TextEncoder();
    const ab = enc.encode(a);
    const bb = enc.encode(b);
    const len = Math.max(ab.length, bb.length, 1);
    let diff = ab.length === bb.length ? 0 : 1;
    for (let i = 0; i < len; i++) {
        diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
    }
    return diff === 0;
}

export const claimFirstAdmin = createServerFn({ method: "POST" })
    .middleware([requireSupabaseAuth])
    .inputValidator((input: unknown) => claimFirstAdminInput.parse(input))
    .handler(async ({ context, data }) => {
        // Rate-limited: this endpoint grants admin access, so it must not be
        // brute-forceable against the setup secret.
        enforceRateLimit("claimFirstAdmin", { limit: 5, windowMs: 60_000 });

        const expectedSecret = process.env.INITIAL_ADMIN_SECRET;
        if (!expectedSecret) {
            // Fail closed: if the operator never configured a secret, this
            // endpoint must not silently allow anyone to become admin.
            throw new Error("إعداد المدير الأول غير مفعّل على هذا الخادم. اضبط INITIAL_ADMIN_SECRET أولاً.");
        }
        if (!timingSafeEqual(data.secret, expectedSecret)) {
            throw new Error("السر المُدخل غير صحيح");
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const email = (context.claims as { email?: string } | undefined)?.email ?? null;

        // Atomic, race-safe claim + audit log: implemented as a single
        // SECURITY DEFINER SQL function (see migrations) that takes an
        // advisory lock, checks "no admin exists yet", inserts the role,
        // and writes the audit log — all inside one transaction. This
        // closes the check-then-insert race that a plain count()+insert()
        // from application code would have.
        const { data: claimed, error } = await supabaseAdmin.rpc("claim_first_admin", {
            _user_id: context.userId,
            _email: email,
        });
        if (error) throw new Error(error.message);
        if (!claimed) throw new Error("يوجد مدير بالفعل");

        return { ok: true };
    });

// ---------- receipts list (paginated + search + counts) ----------
const STATUSES = ["pending", "approved", "rejected", "reupload_requested"] as const;

export const listReceipts = createServerFn({ method: "GET" })
    .middleware([requireSupabaseAuth])
    .inputValidator((input: unknown) =>
        z
            .object({
                status: z.enum(["all", ...STATUSES]).default("pending"),
                search: z.string().trim().max(120).optional().default(""),
                page: z.number().int().min(1).default(1),
                pageSize: z.number().int().min(5).max(100).default(20),
            })
            .parse(input ?? {}),
    )
    .handler(async ({ context, data }) => {
        await assertStaffOrAdmin(context.supabase, context.userId);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // Resolve search → list of receipt ids matching order fields
        let receiptIds: string[] | null = null;
        if (data.search) {
            const s = data.search;
            const like = `%${s}%`;
            const { data: matchingOrders } = await supabaseAdmin
                .from("orders")
                .select("id")
                .or(
                    `order_number.ilike.${like},customer_name.ilike.${like},customer_phone.ilike.${like},customer_email.ilike.${like}`,
                )
                .limit(500);
            const orderIds = (matchingOrders ?? []).map((o) => o.id);
            const { data: matchingByTxn } = await supabaseAdmin
                .from("payment_receipts")
                .select("id")
                .ilike("transaction_number", like)
                .limit(500);
            const txnIds = (matchingByTxn ?? []).map((r) => r.id);
            const { data: byOrderIds } =
                orderIds.length > 0
                    ? await supabaseAdmin
                        .from("payment_receipts")
                        .select("id")
                        .in("order_id", orderIds)
                        .limit(500)
                    : { data: [] as { id: string }[] };
            receiptIds = Array.from(new Set([...txnIds, ...(byOrderIds ?? []).map((r) => r.id)]));
            if (receiptIds.length === 0) {
                const counts = await fetchCounts(supabaseAdmin);
                return { rows: [], total: 0, counts };
            }
        }

        const from = (data.page - 1) * data.pageSize;
        const to = from + data.pageSize - 1;

        let q = supabaseAdmin
            .from("payment_receipts")
            .select(
                "id, order_id, payment_method, transaction_number, approval_status, created_at, rejection_reason, admin_notes, customer_notes, orders!inner(order_number, customer_name, customer_phone, customer_email, total_amount, currency, payment_status, order_status)",
                { count: "exact" },
            )
            .order("created_at", { ascending: false })
            .range(from, to);
        if (data.status !== "all") q = q.eq("approval_status", data.status);
        if (receiptIds) q = q.in("id", receiptIds);

        const { data: rows, error, count } = await q;
        if (error) throw new Error(error.message);

        const counts = await fetchCounts(supabaseAdmin);
        return { rows: rows ?? [], total: count ?? 0, counts };
    });

async function fetchCounts(admin: AuthedSupabase) {
    const out: Record<string, number> = { pending: 0, approved: 0, rejected: 0, reupload_requested: 0, all: 0 };
    // Single grouped query (SQL function, see migrations) instead of 4
    // separate count() round-trips — same result, fewer DB calls.
    const { data, error } = await admin.rpc("payment_receipts_counts");
    if (error) throw new Error(error.message);
    for (const row of data ?? []) {
        if (row.approval_status in out) out[row.approval_status] = row.count;
    }
    out.all = out.pending + out.approved + out.rejected + out.reupload_requested;
    return out;
}

export const getReceiptDetail = createServerFn({ method: "GET" })
    .middleware([requireSupabaseAuth])
    .inputValidator((input: unknown) =>
        z.object({ receiptId: z.string().uuid() }).parse(input),
    )
    .handler(async ({ context, data }) => {
        await assertStaffOrAdmin(context.supabase, context.userId);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: r, error } = await supabaseAdmin
            .from("payment_receipts")
            .select(
                "id, order_id, payment_method, transaction_number, approval_status, rejection_reason, admin_notes, customer_notes, receipt_path, receipt_mime, created_at, approved_at, approved_by, orders!inner(id, order_number, customer_name, customer_phone, customer_email, total_amount, currency, items, payment_status, order_status, created_at)",
            )
            .eq("id", data.receiptId)
            .maybeSingle();
        if (error) throw new Error(error.message);
        if (!r) throw new Error("الإيصال غير موجود");
        const { data: signed } = await supabaseAdmin.storage
            .from("payment-receipts")
            .createSignedUrl(r.receipt_path, 60 * 30);

        const { data: logs } = await supabaseAdmin
            .from("payment_audit_logs")
            .select("id, action, performed_by_email, reason, notes, metadata, created_at")
            .eq("receipt_id", data.receiptId)
            .order("created_at", { ascending: false });

        return { receipt: r, signedUrl: signed?.signedUrl ?? null, auditLogs: logs ?? [] };
    });

// ---------- actions ----------
async function loadOrderAndReceipt(receiptId: string) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: r, error } = await supabaseAdmin
        .from("payment_receipts")
        .select("id, order_id, orders!inner(id, order_number, customer_name, customer_email, total_amount)")
        .eq("id", receiptId)
        .maybeSingle();
    if (error) throw new Error(error.message);
    if (!r) throw new Error("الإيصال غير موجود");
    return { admin: supabaseAdmin, receipt: r as typeof r & { orders: ReceiptOrderRelation } };
}

export const approveReceipt = createServerFn({ method: "POST" })
    .middleware([requireSupabaseAuth])
    .inputValidator((input: unknown) =>
        z
            .object({
                receiptId: z.string().uuid(),
                adminNotes: z.string().trim().max(1000).optional(),
            })
            .parse(input),
    )
    .handler(async ({ context, data }) => {
        await assertAdmin(context.supabase, context.userId);
        const { admin, receipt } = await loadOrderAndReceipt(data.receiptId);
        const now = new Date().toISOString();

        const { error: e1 } = await admin
            .from("payment_receipts")
            .update({
                approval_status: "approved",
                approved_by: context.userId,
                approved_at: now,
                admin_notes: data.adminNotes ?? null,
                rejection_reason: null,
            })
            .eq("id", data.receiptId);
        if (e1) throw new Error(e1.message);

        const { error: e2 } = await admin
            .from("orders")
            .update({ payment_status: "paid", order_status: "preparing" })
            .eq("id", receipt.order_id);
        if (e2) throw new Error(e2.message);

        const email = (context.claims as { email?: string } | undefined)?.email ?? null;
        await recordAudit({
            receiptId: data.receiptId,
            orderId: receipt.order_id,
            action: "approved",
            performedBy: context.userId,
            performedByEmail: email,
            notes: data.adminNotes ?? null,
        });

        const { enqueueCustomerEmail } = await import("./email.server");
        await enqueueCustomerEmail({
            orderId: receipt.order_id,
            toEmail: receipt.orders.customer_email,
            event: "payment_approved",
            orderNumber: receipt.orders.order_number,
            customerName: receipt.orders.customer_name,
            totalAmount: Number(receipt.orders.total_amount),
            adminNotes: data.adminNotes ?? null,
        });
        return { ok: true };
    });

export const rejectReceipt = createServerFn({ method: "POST" })
    .middleware([requireSupabaseAuth])
    .inputValidator((input: unknown) =>
        z
            .object({
                receiptId: z.string().uuid(),
                rejectionReason: z.string().trim().min(3, "سبب الرفض مطلوب").max(1000),
                adminNotes: z.string().trim().max(1000).optional(),
            })
            .parse(input),
    )
    .handler(async ({ context, data }) => {
        await assertAdmin(context.supabase, context.userId);
        const { admin, receipt } = await loadOrderAndReceipt(data.receiptId);

        const { error: e1 } = await admin
            .from("payment_receipts")
            .update({
                approval_status: "rejected",
                rejection_reason: data.rejectionReason,
                admin_notes: data.adminNotes ?? null,
                approved_by: context.userId,
                approved_at: new Date().toISOString(),
            })
            .eq("id", data.receiptId);
        if (e1) throw new Error(e1.message);

        await admin
            .from("orders")
            .update({ payment_status: "rejected" })
            .eq("id", receipt.order_id);

        const email = (context.claims as { email?: string } | undefined)?.email ?? null;
        await recordAudit({
            receiptId: data.receiptId,
            orderId: receipt.order_id,
            action: "rejected",
            performedBy: context.userId,
            performedByEmail: email,
            reason: data.rejectionReason,
            notes: data.adminNotes ?? null,
        });

        const { enqueueCustomerEmail } = await import("./email.server");
        await enqueueCustomerEmail({
            orderId: receipt.order_id,
            toEmail: receipt.orders.customer_email,
            event: "payment_rejected",
            orderNumber: receipt.orders.order_number,
            customerName: receipt.orders.customer_name,
            totalAmount: Number(receipt.orders.total_amount),
            rejectionReason: data.rejectionReason,
        });
        return { ok: true };
    });

export const requestReupload = createServerFn({ method: "POST" })
    .middleware([requireSupabaseAuth])
    .inputValidator((input: unknown) =>
        z
            .object({
                receiptId: z.string().uuid(),
                reason: z.string().trim().min(3, "السبب مطلوب").max(1000),
            })
            .parse(input),
    )
    .handler(async ({ context, data }) => {
        await assertAdmin(context.supabase, context.userId);
        const { admin, receipt } = await loadOrderAndReceipt(data.receiptId);

        const { error: e1 } = await admin
            .from("payment_receipts")
            .update({
                approval_status: "reupload_requested",
                rejection_reason: data.reason,
                approved_by: context.userId,
                approved_at: new Date().toISOString(),
            })
            .eq("id", data.receiptId);
        if (e1) throw new Error(e1.message);

        await admin
            .from("orders")
            .update({ payment_status: "pending", order_status: "pending_payment" })
            .eq("id", receipt.order_id);

        const email = (context.claims as { email?: string } | undefined)?.email ?? null;
        await recordAudit({
            receiptId: data.receiptId,
            orderId: receipt.order_id,
            action: "reupload_requested",
            performedBy: context.userId,
            performedByEmail: email,
            reason: data.reason,
        });

        const { enqueueCustomerEmail } = await import("./email.server");
        await enqueueCustomerEmail({
            orderId: receipt.order_id,
            toEmail: receipt.orders.customer_email,
            event: "reupload_requested",
            orderNumber: receipt.orders.order_number,
            customerName: receipt.orders.customer_name,
            totalAmount: Number(receipt.orders.total_amount),
            rejectionReason: data.reason,
        });
        return { ok: true };
    });

export const updateAdminNotes = createServerFn({ method: "POST" })
    .middleware([requireSupabaseAuth])
    .inputValidator((input: unknown) =>
        z
            .object({
                receiptId: z.string().uuid(),
                adminNotes: z.string().trim().max(2000),
            })
            .parse(input),
    )
    .handler(async ({ context, data }) => {
        await assertStaffOrAdmin(context.supabase, context.userId);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: r } = await supabaseAdmin
            .from("payment_receipts")
            .select("order_id")
            .eq("id", data.receiptId)
            .maybeSingle();
        const { error } = await supabaseAdmin
            .from("payment_receipts")
            .update({ admin_notes: data.adminNotes })
            .eq("id", data.receiptId);
        if (error) throw new Error(error.message);
        const email = (context.claims as { email?: string } | undefined)?.email ?? null;
        await recordAudit({
            receiptId: data.receiptId,
            orderId: r?.order_id ?? data.receiptId,
            action: "notes_updated",
            performedBy: context.userId,
            performedByEmail: email,
            notes: data.adminNotes,
        });
        return { ok: true };
    });

// ---------- merchant settings ----------
export const listMerchantAccountsAdmin = createServerFn({ method: "GET" })
    .middleware([requireSupabaseAuth])
    .handler(async ({ context }) => {
        await assertAdmin(context.supabase, context.userId);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin
            .from("merchant_accounts")
            .select("method, account_name, account_number, instructions, updated_at");
        if (error) throw new Error(error.message);
        return data ?? [];
    });

export const upsertMerchantAccount = createServerFn({ method: "POST" })
    .middleware([requireSupabaseAuth])
    .inputValidator((input: unknown) =>
        z
            .object({
                method: z.enum(["jeeb", "kuraimi"]),
                accountName: z.string().trim().min(2).max(120),
                accountNumber: z.string().trim().min(3).max(60),
                instructions: z.string().trim().max(1000).optional(),
            })
            .parse(input),
    )
    .handler(async ({ context, data }) => {
        await assertAdmin(context.supabase, context.userId);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin
            .from("merchant_accounts")
            .upsert(
                {
                    method: data.method,
                    account_name: data.accountName,
                    account_number: data.accountNumber,
                    instructions: data.instructions ?? null,
                    updated_at: new Date().toISOString(),
                },
                { onConflict: "method" },
            );
        if (error) throw new Error(error.message);
        return { ok: true };
    });

// ---------- email templates ----------
const EVENTS = ["receipt_received", "payment_approved", "payment_rejected", "reupload_requested"] as const;

export const listEmailTemplates = createServerFn({ method: "GET" })
    .middleware([requireSupabaseAuth])
    .handler(async ({ context }) => {
        await assertAdmin(context.supabase, context.userId);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { defaultTemplate } = await import("./email.server");
        const { data } = await supabaseAdmin
            .from("email_templates")
            .select("event_type, subject, body_html, updated_at");
        const map = new Map((data ?? []).map((t) => [t.event_type, t]));
        return EVENTS.map((e) => {
            const existing = map.get(e);
            if (existing)
                return { event_type: e, subject: existing.subject, body_html: existing.body_html, updated_at: existing.updated_at, isDefault: false };
            const def = defaultTemplate(e);
            return { event_type: e, subject: def.subject, body_html: def.body_html, updated_at: null as string | null, isDefault: true };
        });
    });

export const saveEmailTemplate = createServerFn({ method: "POST" })
    .middleware([requireSupabaseAuth])
    .inputValidator((input: unknown) =>
        z
            .object({
                event_type: z.enum(EVENTS),
                subject: z.string().trim().min(3).max(200),
                body_html: z.string().trim().min(10).max(50_000),
            })
            .parse(input),
    )
    .handler(async ({ context, data }) => {
        await assertAdmin(context.supabase, context.userId);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin
            .from("email_templates")
            .upsert(
                {
                    event_type: data.event_type,
                    subject: data.subject,
                    body_html: data.body_html,
                    updated_by: context.userId,
                },
                { onConflict: "event_type" },
            );
        if (error) throw new Error(error.message);
        return { ok: true };
    });

export const resetEmailTemplate = createServerFn({ method: "POST" })
    .middleware([requireSupabaseAuth])
    .inputValidator((input: unknown) =>
        z.object({ event_type: z.enum(EVENTS) }).parse(input),
    )
    .handler(async ({ context, data }) => {
        await assertAdmin(context.supabase, context.userId);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        await supabaseAdmin.from("email_templates").delete().eq("event_type", data.event_type);
        return { ok: true };
    });

export const previewEmailTemplate = createServerFn({ method: "POST" })
    .middleware([requireSupabaseAuth])
    .inputValidator((input: unknown) =>
        z
            .object({
                event_type: z.enum(EVENTS),
                subject: z.string(),
                body_html: z.string(),
            })
            .parse(input),
    )
    .handler(async ({ context, data }) => {
        await assertAdmin(context.supabase, context.userId);
        const { renderTemplate } = await import("./email.server");
        return renderTemplate(data.event_type, data.subject, data.body_html);
    });
