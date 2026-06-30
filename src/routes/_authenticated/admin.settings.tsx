import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listMerchantAccountsAdmin, upsertMerchantAccount } from "@/lib/admin.functions";
import { Loader2, Save, Wallet, Smartphone } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/settings")({
    component: SettingsPage,
});

type Method = "jeeb" | "kuraimi";

const META: Record<Method, { label: string; icon: any; color: string }> = {
    jeeb: { label: "محفظة جيب (Jeeb)", icon: Wallet, color: "text-emerald-700" },
    kuraimi: { label: "الكريمي موبايل", icon: Smartphone, color: "text-amber-700" },
};

function SettingsPage() {
    const listFn = useServerFn(listMerchantAccountsAdmin);
    const saveFn = useServerFn(upsertMerchantAccount);
    const qc = useQueryClient();
    const { data, isLoading } = useQuery({
        queryKey: ["merchant-admin"],
        queryFn: () => listFn(),
    });

    if (isLoading)
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
            </div>
        );

    const byMethod = new Map<Method, any>();
    (data ?? []).forEach((r: any) => byMethod.set(r.method, r));

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-lg font-semibold">إعدادات حسابات الدفع</h2>
                <p className="text-sm text-gray-500">يمكنك تعديل أرقام الحسابات والتعليمات التي تظهر للعملاء في صفحة الدفع.</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
                {(["jeeb", "kuraimi"] as Method[]).map((m) => (
                    <AccountCard
                        key={m}
                        method={m}
                        initial={byMethod.get(m)}
                        onSave={async (vals) => {
                            await saveFn({ data: vals });
                            qc.invalidateQueries({ queryKey: ["merchant-admin"] });
                        }}
                    />
                ))}
            </div>
        </div>
    );
}

function AccountCard({
    method,
    initial,
    onSave,
}: {
    method: Method;
    initial: any | undefined;
    onSave: (vals: {
        method: Method;
        accountName: string;
        accountNumber: string;
        instructions?: string;
    }) => Promise<void>;
}) {
    const meta = META[method];
    const Icon = meta.icon;
    const [accountName, setAccountName] = React.useState(initial?.account_name ?? "");
    const [accountNumber, setAccountNumber] = React.useState(initial?.account_number ?? "");
    const [instructions, setInstructions] = React.useState(initial?.instructions ?? "");
    const [saving, setSaving] = React.useState(false);
    const [msg, setMsg] = React.useState<string | null>(null);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setMsg(null);
        setSaving(true);
        try {
            await onSave({
                method,
                accountName: accountName.trim(),
                accountNumber: accountNumber.trim(),
                instructions: instructions.trim() || undefined,
            });
            setMsg("تم الحفظ ✓");
        } catch (err: any) {
            setMsg(err?.message || "خطأ");
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={submit} className="rounded-2xl border bg-white p-4 space-y-3">
            <div className={`flex items-center gap-2 ${meta.color}`}>
                <Icon className="h-5 w-5" />
                <h3 className="font-semibold">{meta.label}</h3>
            </div>
            <div>
                <label className="text-xs text-gray-500">اسم الحساب</label>
                <input
                    required
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
                />
            </div>
            <div>
                <label className="text-xs text-gray-500">رقم الحساب / المحفظة</label>
                <input
                    required
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="mt-1 w-full rounded-lg border px-3 py-2 text-sm font-mono"
                />
            </div>
            <div>
                <label className="text-xs text-gray-500">تعليمات إضافية (اختياري)</label>
                <textarea
                    rows={3}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
                    placeholder="مثال: أرسل المبلغ كاملاً وأرفق الإيصال خلال 24 ساعة."
                />
            </div>
            {msg && <p className="text-sm text-emerald-700">{msg}</p>}
            <button
                disabled={saving}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-4 py-2 text-white text-sm hover:bg-emerald-800 disabled:opacity-60"
            >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                حفظ
            </button>
        </form>
    );
}
