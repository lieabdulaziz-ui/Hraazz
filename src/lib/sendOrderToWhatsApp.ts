import type { CartItem } from "@/hooks/useCart";
import { MENU_CATEGORIES } from "@/lib/menu-categories";
import { calcLineTotal } from "@/hooks/useCart";
import { formatPrice } from "@/lib/product-registry";

export type OrderMeta = {
    customerName?: string;
    note?: string;
    phoneNumber: string; // WhatsApp destination in international format, no '+' or spaces
    brand?: "Haraaz" | "Al-Emadi" | "Sky Box";
};

/**
 * Compiles cart items into a grouped, RTL-ready WhatsApp order message and
 * opens wa.me in a new tab. Items are grouped by category in registry order.
 */
export function sendOrderToWhatsApp(items: CartItem[], meta: OrderMeta) {
    if (!items.length) return;

    const byCategory = new Map<string, CartItem[]>();
    for (const it of items) {
        const list = byCategory.get(it.productId.split("-")[0]) ?? [];
        list.push(it);
        byCategory.set(it.productId.split("-")[0], list);
    }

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

    const lines: string[] = [];
    const brand = meta.brand ?? "Haraaz Coffee";
    lines.push(`*${brand}* — طلب جديد`);
    lines.push("──────────────");
    if (meta.customerName) lines.push(`👤 الاسم: ${meta.customerName}`);
    lines.push(`🕒 ${new Date().toLocaleString("ar", { hour12: false })}`);
    lines.push("");

    let grand = 0;
    for (const cat of MENU_CATEGORIES) {
        const prefix = Object.entries(PREFIX_TO_CATEGORY).find(
            ([, id]) => id === cat.id,
        )?.[0];
        if (!prefix) continue;
        const group = byCategory.get(prefix);
        if (!group?.length) continue;

        lines.push(`*${cat.label} — ${cat.tagline}*`);
        for (const it of group) {
            const total = calcLineTotal(it);
            grand += total;
            const mods = it.selectedModifiers.length
                ? " (" + it.selectedModifiers.map((m) => m.name).join("، ") + ")"
                : "";
            lines.push(
                `• ${it.name}${mods} × ${it.quantity} = ${formatPrice(total)}`,
            );
        }
        lines.push("");
    }

    lines.push("──────────────");
    lines.push(`*المجموع: ${formatPrice(grand)}*`);
    if (meta.note) {
        lines.push("");
        lines.push(`📝 ملاحظات: ${meta.note}`);
    }

    const text = encodeURIComponent(lines.join("\n"));
    const url = `https://wa.me/${meta.phoneNumber}?text=${text}`;
    if (typeof window !== "undefined") {
        window.open(url, "_blank", "noopener,noreferrer");
    }
    return url;
}
