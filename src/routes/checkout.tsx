import * as React from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, Wallet, Smartphone } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { formatPrice } from "@/lib/product-registry";
import { createOrder } from "@/lib/payment.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/checkout")({
    head: () => ({
        meta: [
            { title: "إتمام الطلب — Haraaz Coffee" },
            { name: "description", content: "أدخل بياناتك واختر طريقة الدفع لإتمام طلبك." },
        ],
    }),
    component: CheckoutPage,
});

type Method = "jeeb" | "kuraimi";

function CheckoutPage() {
    const { items, totalPrice, totalCount, hydrated } = useCart();
    const navigate = useNavigate();
    const createOrderFn = useServerFn(createOrder);

    const [name, setName] = React.useState("");
    const [phone, setPhone] = React.useState("");
    const [email, setEmail] = React.useState("");
    const [note, setNote] = React.useState("");
    const [method, setMethod] = React.useState<Method>("jeeb");
    const [errors, setErrors] = React.useState<Record<string, string>>({});
    const [submitting, setSubmitting] = React.useState(false);
    const [serverError, setServerError] = React.useState<string | null>(null);

    const validate = () => {
        const e: Record<string, string> = {};
        if (name.trim().length < 2) e.name = "الاسم مطلوب";
        if (phone.trim().length < 7) e.phone = "رقم الجوال مطلوب";
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "بريد غير صالح";
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const onSubmit = async (ev: React.FormEvent) => {
        ev.preventDefault();
        setServerError(null);
        if (!items.length || !validate()) return;
        setSubmitting(true);
        try {
            const order = await createOrderFn({
                data: {
                    customerName: name.trim(),
                    customerPhone: phone.trim(),
                    customerEmail: email.trim() || undefined,
                    customerNote: note.trim() || undefined,
                    paymentMethod: method,
                    totalAmount: totalPrice,
                    items: items.map((i) => ({
                        productId: i.productId,
                        name: i.name,
                        unitPrice: i.basePrice,
                        quantity: i.quantity,
                        modifiers: i.selectedModifiers,
                    })),
                },
            });
            navigate({ to: "/payment/$orderId", params: { orderId: order.id } });
        } catch (err) {
            setServerError(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
        } finally {
            setSubmitting(false);
        }
    };

    if (hydrated && items.length === 0) {
        return (
            <div dir="rtl" className="mx-auto max-w-md py-16 text-center">
                <div className="grid h-16 w-16 mx-auto place-items-center rounded-2xl bg-[var(--mist)] text-3xl">🛒</div>
                <h1 className="mt-4 text-2xl font-bold text-[var(--jade)]">السلة فارغة</h1>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">أضف أصناف من القائمة قبل إتمام الطلب.</p>
                <Link
                    to="/menu"
                    className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--jade)] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[var(--emerald-brand)]"
                >
                    تصفح القائمة
                </Link>
            </div>
        );
    }

    return (
        <div dir="rtl" className="mx-auto max-w-4xl">
            <header className="mb-8">
                <div className="text-[11px] font-bold uppercase tracking-[0.3em] text-[var(--ochre)]">Checkout</div>
                <h1 className="mt-2 font-serif text-3xl font-bold text-[var(--jade)] sm:text-4xl">إتمام الطلب</h1>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                    أكمل بياناتك واختر طريقة الدفع. سننتقل بك بعدها لصفحة الدفع لرفع إيصال الحوالة.
                </p>
            </header>

            <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1fr_320px]">
                {/* Form */}
                <div className="space-y-6">
                    <Card title="بيانات الزبون">
                        <Field label="الاسم الكامل" error={errors.name} required>
                            <input
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="input"
                                placeholder="مثال: أحمد الحرازي"
                                maxLength={120}
                            />
                        </Field>
                        <Field label="رقم الجوال" error={errors.phone} required>
                            <input
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                className="input"
                                placeholder="7XXXXXXXX"
                                inputMode="tel"
                                maxLength={30}
                            />
                        </Field>
                        <Field label="البريد الإلكتروني (اختياري)" error={errors.email}>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="input"
                                placeholder="you@example.com"
                                maxLength={255}
                            />
                        </Field>
                        <Field label="ملاحظات (اختياري)">
                            <textarea
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                className="input min-h-[80px] resize-y"
                                placeholder="مثال: بدون سكر، توصيل بعد العصر..."
                                maxLength={500}
                            />
                        </Field>
                    </Card>

                    <Card title="طريقة الدفع">
                        <div className="grid gap-3 sm:grid-cols-2">
                            <MethodCard
                                active={method === "jeeb"}
                                onClick={() => setMethod("jeeb")}
                                icon={<Wallet className="h-5 w-5" />}
                                title="محفظة جيب"
                                subtitle="Jeeb Wallet"
                            />
                            <MethodCard
                                active={method === "kuraimi"}
                                onClick={() => setMethod("kuraimi")}
                                icon={<Smartphone className="h-5 w-5" />}
                                title="الكريمي موبايل"
                                subtitle="Al-Kuraimi Mobile"
                            />
                        </div>
                    </Card>

                    {serverError && (
                        <div className="rounded-xl border border-[var(--crimson)]/30 bg-[var(--crimson)]/5 px-4 py-3 text-sm font-semibold text-[var(--crimson)]">
                            {serverError}
                        </div>
                    )}
                </div>

                {/* Summary */}
                <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
                    <div className="rounded-2xl border border-[var(--jade)]/15 bg-white p-5">
                        <h3 className="text-sm font-bold text-[var(--jade)]">ملخص الطلب</h3>
                        <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1 text-sm">
                            {items.map((i) => (
                                <div key={i.lineId} className="flex justify-between gap-2 border-b border-[var(--jade)]/5 pb-2 last:border-0">
                                    <span className="truncate text-[var(--jade)]">
                                        {i.name} <span className="text-[var(--muted-foreground)]">× {i.quantity}</span>
                                    </span>
                                    <span className="tabular-nums text-[var(--ochre)]">{formatPrice(i.basePrice * i.quantity)}</span>
                                </div>
                            ))}
                        </div>
                        <div className="mt-4 flex items-baseline justify-between border-t border-[var(--jade)]/10 pt-4">
                            <span className="text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]">
                                المجموع · {totalCount} صنف
                            </span>
                            <span className="font-serif text-2xl font-bold tabular-nums text-[var(--jade)]">
                                {formatPrice(totalPrice)}
                            </span>
                        </div>
                    </div>

                    <motion.button
                        type="submit"
                        disabled={submitting || !items.length}
                        whileTap={{ scale: 0.97 }}
                        className={cn(
                            "flex w-full items-center justify-center gap-2 rounded-full bg-[var(--jade)] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[var(--jade)]/30 transition-colors hover:bg-[var(--emerald-brand)]",
                            submitting && "opacity-70",
                        )}
                    >
                        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowLeft className="h-4 w-4" />}
                        متابعة للدفع
                    </motion.button>
                    <Link to="/menu" className="block text-center text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--ochre)]">
                        ← العودة للقائمة
                    </Link>
                </aside>
            </form>

            <style>{`
        .input {
          width: 100%;
          border-radius: 12px;
          background: white;
          border: 1px solid color-mix(in oklab, var(--jade) 15%, transparent);
          padding: 10px 14px;
          font-size: 14px;
          color: var(--jade);
          outline: none;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .input:focus { border-color: var(--ochre); box-shadow: 0 0 0 3px color-mix(in oklab, var(--ochre) 15%, transparent); }
      `}</style>
        </div>
    );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="rounded-2xl border border-[var(--jade)]/15 bg-white p-5 sm:p-6">
            <h2 className="mb-4 border-r-4 border-[var(--ochre)] pr-3 text-lg font-bold text-[var(--jade)]">{title}</h2>
            <div className="space-y-4">{children}</div>
        </section>
    );
}

function Field({
    label,
    error,
    required,
    children,
}: {
    label: string;
    error?: string;
    required?: boolean;
    children: React.ReactNode;
}) {
    return (
        <label className="block">
            <div className="mb-1.5 flex items-baseline justify-between">
                <span className="text-xs font-semibold text-[var(--jade)]">
                    {label} {required && <span className="text-[var(--crimson)]">*</span>}
                </span>
                {error && <span className="text-[11px] font-bold text-[var(--crimson)]">{error}</span>}
            </div>
            {children}
        </label>
    );
}

function MethodCard({
    active,
    onClick,
    icon,
    title,
    subtitle,
}: {
    active: boolean;
    onClick: () => void;
    icon: React.ReactNode;
    title: string;
    subtitle: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "flex items-center gap-3 rounded-xl border-2 p-4 text-right transition-all",
                active
                    ? "border-[var(--ochre)] bg-[var(--ochre)]/5 shadow-sm"
                    : "border-[var(--jade)]/15 bg-white hover:border-[var(--jade)]/40",
            )}
        >
            <span
                className={cn(
                    "grid h-10 w-10 place-items-center rounded-full",
                    active ? "bg-[var(--ochre)] text-white" : "bg-[var(--mist)] text-[var(--jade)]",
                )}
            >
                {icon}
            </span>
            <div className="flex-1">
                <div className="text-sm font-bold text-[var(--jade)]">{title}</div>
                <div className="text-[11px] uppercase tracking-wider text-[var(--muted-foreground)]">{subtitle}</div>
            </div>
            <span
                className={cn(
                    "h-4 w-4 shrink-0 rounded-full border-2",
                    active ? "border-[var(--ochre)] bg-[var(--ochre)]" : "border-[var(--jade)]/30",
                )}
            />
        </button>
    );
}
