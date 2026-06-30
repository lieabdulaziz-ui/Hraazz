import * as React from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
    getReceiptDetail,
    approveReceipt,
    rejectReceipt,
    requestReupload,
    updateAdminNotes,
} from "@/lib/admin.functions";
import { ArrowRight, Check, Loader2, RotateCw, X, Save } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/receipt/$id")({
    component: ReceiptReview,
});

function ReceiptReview() {
    const { id } = Route.useParams();
    const navigate = useNavigate();
    const qc = useQueryClient();

    const detailFn = useServerFn(getReceiptDetail);
    const approveFn = useServerFn(approveReceipt);
    const rejectFn = useServerFn(rejectReceipt);
    const reuploadFn = useServerFn(requestReupload);
    const notesFn = useServerFn(updateAdminNotes);

    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["receipt", id],
        queryFn: () => detailFn({ data: { receiptId: id } }),
    });

    const [adminNotes, setAdminNotes] = React.useState("");
    const [rejectionReason, setRejectionReason] = React.useState("");
    const [busy, setBusy] = React.useState<string | null>(null);
    const [msg, setMsg] = React.useState<string | null>(null);

    React.useEffect(() => {
        if (data?.receipt) {
            setAdminNotes(data.receipt.admin_notes ?? "");
            setRejectionReason(data.receipt.rejection_reason ?? "");
        }
    }, [data]);

    if (isLoading)
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
            </div>
        );
    if (error) return <div className="text-red-600">{(error as Error).message}</div>;
    if (!data) return null;

    const r = data.receipt as any;
    const order = r.orders;

    const run = async (kind: string, fn: () => Promise<any>) => {
        setBusy(kind);
        setMsg(null);
        try {
            await fn();
            await refetch();
            qc.invalidateQueries({ queryKey: ["receipts"] });
            setMsg("تم بنجاح ✓");
        } catch (e: any) {
            setMsg(e?.message || "حدث خطأ");
        } finally {
            setBusy(null);
        }
    };

    const isImage = r.receipt_mime?.startsWith("image/");
    const status = r.approval_status as string;
    const locked = status === "approved";

    return (
        <div className="space-y-4">
            <button
                onClick={() => navigate({ to: "/admin" })}
                className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-emerald-700"
            >
                <ArrowRight className="h-4 w-4" /> رجوع للقائمة
            </button>

            <div className="grid gap-4 lg:grid-cols-2">
                {/* Receipt preview */}
                <div className="rounded-2xl border bg-white p-4">
                    <h3 className="font-semibold mb-3">صورة الإيصال</h3>
                    {data.signedUrl ? (
                        isImage ? (
                            <a href={data.signedUrl} target="_blank" rel="noreferrer">
                                <img src={data.signedUrl} alt="receipt" className="w-full rounded-lg border" />
                            </a>
                        ) : (
                            <a
                                href={data.signedUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-4 py-2 text-sm"
                            >
                                فتح الملف (PDF)
                            </a>
                        )
                    ) : (
                        <p className="text-sm text-gray-500">تعذر تحميل الإيصال</p>
                    )}
                </div>

                {/* Order info */}
                <div className="rounded-2xl border bg-white p-4 space-y-3 text-sm">
                    <h3 className="font-semibold">تفاصيل الطلب</h3>
                    <Row k="رقم الطلب" v={<span className="font-mono">{order.order_number}</span>} />
                    <Row k="العميل" v={order.customer_name} />
                    <Row k="الجوال" v={order.customer_phone} />
                    <Row k="البريد" v={order.customer_email || "—"} />
                    <Row k="المبلغ" v={`${Number(order.total_amount).toLocaleString("ar")} ${order.currency}`} />
                    <Row k="طريقة الدفع" v={r.payment_method} />
                    <Row k="رقم الحوالة" v={<span className="font-mono">{r.transaction_number}</span>} />
                    <Row k="ملاحظة العميل" v={r.customer_notes || "—"} />
                    <Row
                        k="الحالة"
                        v={
                            <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100">{status}</span>
                        }
                    />
                    {r.approved_at && (
                        <Row k="آخر إجراء" v={new Date(r.approved_at).toLocaleString("ar")} />
                    )}
                </div>
            </div>

            {/* Notes & actions */}
            <div className="rounded-2xl border bg-white p-4 space-y-4">
                <div>
                    <label className="text-sm font-medium">ملاحظات داخلية (للأدمن فقط)</label>
                    <textarea
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        rows={3}
                        className="mt-1 w-full rounded-lg border p-2 text-sm"
                    />
                    <button
                        onClick={() =>
                            run("notes", () => notesFn({ data: { receiptId: id, adminNotes } }))
                        }
                        disabled={!!busy}
                        className="mt-2 inline-flex items-center gap-1 rounded-lg bg-gray-800 px-3 py-1.5 text-white text-xs hover:bg-black disabled:opacity-60"
                    >
                        {busy === "notes" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                        حفظ الملاحظات
                    </button>
                </div>

                <div>
                    <label className="text-sm font-medium">سبب الرفض / إعادة الرفع (يُرسل للعميل)</label>
                    <textarea
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        rows={2}
                        className="mt-1 w-full rounded-lg border p-2 text-sm"
                        placeholder="مثال: الصورة غير واضحة، أعد رفع لقطة كاملة للإيصال"
                    />
                </div>

                {msg && <p className="text-sm text-emerald-700">{msg}</p>}

                <div className="flex flex-wrap gap-2 pt-2 border-t">
                    <button
                        disabled={!!busy || locked}
                        onClick={() => run("approve", () => approveFn({ data: { receiptId: id, adminNotes } }))}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-4 py-2 text-white text-sm hover:bg-emerald-800 disabled:opacity-60"
                    >
                        {busy === "approve" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                        اعتماد الدفع
                    </button>
                    <button
                        disabled={!!busy || locked || rejectionReason.trim().length < 3}
                        onClick={() =>
                            run("reject", () => rejectFn({ data: { receiptId: id, rejectionReason, adminNotes } }))
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-4 py-2 text-white text-sm hover:bg-red-700 disabled:opacity-60"
                    >
                        {busy === "reject" ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
                        رفض الإيصال
                    </button>
                    <button
                        disabled={!!busy || locked || rejectionReason.trim().length < 3}
                        onClick={() =>
                            run("reupload", () => reuploadFn({ data: { receiptId: id, reason: rejectionReason } }))
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-2 text-white text-sm hover:bg-blue-700 disabled:opacity-60"
                    >
                        {busy === "reupload" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4" />}
                        طلب إعادة الرفع
                    </button>
                </div>
                {locked && (
                    <p className="text-xs text-gray-500">تم اعتماد هذا الإيصال مسبقاً ولا يمكن تعديل حالته.</p>
                )}
            </div>

            {/* Audit log */}
            <div className="rounded-2xl border bg-white p-4">
                <h3 className="font-semibold mb-3">سجل التدقيق</h3>
                {!data.auditLogs || data.auditLogs.length === 0 ? (
                    <p className="text-sm text-gray-500">لا توجد عمليات مسجلة بعد.</p>
                ) : (
                    <ul className="divide-y text-sm">
                        {data.auditLogs.map((log: any) => (
                            <li key={log.id} className="py-2.5 flex items-start gap-3">
                                <span className={`mt-0.5 px-2 py-0.5 rounded-full text-[11px] ${actionStyle(log.action)}`}>
                                    {actionLabel(log.action)}
                                </span>
                                <div className="flex-1">
                                    <div className="text-gray-700">
                                        {log.performed_by_email || "—"}
                                        <span className="text-gray-400 mx-2">·</span>
                                        <span className="text-xs text-gray-500">
                                            {new Date(log.created_at).toLocaleString("ar")}
                                        </span>
                                    </div>
                                    {log.reason && (
                                        <div className="text-xs text-gray-600 mt-1">
                                            <b>السبب:</b> {log.reason}
                                        </div>
                                    )}
                                    {log.notes && (
                                        <div className="text-xs text-gray-600 mt-1">
                                            <b>ملاحظة:</b> {log.notes}
                                        </div>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}

function actionLabel(a: string) {
    return (
        {
            approved: "اعتماد",
            rejected: "رفض",
            reupload_requested: "طلب إعادة رفع",
            notes_updated: "تحديث ملاحظات",
        } as Record<string, string>
    )[a] || a;
}
function actionStyle(a: string) {
    return (
        {
            approved: "bg-emerald-100 text-emerald-800",
            rejected: "bg-red-100 text-red-800",
            reupload_requested: "bg-blue-100 text-blue-800",
            notes_updated: "bg-gray-100 text-gray-700",
        } as Record<string, string>
    )[a] || "bg-gray-100 text-gray-700";
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-3 border-b last:border-0 py-1.5">
            <span className="text-gray-500">{k}</span>
            <span className="text-gray-900">{v}</span>
        </div>
    );
}
