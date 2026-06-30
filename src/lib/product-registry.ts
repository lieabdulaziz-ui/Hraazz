import type { Product } from "@/hooks/useCart";

// Strictly hardcoded registry — no external items, no placeholders.
// "إضافات" (price 500) from the Extras category is exposed as a universal modifier.
export const UNIVERSAL_MODIFIERS = [
    { id: "extra", name: "إضافات", price: 500 },
];

const COFFEE: Record<string, number> = {
    "إسبريسو": 700, "ماكياتو": 1000, "أمريكانو": 1200, "دبل شوت": 1200,
    "إسبريسو ماكياتو": 1200, "لاتيه": 1300, "كابتشينو": 1300, "فلات وايت": 1300,
    "هوت شوكليت": 1300, "أمريكانو بالحليب": 1500, "لاتيه دبل": 1500,
    "كابتشينو دبل": 1500, "كورتادو": 1500, "كراميل ماكياتو": 1500,
    "موكا لاتيه": 1500, "سبانش لاتيه": 1500, "بيستاشيو لاتيه": 1500,
    "وايت موكا لاتيه": 1500, "روز لاتيه": 1800, "كراميل ماكياتو دبل": 1800,
    "موكا لاتيه دبل": 1800, "سبانش لاتيه دبل": 1800, "بيستاشيو لاتيه دبل": 1800,
    "وايت موكا دبل": 1800,
};

const DESSERTS: Record<string, number> = {
    "بستاشيو-كراميل-لوتس": 1000, "تارت جوز الهند": 1400, "كيك الفراولة": 1500,
    "كيك الكراميل": 1500, "وايت فورست": 1500, "بلاك فورست": 1500,
    "فطيرة التوت": 1500, "فطيرة الفراولة": 1500, "تارت الفواكه": 1500,
    "أوريو كيك": 1500, "تريليتشا": 1500, "مكس": 1500, "فطيرة التفاح": 1600,
    "جناش شوكولاتة": 1600, "براونيز": 1600, "نوتيلا كوكيز كيك": 2000,
    "تراميسو": 2000, "أوبرا": 2000, "كيكة الكوكيز": 2000,
    "براونيز مع آيسكريم": 2000, "كيكة كوكيز بستاشيو": 2400,
};

const CHIMNEY: Record<string, number> = {
    "تمور": 1200, "فراولة": 1300, "برتقال": 1500, "شوكولاتة سادة": 1500,
    "زنجبيل ونوتيلا": 1500, "شوكولاتة بيضاء": 1500, "كريمة ألوان": 1500,
    "ريد فيلفيت": 1500, "سينابون": 1500, "تشيمني باونتي": 1700, "كراميل": 1800,
    "لوتس": 2000, "ويفر مقرمش": 2000, "أوريو": 2000, "نوتيلا ولوز": 2000,
    "نوتيلا وفول سوداني": 2000, "مكس": 2000, "قهوة": 2000, "بوينو": 2000,
    "فواكه": 2500,
};

const PASTRIES: Record<string, number> = {
    "إنجلش كيك": 1200, "سينابون قرفة": 500, "مناقيش زعتر": 400,
    "فطائر جبن وزعتر": 500, "فطائر إيطالية": 600, "كب كيك": 300,
    "كب كيك فانيلا": 300, "كب كيك شوكولاتة": 500, "كب كيك بوينو": 500,
    "بسكويت لوز 1كجم": 6500, "بسكويت هيرشي 1كجم": 6500,
    "بسكويت نوتيلا 1كجم": 7000, "غريبة لوز 1كجم": 8000,
    "بسكويت كورن فليكس 1كجم": 12000, "شابورة أمريكانا 1كجم": 6500,
    "أصابع شابورة 1كجم": 6500, "كراوسون شوكولاتة": 600, "كراوسون سادة": 500,
    "كراوسون جبن سائل": 600, "كراوسون فيتا": 600,
};

const EXTRAS: Record<string, number> = {
    "آيسكريم": 800, "كيك آيسكريم": 1800, "ميني كيك آيسكريم": 7000, "إضافات": 500,
};

const GATEAU: Record<string, number> = {
    "كيكة فراولة 1كجم": 9000, "كراميل 1كجم": 9000, "أوريو 1كجم": 10000,
    "بلاك فورست 1كجم": 10000, "وايت فورست 1كجم": 10000, "جناش 1كجم": 11000,
    "بستاشيو 1كجم": 14000, "لوتس 1كجم": 14000,
};

const EXTRA_PASTRIES: Record<string, number> = {
    "دونات": 1000, "شابورة دايت 1كجم": 6500, "كراوسون فيتا إضافي": 600,
};

const ARABIC_COFFEE: Record<string, number> = {
    "قهوة قشر": 500, "طبق تمر": 500, "دلة صغيرة": 1500, "قهوة صنعانية": 1800,
    "دلة عمادي زنجبيل": 2500, "دلة كبيرة": 3000, "طبق مكسرات": 3000,
};

function toProducts(
    category: string,
    prefix: string,
    data: Record<string, number>,
    withModifiers: boolean,
): Product[] {
    return Object.entries(data).map(([name, basePrice], i) => ({
        id: `${prefix}-${i}`,
        name,
        basePrice,
        category,
        availableModifiers: withModifiers ? UNIVERSAL_MODIFIERS : undefined,
    }));
}

// Map category id -> product list (ids must match menu-categories.ts)
export const PRODUCT_REGISTRY: Record<string, Product[]> = {
    coffee: toProducts("coffee", "cof", COFFEE, true),
    "arabic": toProducts("arabic", "arb", ARABIC_COFFEE, false),
    desserts: toProducts("desserts", "des", DESSERTS, false),
    chimney: toProducts("chimney", "chm", CHIMNEY, false),
    pastries: toProducts("pastries", "pas", PASTRIES, false),
    "extra-pastries": toProducts("extra-pastries", "xps", EXTRA_PASTRIES, false),
    gateau: toProducts("gateau", "gat", GATEAU, false),
    extras: toProducts("extras", "ext", EXTRAS, false),
};

export const TOTAL_PRODUCT_COUNT = Object.values(PRODUCT_REGISTRY).reduce(
    (s, list) => s + list.length,
    0,
);

export function formatPrice(n: number) {
    return n.toLocaleString("en-US");
}

// -----------------------------------------------------------------------------
// Server-trusted lookups — used by createOrder to price items from the
// registry instead of trusting any price the client sends. Safe to import
// from server-only modules (this file has no browser-only APIs).
// -----------------------------------------------------------------------------

const ALL_PRODUCTS: Product[] = Object.values(PRODUCT_REGISTRY).flat();
const PRODUCT_BY_ID = new Map(ALL_PRODUCTS.map((p) => [p.id, p]));

export function getProductById(id: string): Product | undefined {
    return PRODUCT_BY_ID.get(id);
}

function getModifierById(product: Product, modifierId: string) {
    return product.availableModifiers?.find((m) => m.id === modifierId);
}

export type PriceableItemInput = {
    productId: string;
    quantity: number;
    modifierIds?: string[];
};

export type PricedItem = {
    productId: string;
    name: string;
    unitPrice: number;
    quantity: number;
    modifiers: { id: string; name: string; price: number }[];
    lineTotal: number;
};

export class PricingError extends Error {}

/**
 * Recomputes order items entirely from the server-side registry.
 * Ignores/rejects any price information from the client — only
 * productId, quantity, and modifier ids are trusted as input.
 */
export function validateAndPriceOrder(items: PriceableItemInput[]): {
    items: PricedItem[];
    total: number;
} {
    if (!Array.isArray(items) || items.length === 0) {
        throw new PricingError("السلة فارغة");
    }
    if (items.length > 200) {
        throw new PricingError("عدد العناصر كبير جدًا");
    }

    const priced: PricedItem[] = [];
    let total = 0;

    for (const raw of items) {
        const product = getProductById(raw.productId);
        if (!product) {
            throw new PricingError(`المنتج غير موجود: ${raw.productId}`);
        }
        if (!Number.isInteger(raw.quantity) || raw.quantity < 1 || raw.quantity > 99) {
            throw new PricingError(`كمية غير صالحة للمنتج: ${product.name}`);
        }
        const modifiers = (raw.modifierIds ?? []).map((mid) => {
            const m = getModifierById(product, mid);
            if (!m) throw new PricingError(`إضافة غير صالحة للمنتج: ${product.name}`);
            return m;
        });
        const modSum = modifiers.reduce((s, m) => s + m.price, 0);
        const unitPrice = product.basePrice + modSum;
        const lineTotal = unitPrice * raw.quantity;

        priced.push({
            productId: product.id,
            name: product.name,
            unitPrice,
            quantity: raw.quantity,
            modifiers,
            lineTotal,
        });
        total += lineTotal;
    }

    return { items: priced, total };
}
