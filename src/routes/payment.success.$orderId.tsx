import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { CheckCircle2, Clock, Home, Receipt } from "lucide-react";
import { getOrderForPayment } from "@/lib/payment.functions";
import { formatPrice } from "@/lib/product-registry";

export const Route = createFileRoute("/payment/success/$orderId")({
    head: () => ({
        meta: [
            { title: "تم إرسال الإيصال — Haraaz Coffee" },
            { name: "description", content: "تم استلام إيصال الدفع وهو قيد المراجعة." },
        ],
    }),
    component: SuccessPage,
});

function SuccessPage() {
    const { orderId } = useParams({ from: "/payment/success/$orderId" });
    const fetchOrder = useServerFn(getOrderForPayment);
    const { data } = useQuery({
        queryKey: ["order-success", orderId],
        queryFn: () => fetchOrder({ data: { orderId } }),
    });

    return (
        <div dir="rtl" className="mx-auto max-w-xl py-8">
            <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 18 }}
                className="rounded-3xl border border-[var(--emerald-brand)]/20 bg-white p-8 text-center shadow-lg shadow-[var(--emerald-brand)]/5"
            >
                <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.15, type: "spring", stiffness: 220, damping: 14 }}
                    className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[var(--emerald-brand)]/10"
                >
                    <CheckCircle2 className="h-12 w-12 text-[var(--emerald-brand)]" />
                </motion.div>

                <h1 className="mt-5 font-serif text-3xl font-bold text-[var(--jade)]">تم استلام إيصالك</h1>
                <p className="mt-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
                    شكراً لك، نحن نراجع الإيصال الآن. ستصلك رسالة تأكيد فور اعتماد الدفعة من فريقنا.
                </p>

                {data && (
                    <div className="mt-6 grid gap-3 rounded-2xl bg-[var(--mist)]/40 p-4 text-right">
                        <Row label="رقم الطلب" value={data.order.order_number} mono />
                        <Row label="الاسم" value={data.order.customer_name} />
                        <Row label="المبلغ" value={formatPrice(Number(data.order.total_amount))} highlight />
                        <Row
                            label="حالة الدفع"
                            value={
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ochre)]/10 px-3 py-1 text-xs font-bold text-[var(--ochre)]">
                                    <Clock className="h-3.5 w-3.5" /> قيد المراجعة
                                </span>
                            }
                        />
                    </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <Link
                        to="/"
                        className="inline-flex items-center gap-2 rounded-full bg-[var(--jade)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--emerald-brand)]"
                    >
                        <Home className="h-4 w-4" /> الرئيسية
                    </Link>
                    <Link
                        to="/menu"
                        className="inline-flex items-center gap-2 rounded-full border border-[var(--jade)]/20 px-5 py-2.5 text-sm font-bold text-[var(--jade)] hover:bg-[var(--mist)]/40"
                    >
                        <Receipt className="h-4 w-4" /> طلب جديد
                    </Link>
                </div>
            </motion.div>
        </div>
    );
}

function Row({
    label,
    value,
    mono,
    highlight,
}: {
    label: string;
    value: React.ReactNode;
    mono?: boolean;
    highlight?: boolean;
}) {
    return (
        <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">{label}</span>
            <span
                className={
                    (highlight ? "font-serif text-lg font-bold text-[var(--ochre)] " : "text-sm font-bold text-[var(--jade)] ") +
                    (mono ? "font-mono tabular-nums" : "")
                }
            >
                {value}
            </span>
        </div>
    );
}
