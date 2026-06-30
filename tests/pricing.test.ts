import { describe, it, expect } from "vitest";
import { validateAndPriceOrder, PricingError, getProductById } from "@/lib/product-registry";

describe("validateAndPriceOrder — price tampering protection", () => {
    it("prices an item from the server registry, ignoring any client price", () => {
        const anyProduct = getProductById("cof-0");
        expect(anyProduct).toBeDefined();

        const { items, total } = validateAndPriceOrder([
            { productId: "cof-0", quantity: 2 },
        ]);

        expect(items).toHaveLength(1);
        expect(items[0].unitPrice).toBe(anyProduct!.basePrice);
        expect(items[0].lineTotal).toBe(anyProduct!.basePrice * 2);
        expect(total).toBe(anyProduct!.basePrice * 2);
    });

    it("rejects an unknown / tampered productId", () => {
        expect(() =>
            validateAndPriceOrder([{ productId: "does-not-exist", quantity: 1 }]),
        ).toThrow(PricingError);
    });

    it("rejects invalid quantities", () => {
        expect(() => validateAndPriceOrder([{ productId: "cof-0", quantity: 0 }])).toThrow(
            PricingError,
        );
        expect(() => validateAndPriceOrder([{ productId: "cof-0", quantity: 1.5 }])).toThrow(
            PricingError,
        );
        expect(() => validateAndPriceOrder([{ productId: "cof-0", quantity: 1000 }])).toThrow(
            PricingError,
        );
    });

    it("rejects an empty cart", () => {
        expect(() => validateAndPriceOrder([])).toThrow(PricingError);
    });

    it("rejects an unknown modifier id even if the product allows modifiers", () => {
        expect(() =>
            validateAndPriceOrder([{ productId: "cof-0", quantity: 1, modifierIds: ["not-a-real-modifier"] }]),
        ).toThrow(PricingError);
    });

    it("correctly adds a valid modifier price on top of the base price", () => {
        const product = getProductById("cof-0")!;
        const modifier = product.availableModifiers?.[0];
        expect(modifier).toBeDefined();

        const { items } = validateAndPriceOrder([
            { productId: "cof-0", quantity: 1, modifierIds: [modifier!.id] },
        ]);

        expect(items[0].unitPrice).toBe(product.basePrice + modifier!.price);
    });
});
