import * as React from "react";
import { createFileRoute, useNavigate, Link, useParams } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Copy, Loader2, Upload, CheckCircle2, FileText, Image as ImageIcon, Wallet, Smartphone } from "lucide-react";
import { formatPrice } from "@/lib/product-registry";
import { getOrderForPayment, submitReceipt } from "@/lib/payment.functions";
import { useCart } from "@/hooks/useCart";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/payment/$orderId")({
    head: () => ({
        meta: [
            { title: "دفع الطلب — Haraaz Coffee" },
            { name: "description", content: "حوّل المبلغ وارفع الإيصال لاعتماد طلبك." },
        ],
    }),
    component: PaymentPage,
});

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"];

function PaymentPage() {
    const { orderId } = useParams({ from: "/payment/$orderId" });
    const navigate = useNavigate();
    const fetchOrder = useServerFn(getOrderForPayment);
    const submitFn = useServerFn(submitReceipt);
    const { clear } = useCart();

    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["order-payment", orderId],
        queryFn: () => fetchOrder({ data: { orderId } }),
    });

    const [file, setFile] = React.useState<File | null>(null);
    const [txn, setTxn] = React.useState("");
    const [notes, setNotes] = React.useState("");
    const [fileError, setFileError] = React.useState<string | null>(null);
    const [submitting, setSubmitting] = React.useState(false);
    const [serverError, setServerError] = React.useState<string | null>(null);

    const onFile = (f: File | null) => {
        setFileError(null);
        if (!f) return setFile(null);
        if (!ALLOWED.includes(f.type)) return setFileError("نوع الملف غير مدعوم (JPG / PNG / WEBP / PDF فقط)");
        if (f.size > MAX_BYTES) return setFileError("حجم الملف أكبر من 5 ميجابايت");
        setFile(f);
    };

    const copy = (s: string) => navigator.clipboard?.writeText(s);

    const onSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setServerError(null);
        if (!file) return setFileError("ارفع صورة الإيصال أو ملف PDF");
        if (txn.trim().length < 3) return setServerError("أدخل رقم الحوالة");
        setSubmitting(true);
        try {
            const b64: string = await new Promise((res, rej) => {
                const r = new FileReader();
                r.onload = () => res(String(r.result));
                r.onerror = () => rej(new Error("تعذر قراءة الملف"));
                r.readAsDataURL(file);
            });
            await submitFn({
                data: {
                    orderId,
                    paymentMethod: data!.order.payment_method as "jeeb" | "kuraimi",
                    transactionNumber: txn.trim(),
                    customerNotes: notes.trim() || undefined,
                    fileName: file.name,
                    fileMime: file.type,
                    fileBase64: b64,
                },
            });
            clear();
            navigate({ to: "/payment/success/$orderId", params: { orderId } });
        } catch (err) {
            setServerError(err instanceof Error ? err.message : "تعذر إرسال الإيصال");
        } finally {
            setSubmitting(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-[var(--jade)]" />
            </div>
        );
    }
    if (error || !data) {
        return (
            <div dir="rtl" className="mx-auto max-w-md py-16 text-center">
                <h1 className="text-2xl font-bold text-[var(--crimson)]">الطلب غير موجود</h1>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">تأكد من الرابط أو ابدأ طلباً جديداً.</p>
                <Link to="/menu" className="mt-6 inline-block rounded-full bg-[var(--jade)] px-6 py-2.5 text-sm font-semibold text-white">
                    العودة للقائمة
                </Link>
            </div>
        );
    }

    const { order, merchant, hasReceipt } = data;
    const isJeeb = order.payment_method === "jeeb";

    if (order.payment_status === "paid") {
        return (
            <div dir="rtl" className="mx-auto max-w-md py-16 text-center">
                <CheckCircle2 className="mx-auto h-16 w-16 text-[var(--emerald-brand)]" />
                <h1 className="mt-4 text-2xl font-bold text-[var(--jade)]">تم اعتماد دفعتك</h1>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">طلب رقم {order.order_number}</p>
            </div>
        );
    }

    return (
        <div dir="rtl" className="mx-auto max-w-4xl">
            <header className="mb-8">
                <div className="text-[11px] font-bold uppercase tracking-[0.3em] text-[var(--ochre)]">Payment</div>
                <h1 className="mt-2 font-serif text-3xl font-bold text-[var(--jade)] sm:text-4xl">إتمام الدفع</h1>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                    طلب رقم <span className="font-bold text-[var(--jade)]">{order.order_number}</span> — حوّل المبلغ وارفع الإيصال.
                </p>
            </header>

            <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
                {/* Instructions */}
                <section className="space-y-4">
                    <div className="overflow-hidden rounded-2xl border border-[var(--jade)]/15 bg-white">
                        <div className="flex items-center gap-3 border-b border-[var(--jade)]/10 bg-[var(--mist)]/30 p-4">
                            <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--ochre)] text-white">
                                {isJeeb ? <Wallet className="h-5 w-5" /> : <Smartphone className="h-5 w-5" />}
                            </span>
                            <div>
                                <h2 className="text-base font-bold text-[var(--jade)]">
                                    {isJeeb ? "محفظة جيب · Jeeb" : "الكريمي موبايل · Al-Kuraimi"}
                                </h2>
                                <p className="text-xs text-[var(--muted-foreground)]">حوّل المبلغ التالي ثم ارفع الإيصال</p>
                            </div>
                        </div>

                        <div className="space-y-4 p-5">
                            <InfoRow label="المبلغ المطلوب">
                                <span className="font-serif text-2xl font-bold tabular-nums text-[var(--ochre)]">
                                    {formatPrice(Number(order.total_amount))}
                                </span>
                            </InfoRow>
                            {merchant && (
                                <>
                                    <InfoRow label="اسم صاحب الحساب">
                                        <CopyValue value={merchant.account_name} onCopy={() => copy(merchant.account_name)} />
                                    </InfoRow>
                                    <InfoRow label="رقم الحساب">
                                        <CopyValue
                                            value={merchant.account_number}
                                            onCopy={() => copy(merchant.account_number)}
                                            mono
                                        />
                                    </InfoRow>
                                    {merchant.instructions && (
                                        <div className="rounded-xl bg-[var(--mist)]/40 p-3 text-xs leading-relaxed text-[var(--jade)]">
                                            {merchant.instructions}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>

                    <ol className="rounded-2xl border border-[var(--jade)]/10 bg-white p-5 text-sm leading-relaxed text-[var(--jade)]">
                        <li className="mb-2">
                            <Step n={1} /> افتح تطبيق <b>{isJeeb ? "Jeeb" : "الكريمي موبايل"}</b> وحوّل المبلغ بالضبط للحساب أعلاه.
                        </li>
                        <li className="mb-2">
                            <Step n={2} /> احفظ صورة من إشعار التحويل (Screenshot) أو ملف PDF للإيصال.
                        </li>
                        <li>
                            <Step n={3} /> ارفع الإيصال وأدخل رقم الحوالة في النموذج، ثم اضغط إرسال.
                        </li>
                    </ol>
                </section>

                {/* Upload form */}
                <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-[var(--jade)]/15 bg-white p-5">
                    <h2 className="border-r-4 border-[var(--ochre)] pr-3 text-lg font-bold text-[var(--jade)]">رفع إيصال الدفع</h2>

                    {hasReceipt && (
                        <div className="rounded-xl border border-[var(--ochre)]/30 bg-[var(--ochre)]/5 p-3 text-xs font-semibold text-[var(--jade)]">
                            لاحظنا إنه تم رفع إيصال سابق لهذا الطلب — يمكنك رفع إيصال إضافي إذا كان السابق غير واضح.
                        </div>
                    )}

                    <FileDrop file={file} onFile={onFile} error={fileError} />

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[var(--jade)]">
                            رقم الحوالة <span className="text-[var(--crimson)]">*</span>
                        </label>
                        <input
                            value={txn}
                            onChange={(e) => setTxn(e.target.value)}
                            className="w-full rounded-xl border border-[var(--jade)]/15 bg-white px-4 py-2.5 text-sm font-mono text-[var(--jade)] outline-none focus:border-[var(--ochre)] focus:ring-2 focus:ring-[var(--ochre)]/15"
                            placeholder="مثال: 123456789"
                            maxLength={80}
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[var(--jade)]">ملاحظات (اختياري)</label>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="min-h-[70px] w-full resize-y rounded-xl border border-[var(--jade)]/15 bg-white px-4 py-2.5 text-sm text-[var(--jade)] outline-none focus:border-[var(--ochre)] focus:ring-2 focus:ring-[var(--ochre)]/15"
                            maxLength={500}
                        />
                    </div>

                    {serverError && (
                        <div className="rounded-xl border border-[var(--crimson)]/30 bg-[var(--crimson)]/5 px-3 py-2 text-sm font-semibold text-[var(--crimson)]">
                            {serverError}
                        </div>
                    )}

                    <motion.button
                        whileTap={{ scale: 0.97 }}
                        type="submit"
                        disabled={submitting}
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--jade)] px-6 py-3 text-sm font-bold text-white shadow-md shadow-[var(--jade)]/30 transition-colors hover:bg-[var(--emerald-brand)] disabled:opacity-70"
                    >
                        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                        إرسال الإيصال
                    </motion.button>
                </form>
            </div>
        </div>
    );
}

function Step({ n }: { n: number }) {
    return (
        <span className="me-2 inline-grid h-6 w-6 place-items-center rounded-full bg-[var(--jade)] text-[11px] font-bold text-white">
            {n}
        </span>
    );
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">{label}</span>
            <div className="text-left">{children}</div>
        </div>
    );
}

function CopyValue({ value, onCopy, mono }: { value: string; onCopy: () => void; mono?: boolean }) {
    const [copied, setCopied] = React.useState(false);
    const click = () => {
        onCopy();
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
    };
    return (
        <button
            type="button"
            onClick={click}
            className={cn(
                "group inline-flex items-center gap-2 rounded-lg bg-[var(--mist)]/40 px-3 py-1.5 text-sm font-bold text-[var(--jade)] transition-colors hover:bg-[var(--mist)]",
                mono && "font-mono tabular-nums",
            )}
        >
            <span>{value}</span>
            {copied ? <CheckCircle2 className="h-4 w-4 text-[var(--emerald-brand)]" /> : <Copy className="h-4 w-4 opacity-60" />}
        </button>
    );
}

function FileDrop({
    file,
    onFile,
    error,
}: {
    file: File | null;
    onFile: (f: File | null) => void;
    error: string | null;
}) {
    const inputRef = React.useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = React.useState(false);

    return (
        <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--jade)]">
                إيصال الدفع <span className="text-[var(--crimson)]">*</span>
            </label>
            <div
                onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    onFile(e.dataTransfer.files?.[0] ?? null);
                }}
                onClick={() => inputRef.current?.click()}
                className={cn(
                    "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors",
                    dragging
                        ? "border-[var(--ochre)] bg-[var(--ochre)]/5"
                        : file
                            ? "border-[var(--emerald-brand)] bg-[var(--emerald-brand)]/5"
                            : "border-[var(--jade)]/25 bg-[var(--mist)]/20 hover:border-[var(--jade)]/50",
                )}
            >
                {file ? (
                    <>
                        <div className="grid h-10 w-10 place-items-center rounded-full bg-[var(--emerald-brand)] text-white">
                            {file.type === "application/pdf" ? <FileText className="h-5 w-5" /> : <ImageIcon className="h-5 w-5" />}
                        </div>
                        <div className="text-sm font-bold text-[var(--jade)]">{file.name}</div>
                        <div className="text-[11px] text-[var(--muted-foreground)]">
                            {(file.size / 1024).toFixed(0)} KB · اضغط لتغيير الملف
                        </div>
                    </>
                ) : (
                    <>
                        <Upload className="h-6 w-6 text-[var(--jade)]/60" />
                        <div className="text-sm font-bold text-[var(--jade)]">اسحب الإيصال هنا أو اضغط للرفع</div>
                        <div className="text-[11px] text-[var(--muted-foreground)]">JPG / PNG / WEBP / PDF — حتى 5 ميجابايت</div>
                    </>
                )}
                <input
                    ref={inputRef}
                    type="file"
                    className="hidden"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => onFile(e.target.files?.[0] ?? null)}
                />
            </div>
            {error && <p className="mt-1.5 text-[11px] font-bold text-[var(--crimson)]">{error}</p>}
        </div>
    );
}
