import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "@tanstack/react-router";
import { CreditCard } from "lucide-react";
import { useCart, calcLineTotal } from "@/hooks/useCart";
import { MENU_CATEGORIES } from "@/lib/menu-categories";
import { formatPrice } from "@/lib/product-registry";
import { cn } from "@/lib/utils";

const SPRING = { type: "spring" as const, stiffness: 300, damping: 22 };

type Props = {
    open: boolean;
    onClose: () => void;
};

const PREFIX_TO_CATEGORY: Record<string, string> = {
    cof: "coffee",
    arb: "arabic",
    des: "desserts",
    chm: "chimney",
    pas: "pastries",
    xps: "extra-pastries",
    gat: "gateau",
    ext: "extras",
};

export function CartDrawer({ open, onClose }: Props) {
    const { items, setQuantity, removeItem, clear, totalPrice, totalCount } =
        useCart();
    const navigate = useNavigate();

    const grouped = React.useMemo(() => {
        const map = new Map<string, typeof items>();
        for (const it of items) {
            const prefix = it.productId.split("-")[0];
            const catId = PREFIX_TO_CATEGORY[prefix] ?? "other";
            const list = map.get(catId) ?? [];
            list.push(it);
            map.set(catId, list);
        }
        return MENU_CATEGORIES
            .map((c) => ({ category: c, items: map.get(c.id) ?? [] }))
            .filter((g) => g.items.length > 0);
    }, [items]);

    React.useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    React.useEffect(() => {
        if (!open) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = prev;
        };
    }, [open]);

    const onCheckout = () => {
        if (!items.length) return;
        onClose();
        navigate({ to: "/checkout" });
    };

    return (
        <AnimatePresence>
            {open && (
                <>
                    <motion.div
                        key="backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        onClick={onClose}
                        className="fixed inset-0 z-40 bg-[var(--jade)]/40"
                        aria-hidden="true"
                    />
                    <motion.aside
                        key="sheet"
                        role="dialog"
                        aria-label="سلة الطلب"
                        initial={{ y: "100%" }}
                        animate={{ y: 0 }}
                        exit={{ y: "100%" }}
                        transition={SPRING}
                        drag="y"
                        dragConstraints={{ top: 0, bottom: 0 }}
                        dragElastic={0.2}
                        onDragEnd={(_, info) => {
                            if (info.offset.y > 120 || info.velocity.y > 600) onClose();
                        }}
                        className="fixed inset-x-0 bottom-0 z-50 flex max-h-[90vh] flex-col rounded-t-3xl border-t-2 border-x-2 border-[var(--jade)] bg-[var(--mist)] shadow-[0_-6px_0_0_var(--jade)]"
                    >
                        <div className="flex justify-center py-2">
                            <span className="h-1.5 w-12 rounded-full bg-[var(--jade)]/40" />
                        </div>

                        <div className="flex items-center justify-between gap-3 border-b-2 border-[var(--jade)] px-5 pb-3">
                            <div>
                                <div className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--emerald-brand)]">
                                    Haraaz · Al-Emadi · Sky Box
                                </div>
                                <h2 className="text-xl font-black text-[var(--jade)]">
                                    سلة الطلب
                                    <span className="ml-2 text-sm font-bold text-[var(--muted-foreground)]">
                                        ({totalCount})
                                    </span>
                                </h2>
                            </div>
                            <button
                                onClick={onClose}
                                className="rounded-lg border-2 border-[var(--jade)] bg-white px-3 py-1.5 text-sm font-black text-[var(--jade)] shadow-[0_4px_0_0_var(--jade)] transition-transform hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_var(--jade)] active:translate-y-1 active:shadow-[0_0_0_0_var(--jade)]"
                            >
                                إغلاق ✕
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto px-5 py-4">
                            {!items.length ? (
                                <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                                    <div className="grid h-16 w-16 place-items-center rounded-2xl border-2 border-[var(--jade)] bg-white text-2xl font-black text-[var(--jade)] shadow-[0_4px_0_0_var(--jade)]">
                                        ☕
                                    </div>
                                    <p className="mt-2 text-sm font-bold text-[var(--jade)]">
                                        السلة فارغة
                                    </p>
                                    <p className="text-xs text-[var(--muted-foreground)]">
                                        أضف من القائمة لبدء الطلب
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-5">
                                    {grouped.map((g) => (
                                        <section key={g.category.id}>
                                            <div className="mb-2 flex items-center gap-2">
                                                <span className="h-1.5 w-1.5 rounded-full bg-[var(--emerald-brand)]" />
                                                <h3 className="text-[11px] font-black uppercase tracking-[0.18em] text-[var(--jade)]">
                                                    {g.category.label} · {g.category.tagline}
                                                </h3>
                                            </div>
                                            <ul className="space-y-2">
                                                {g.items.map((it) => (
                                                    <CartLine
                                                        key={it.lineId}
                                                        item={it}
                                                        onInc={() => setQuantity(it.lineId, it.quantity + 1)}
                                                        onDec={() => setQuantity(it.lineId, it.quantity - 1)}
                                                        onRemove={() => removeItem(it.lineId)}
                                                    />
                                                ))}
                                            </ul>
                                        </section>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="border-t-2 border-[var(--jade)] bg-white px-5 pb-5 pt-4">
                            <div className="mb-3 flex items-baseline justify-between">
                                <span className="text-xs font-black uppercase tracking-[0.2em] text-[var(--muted-foreground)]">
                                    المجموع
                                </span>
                                <span className="text-2xl font-black tabular-nums text-[var(--jade)]">
                                    {formatPrice(totalPrice)}
                                </span>
                            </div>

                            <div className="flex gap-2">
                                <button
                                    onClick={clear}
                                    disabled={!items.length}
                                    className={cn(
                                        "rounded-lg border-2 border-[var(--jade)] bg-white px-3 py-2.5 text-sm font-black text-[var(--crimson)] shadow-[0_4px_0_0_var(--jade)] transition-transform",
                                        "hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_var(--jade)]",
                                        "active:translate-y-1 active:shadow-[0_0_0_0_var(--jade)]",
                                        "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-[0_4px_0_0_var(--jade)]",
                                    )}
                                >
                                    تفريغ
                                </button>
                                <motion.button
                                    onClick={onCheckout}
                                    disabled={!items.length}
                                    whileTap={{ scale: 0.96 }}
                                    transition={SPRING}
                                    className={cn(
                                        "flex-1 inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[var(--jade)] bg-[var(--emerald-brand)] px-3 py-2.5 text-sm font-black text-white shadow-[0_4px_0_0_var(--jade)] transition-transform",
                                        "hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_var(--jade)]",
                                        "active:translate-y-1 active:shadow-[0_0_0_0_var(--jade)]",
                                        "disabled:opacity-40 disabled:cursor-not-allowed",
                                    )}
                                >
                                    <CreditCard className="h-4 w-4" />
                                    متابعة للدفع
                                </motion.button>
                            </div>
                        </div>
                    </motion.aside>
                </>
            )}
        </AnimatePresence>
    );
}

function CartLine({
    item,
    onInc,
    onDec,
    onRemove,
}: {
    item: ReturnType<typeof useCart>["items"][number];
    onInc: () => void;
    onDec: () => void;
    onRemove: () => void;
}) {
    const total = calcLineTotal(item);
    const unit =
        item.basePrice + item.selectedModifiers.reduce((s, m) => s + m.price, 0);

    return (
        <motion.li
            layout
            transition={SPRING}
            className="flex items-center gap-3 rounded-xl border-2 border-[var(--jade)] bg-white p-3 shadow-[0_4px_0_0_var(--jade)]"
        >
            <div className="min-w-0 flex-1">
                <div dir="rtl" className="truncate text-sm font-extrabold text-[var(--jade)]">
                    {item.name}
                </div>
                {item.selectedModifiers.length > 0 && (
                    <div
                        dir="rtl"
                        className="mt-0.5 truncate text-[11px] font-bold text-[var(--ochre)]"
                    >
                        {item.selectedModifiers.map((m) => `+ ${m.name}`).join(" · ")}
                    </div>
                )}
                <div className="mt-0.5 text-[11px] font-bold tabular-nums text-[var(--muted-foreground)]">
                    {formatPrice(unit)} × {item.quantity} ={" "}
                    <span className="text-[var(--jade)]">{formatPrice(total)}</span>
                </div>
            </div>

            <div className="flex items-center gap-1.5">
                <Stepper onClick={onDec} ariaLabel="إنقاص">−</Stepper>
                <span className="grid h-9 min-w-9 place-items-center rounded-md border-2 border-[var(--jade)] bg-[var(--mist)] px-2 text-sm font-black tabular-nums text-[var(--jade)]">
                    {item.quantity}
                </span>
                <Stepper onClick={onInc} ariaLabel="زيادة">+</Stepper>
            </div>

            <button
                onClick={onRemove}
                aria-label="حذف"
                className="grid h-9 w-9 place-items-center rounded-md border-2 border-[var(--jade)] bg-white text-[var(--crimson)] shadow-[0_3px_0_0_var(--jade)] transition-transform hover:-translate-y-0.5 hover:shadow-[0_4px_0_0_var(--jade)] active:translate-y-1 active:shadow-[0_0_0_0_var(--jade)]"
            >
                ✕
            </button>
        </motion.li>
    );
}

function Stepper({
    onClick,
    ariaLabel,
    children,
}: {
    onClick: () => void;
    ariaLabel: string;
    children: React.ReactNode;
}) {
    return (
        <motion.button
            onClick={onClick}
            aria-label={ariaLabel}
            whileTap={{ scale: 0.9 }}
            transition={SPRING}
            className="grid h-9 w-9 place-items-center rounded-md border-2 border-[var(--jade)] bg-[var(--lime-brand)] text-lg font-black leading-none text-[var(--jade)] shadow-[0_3px_0_0_var(--jade)] transition-transform hover:-translate-y-0.5 hover:shadow-[0_4px_0_0_var(--jade)] active:translate-y-1 active:shadow-[0_0_0_0_var(--jade)]"
        >
            {children}
        </motion.button>
    );
}

export default CartDrawer;
