// Server-only helper to send/queue customer email notifications.
// - Persists every message to `email_notifications` for auditing.
// - If a Resend connector + EMAIL_FROM is configured, sends through the
//   Lovable Connector Gateway and marks status=sent/failed.
// - Uses admin-editable templates from `email_templates` when present,
//   otherwise falls back to bundled Arabic HTML templates.
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type EventType =
    | "receipt_received"
    | "payment_approved"
    | "payment_rejected"
    | "reupload_requested";

const BRAND = "Haraaz Coffee";
const GATEWAY_URL = "https://connector-gateway.lovable.dev/resend";

function shell(title: string, intro: string, body: string, footer?: string) {
    return `<!doctype html><html dir="rtl" lang="ar"><body style="font-family:Tahoma,Arial,sans-serif;background:#f6f4ef;padding:24px;color:#1a1a1a">
  <div style="max-width:560px;margin:auto;background:#fff;border-radius:16px;padding:28px;border:1px solid #e9e3d6">
    <h1 style="margin:0 0 12px;color:#0f5132;font-size:20px">${title}</h1>
    <p style="margin:0 0 16px;font-size:14px;line-height:1.7">${intro}</p>
    <div style="font-size:14px;line-height:1.8">${body}</div>
    ${footer ? `<p style="margin-top:20px;color:#6b7280;font-size:12px">${footer}</p>` : ""}
    <p style="margin-top:24px;color:#9ca3af;font-size:12px">— ${BRAND}</p>
  </div></body></html>`;
}

export function defaultTemplate(event: EventType): { subject: string; body_html: string } {
    switch (event) {
        case "receipt_received":
            return {
                subject: "تم استلام إيصال الدفع — طلب {{orderNumber}}",
                body_html: shell(
                    "تم استلام إيصال الدفع",
                    "مرحباً {{customerName}}،",
                    `استلمنا إيصال الدفع الخاص بطلبك رقم <b>{{orderNumber}}</b> بقيمة <b>{{totalAmount}}</b>.
           سيقوم فريقنا بمراجعة الإيصال خلال وقت قصير، وسنرسل لك تأكيداً فور اعتماد الدفع.`,
                ),
            };
        case "payment_approved":
            return {
                subject: "تم اعتماد دفعتك — طلب {{orderNumber}}",
                body_html: shell(
                    "تم اعتماد الدفع ✅",
                    "مرحباً {{customerName}}،",
                    `تم اعتماد دفعتك لطلب <b>{{orderNumber}}</b> بنجاح، وسنبدأ بتجهيزه الآن.
           {{#adminNotes}}<br><br><b>ملاحظة:</b> {{adminNotes}}{{/adminNotes}}`,
                    "شكراً لثقتك بنا.",
                ),
            };
        case "payment_rejected":
            return {
                subject: "لم نتمكن من اعتماد دفعتك — طلب {{orderNumber}}",
                body_html: shell(
                    "تعذر اعتماد الدفع",
                    "مرحباً {{customerName}}،",
                    `للأسف لم نتمكن من اعتماد إيصال الدفع لطلبك <b>{{orderNumber}}</b>.
           <br><br><b>السبب:</b> {{rejectionReason}}.
           <br>يرجى التواصل معنا لمعالجة المشكلة.`,
                ),
            };
        case "reupload_requested":
            return {
                subject: "مطلوب إعادة رفع الإيصال — طلب {{orderNumber}}",
                body_html: shell(
                    "نحتاج إيصال أوضح",
                    "مرحباً {{customerName}}،",
                    `نحتاج إلى إعادة رفع إيصال الدفع لطلبك <b>{{orderNumber}}</b>.
           {{#rejectionReason}}<br><br><b>السبب:</b> {{rejectionReason}}{{/rejectionReason}}
           <br><br>يمكنك إعادة الرفع من صفحة الدفع الخاصة بالطلب.`,
                ),
            };
    }
}

function render(
    template: string,
    vars: Record<string, string | number | null | undefined>,
    options: { escape: boolean } = { escape: true },
) {
    let out = template;
    // {{#var}}...{{/var}} conditional blocks — block presence is decided
    // by raw value truthiness, escaping happens on the {{var}} substitution
    // pass below so it also covers vars used inside conditional blocks.
    out = out.replace(/{{#(\w+)}}([\s\S]*?){{\/\1}}/g, (_, k, body) =>
        vars[k] ? body : "",
    );
    // {{var}} substitutions. For HTML bodies (the default), every value is
    // HTML-escaped — several of these (customerName, rejectionReason,
    // adminNotes) originate from unauthenticated user input
    // (createOrder/submitReceipt/admin notes) and are rendered inside an
    // HTML email body, so they must never be injected raw. Plain-text
    // contexts (the email subject line) opt out via { escape: false }.
    out = out.replace(/{{(\w+)}}/g, (_, k) => {
        const v = vars[k];
        if (v == null) return "";
        return options.escape ? escapeHtml(String(v)) : String(v);
    });
    return out;
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

async function getTemplate(event: EventType) {
    const { data } = await supabaseAdmin
        .from("email_templates")
        .select("subject, body_html")
        .eq("event_type", event)
        .maybeSingle();
    return data ?? defaultTemplate(event);
}

async function trySendViaResend(to: string, subject: string, html: string) {
    const apiKey = process.env.LOVABLE_API_KEY;
    const resendKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;
    if (!apiKey || !resendKey || !from) {
        return { sent: false, reason: "Resend/EMAIL_FROM غير مهيأ بعد" };
    }
    try {
        const res = await fetch(`${GATEWAY_URL}/emails`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${apiKey}`,
                "X-Connection-Api-Key": resendKey,
            },
            body: JSON.stringify({ from, to: [to], subject, html }),
        });
        const body = await res.text();
        if (!res.ok) return { sent: false, reason: `${res.status}: ${body.slice(0, 200)}` };
        return { sent: true };
    } catch (e: any) {
        return { sent: false, reason: e?.message || "send failed" };
    }
}

export async function enqueueCustomerEmail(params: {
    orderId: string;
    toEmail: string | null | undefined;
    event: EventType;
    orderNumber: string;
    customerName: string;
    totalAmount?: number;
    rejectionReason?: string | null;
    adminNotes?: string | null;
}) {
    if (!params.toEmail) return;

    const tpl = await getTemplate(params.event);
    const vars = {
        orderNumber: params.orderNumber,
        customerName: params.customerName,
        totalAmount:
            typeof params.totalAmount === "number"
                ? `${params.totalAmount.toLocaleString("ar")} ر.ي`
                : "",
        rejectionReason: params.rejectionReason ?? "",
        adminNotes: params.adminNotes ?? "",
    };
    const subject = render(tpl.subject, vars, { escape: false });
    const html = render(tpl.body_html, vars);

    const send = await trySendViaResend(params.toEmail, subject, html);
    await supabaseAdmin.from("email_notifications").insert({
        order_id: params.orderId,
        to_email: params.toEmail,
        subject,
        body_html: html,
        event_type: params.event,
        status: send.sent ? "sent" : "pending",
        error: send.sent ? null : send.reason,
        sent_at: send.sent ? new Date().toISOString() : null,
    });
}

export function renderTemplate(
    event: EventType,
    subject: string,
    body_html: string,
    sample?: Record<string, string>,
) {
    const vars = {
        orderNumber: "HRZ-2026-0001",
        customerName: "عميل تجريبي",
        totalAmount: "12,500 ر.ي",
        rejectionReason: "الصورة غير واضحة",
        adminNotes: "تم تحضير طلبك وسيتم التواصل لتوصيله.",
        ...(sample ?? {}),
    };
    return { subject: render(subject, vars, { escape: false }), html: render(body_html, vars) };
}
