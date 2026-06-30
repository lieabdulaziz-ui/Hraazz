import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { itemSchema, createOrderInput, submitReceiptInput } from "@/lib/payment.functions";
import { validateAndPriceOrder, PricingError } from "@/lib/product-registry";

describe("createOrder input — productId is required", () => {
    it("rejects an item with no productId at the schema level", () => {
        expect(() => itemSchema.parse({ quantity: 1 })).toThrow();
    });

    it("rejects a full order payload missing productId on an item", () => {
        const payload = {
            customerName: "أحمد الحرازي",
            customerPhone: "777000000",
            paymentMethod: "jeeb",
            totalAmount: 1000,
            items: [{ quantity: 1 }],
        };
        expect(() => createOrderInput.parse(payload)).toThrow();
    });

    it("validateAndPriceOrder rejects a productId that doesn't exist in the registry", () => {
        expect(() => validateAndPriceOrder([{ productId: "", quantity: 1 }])).toThrow(PricingError);
    });
});

describe("submitReceipt input — transaction number basic validation", () => {
    it("rejects a missing/too-short transaction number", () => {
        const base = {
            orderId: "00000000-0000-0000-0000-000000000000",
            paymentMethod: "jeeb",
            fileName: "receipt.png",
            fileMime: "image/png",
            fileBase64: "AAAAAAAA",
        };
        expect(() => submitReceiptInput.parse({ ...base, transactionNumber: "" })).toThrow();
        expect(() => submitReceiptInput.parse({ ...base, transactionNumber: "12" })).toThrow();
        expect(() =>
            submitReceiptInput.parse({ ...base, transactionNumber: "TXN-12345" }),
        ).not.toThrow();
    });
});

describe("transaction_number duplicate protection — DB constraint present", () => {
    it("the security-hardening migration adds a UNIQUE constraint on transaction_number", () => {
        const migrationsDir = join(process.cwd(), "supabase", "migrations");
        const files = readdirSync(migrationsDir).filter((f) => f.endsWith(".sql"));
        const combined = files
            .map((f) => readFileSync(join(migrationsDir, f), "utf-8"))
            .join("\n");

        expect(combined).toMatch(
            /ADD CONSTRAINT payment_receipts_transaction_number_unique UNIQUE \(transaction_number\)/,
        );
    });

    // Note: the actual duplicate-rejection path in submitReceipt (the
    // pre-check query + the 23505 unique_violation fallback) talks to a
    // real Supabase instance and is intentionally not unit-tested here —
    // it requires either a live/staging database or a full Supabase client
    // mock, which is out of scope for this lightweight test suite. Cover
    // it with an integration/e2e test against a staging project before
    // production launch.
});
