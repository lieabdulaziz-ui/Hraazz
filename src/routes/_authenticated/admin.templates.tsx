import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
    listEmailTemplates,
    saveEmailTemplate,
    resetEmailTemplate,
    previewEmailTemplate,
} from "@/lib/admin.functions";
import { Loader2, Save, Eye, RotateCcw, Mail } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/templates")({
    component: TemplatesPage,
});

const EVENT_META: Record<string, { label: string; desc: string }> = {
    receipt_received: { label: "استلام الإيصال", desc: "تُرسل للعميل فور رفع إيصال الدفع." },
    payment_approved: { label: "اعتماد الدفع", desc: "تُرسل عند الموافقة على الإيصال." },
    payment_rejected: { label: "رفض الدفع", desc: "تُرسل عند رفض الإيصال." },
    reupload_requested: { label: "طلب إعادة رفع", desc: "تُرسل عند طلب إيصال جديد." },
};

const VARS = [
    "{{orderNumber}}",
    "{{customerName}}",
    "{{totalAmount}}",
    "{{rejectionReason}}",
    "{{adminNotes}}",
];

function TemplatesPage() {
    const listFn = useServerFn(listEmailTemplates);
    const saveFn = useServerFn(saveEmailTemplate);
    const resetFn = useServerFn(resetEmailTemplate);
    const qc = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ["email-templates"],
        queryFn: () => listFn(),
    });

    const [activeEvent, setActiveEvent] = React.useState<string>("receipt_received");

    if (isLoading)
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
            </div>
        );

    const active = (data ?? []).find((t: any) => t.event_type === activeEvent);

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-emerald-700" />
                <div>
                    <h2 className="text-lg font-semibold">قوالب رسائل البريد</h2>
                    <p className="text-sm text-gray-500">
                        تحرير ومعاينة قوالب HTML بالعربية. تُحفظ متغيرات مثل {VARS.join(" ")} وتُستبدل عند الإرسال.
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap gap-2">
                {(data ?? []).map((t: any) => (
                    <button
                        key={t.event_type}
                        onClick={() => setActiveEvent(t.event_type)}
                        className={`rounded-full px-4 py-1.5 text-sm border inline-flex items-center gap-2 ${activeEvent === t.event_type
                                ? "bg-emerald-700 text-white border-emerald-700"
                                : "bg-white hover:bg-gray-50"
                            }`}
                    >
                        {EVENT_META[t.event_type]?.label || t.event_type}
                        {t.isDefault && (
                            <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeEvent === t.event_type ? "bg-white/20" : "bg-amber-100 text-amber-800"
                                    }`}
                            >
                                افتراضي
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {active && (
                <TemplateEditor
                    key={active.event_type}
                    template={active}
                    onSave={async (vals) => {
                        await saveFn({ data: vals });
                        qc.invalidateQueries({ queryKey: ["email-templates"] });
                    }}
                    onReset={async () => {
                        if (!confirm("استعادة القالب الافتراضي؟ سيتم حذف نسختك المخصصة.")) return;
                        await resetFn({ data: { event_type: active.event_type as any } });
                        qc.invalidateQueries({ queryKey: ["email-templates"] });
                    }}
                />
            )}
        </div>
    );
}

function TemplateEditor({
    template,
    onSave,
    onReset,
}: {
    template: any;
    onSave: (vals: { event_type: any; subject: string; body_html: string }) => Promise<void>;
    onReset: () => Promise<void>;
}) {
    const [subject, setSubject] = React.useState<string>(template.subject);
    const [body, setBody] = React.useState<string>(template.body_html);
    const [saving, setSaving] = React.useState(false);
    const [msg, setMsg] = React.useState<string | null>(null);

    const previewFn = useServerFn(previewEmailTemplate);
    const { data: preview, refetch } = useQuery({
        queryKey: ["template-preview", template.event_type, subject, body],
        queryFn: () =>
            previewFn({ data: { event_type: template.event_type, subject, body_html: body } }),
        enabled: true,
    });

    const save = async () => {
        setSaving(true);
        setMsg(null);
        try {
            await onSave({ event_type: template.event_type, subject, body_html: body });
            setMsg("تم الحفظ ✓");
        } catch (e: any) {
            setMsg(e?.message || "خطأ");
        } finally {
            setSaving(false);
        }
    };

    const meta = EVENT_META[template.event_type];

    return (
        <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border bg-white p-4 space-y-3">
                <div>
                    <h3 className="font-semibold">{meta?.label}</h3>
                    <p className="text-xs text-gray-500">{meta?.desc}</p>
                </div>
                <div>
                    <label className="text-xs text-gray-500">عنوان البريد</label>
                    <input
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
                    />
                </div>
                <div>
                    <label className="text-xs text-gray-500">محتوى البريد (HTML)</label>
                    <textarea
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        rows={16}
                        className="mt-1 w-full rounded-lg border px-3 py-2 text-xs font-mono"
                        dir="ltr"
                    />
                    <div className="mt-2 flex flex-wrap gap-1">
                        {VARS.map((v) => (
                            <button
                                key={v}
                                type="button"
                                onClick={() => setBody((b) => b + " " + v)}
                                className="text-[11px] rounded-md border bg-gray-50 px-2 py-0.5 font-mono hover:bg-gray-100"
                            >
                                {v}
                            </button>
                        ))}
                    </div>
                </div>
                {msg && <p className="text-sm text-emerald-700">{msg}</p>}
                <div className="flex flex-wrap gap-2 pt-2 border-t">
                    <button
                        onClick={save}
                        disabled={saving}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-4 py-2 text-white text-sm hover:bg-emerald-800 disabled:opacity-60"
                    >
                        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        حفظ
                    </button>
                    <button
                        onClick={() => refetch()}
                        className="inline-flex items-center gap-1 rounded-lg border bg-white px-4 py-2 text-sm hover:bg-gray-50"
                    >
                        <Eye className="h-4 w-4" /> تحديث المعاينة
                    </button>
                    {!template.isDefault && (
                        <button
                            onClick={onReset}
                            className="inline-flex items-center gap-1 rounded-lg border bg-white px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                        >
                            <RotateCcw className="h-4 w-4" /> استعادة الافتراضي
                        </button>
                    )}
                </div>
            </div>

            <div className="rounded-2xl border bg-white p-4 space-y-2">
                <h3 className="font-semibold flex items-center gap-2">
                    <Eye className="h-4 w-4" /> معاينة
                </h3>
                <div className="text-xs text-gray-500">العنوان: {preview?.subject}</div>
                <iframe
                    title="preview"
                    srcDoc={preview?.html ?? ""}
                    className="w-full h-[520px] rounded-lg border bg-white"
                />
            </div>
        </div>
    );
}
