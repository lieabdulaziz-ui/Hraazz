import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";
import { MENU_CATEGORIES, type MenuCategory } from "@/lib/menu-categories";
import {
    PRODUCT_REGISTRY,
    UNIVERSAL_MODIFIERS,
    formatPrice,
} from "@/lib/product-registry";
import { useCart, type Product, type Modifier } from "@/hooks/useCart";
import { cn } from "@/lib/utils";

const SPRING = { type: "spring" as const, stiffness: 280, damping: 24 };

export function MainMenuContainer({
    initialCategoryId,
}: {
    initialCategoryId?: string;
}) {
    const initial = Math.max(
        0,
        MENU_CATEGORIES.findIndex((c) => c.id === initialCategoryId),
    );
    const [index, setIndex] = React.useState(initial === -1 ? 0 : initial);
    const tabsRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        tabsRef.current
            ?.querySelector<HTMLButtonElement>(`[data-tab-index="${index}"]`)
            ?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }, [index]);

    const active = MENU_CATEGORIES[index];
    const products = PRODUCT_REGISTRY[active.id] ?? [];

    return (
        <section dir="rtl" className="w-full">
            {/* Category pills */}
            <div
                ref={tabsRef}
                className="flex gap-2.5 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
                {MENU_CATEGORIES.map((cat, i) => {
                    const isActive = i === index;
                    return (
                        <button
                            key={cat.id}
                            data-tab-index={i}
                            onClick={() => setIndex(i)}
                            aria-pressed={isActive}
                            className={cn(
                                "shrink-0 whitespace-nowrap rounded-full px-5 py-2 text-sm font-semibold transition-all",
                                isActive
                                    ? "bg-[var(--jade)] text-white shadow-md shadow-[var(--jade)]/20"
                                    : "bg-white text-[var(--muted-foreground)] border border-[var(--jade)]/15 hover:border-[var(--jade)]/50 hover:text-[var(--jade)]",
                            )}
                        >
                            <span className="ml-1.5 text-base">{cat.glyph}</span>
                            {cat.label}
                        </button>
                    );
                })}
            </div>

            {/* Section title */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={active.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={SPRING}
                >
                    <div className="mb-5 mt-2 flex items-end justify-between gap-3">
                        <div className="flex items-center gap-3 border-r-4 border-[var(--ochre)] pr-3">
                            <div>
                                <h2 className="text-xl font-bold leading-tight text-[var(--jade)] sm:text-2xl">
                                    {active.label}
                                </h2>
                                <p className="mt-0.5 text-xs text-[var(--muted-foreground)] sm:text-sm">
                                    {active.tagline}
                                </p>
                            </div>
                        </div>
                        <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--ochre)]">
                            {products.length} صنف
                        </span>
                    </div>

                    {/* Product list */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {products.map((p) => (
                            <ProductRow key={p.id} product={p} />
                        ))}
                    </div>
                </motion.div>
            </AnimatePresence>
        </section>
    );
}

function ProductRow({ product }: { product: Product }) {
    const { addItem } = useCart();
    const [selected, setSelected] = React.useState<Modifier[]>([]);
    const [pulse, setPulse] = React.useState(0);
    const [expanded, setExpanded] = React.useState(false);

    const hasMods = (product.availableModifiers?.length ?? 0) > 0;
    const liveTotal =
        product.basePrice + selected.reduce((s, m) => s + m.price, 0);

    const toggleMod = (m: Modifier) =>
        setSelected((cur) =>
            cur.find((x) => x.id === m.id)
                ? cur.filter((x) => x.id !== m.id)
                : [...cur, m],
        );

    const onAdd = () => {
        addItem(product, selected, 1);
        setPulse((n) => n + 1);
        setSelected([]);
        setExpanded(false);
    };

    return (
        <motion.div
            layout
            transition={SPRING}
            className="group rounded-2xl border border-[var(--jade)]/10 bg-white p-4 transition-all hover:border-[var(--ochre)]/50 hover:shadow-sm"
        >
            <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-bold text-[var(--jade)]">
                        {product.name}
                    </h3>
                    {hasMods && (
                        <button
                            onClick={() => setExpanded((e) => !e)}
                            className="mt-1 text-[11px] font-medium text-[var(--muted-foreground)] hover:text-[var(--ochre)]"
                        >
                            {expanded ? "إخفاء الإضافات" : `${product.availableModifiers!.length} إضافات متاحة`}
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-3">
                    <div className="flex flex-col items-end leading-none">
                        <span className="text-base font-bold text-[var(--ochre)]">
                            {formatPrice(liveTotal).replace(/[^\d,]/g, "")}
                        </span>
                        <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                            ر.ي
                        </span>
                    </div>

                    <motion.button
                        key={pulse}
                        onClick={onAdd}
                        whileTap={{ scale: 0.9 }}
                        transition={SPRING}
                        aria-label="أضف إلى السلة"
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--jade)] text-white shadow-sm shadow-[var(--jade)]/30 transition-colors hover:bg-[var(--emerald-brand)]"
                    >
                        <Plus className="h-5 w-5" strokeWidth={2.5} />
                    </motion.button>
                </div>
            </div>

            <AnimatePresence initial={false}>
                {hasMods && expanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                    >
                        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--jade)]/10 pt-3">
                            {product.availableModifiers!.map((m) => {
                                const on = !!selected.find((x) => x.id === m.id);
                                return (
                                    <button
                                        key={m.id}
                                        onClick={() => toggleMod(m)}
                                        className={cn(
                                            "rounded-full px-3 py-1 text-[11px] font-semibold transition-all",
                                            on
                                                ? "bg-[var(--ochre)] text-white"
                                                : "bg-[var(--mist)]/50 text-[var(--jade)] hover:bg-[var(--mist)]",
                                        )}
                                    >
                                        + {m.name} · {formatPrice(m.price)}
                                    </button>
                                );
                            })}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

export { UNIVERSAL_MODIFIERS };
export default MainMenuContainer;
