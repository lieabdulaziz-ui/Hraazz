export type MenuCategory = {
    id: string;
    label: string;
    tagline: string;
    accent: "emerald" | "jade" | "lime" | "crimson" | "ochre" | "mist";
    glyph: string;
};

// 8 brand sections matching the product registry
export const MENU_CATEGORIES: MenuCategory[] = [
    { id: "coffee", label: "Coffee", tagline: "قهوة مختصة", accent: "jade", glyph: "ق" },
    { id: "arabic", label: "Arabic Coffee", tagline: "قهوة عربية ودلال", accent: "emerald", glyph: "ع" },
    { id: "desserts", label: "Desserts", tagline: "حلويات ومخبوزات حلوة", accent: "ochre", glyph: "ح" },
    { id: "chimney", label: "Chimney", tagline: "تشيمني كيك بنكهات", accent: "crimson", glyph: "ش" },
    { id: "pastries", label: "Pastries", tagline: "معجنات وبسكويت", accent: "ochre", glyph: "م" },
    { id: "extra-pastries", label: "Extra Pastries", tagline: "معجنات إضافية", accent: "lime", glyph: "إ" },
    { id: "gateau", label: "Gateau", tagline: "كيكات كيلو", accent: "crimson", glyph: "ك" },
    { id: "extras", label: "Extras", tagline: "آيسكريم وإضافات", accent: "emerald", glyph: "+" },
];
