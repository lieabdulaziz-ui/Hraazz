import { describe, it, expect } from "vitest";
import { claimFirstAdminInput, timingSafeEqual } from "@/lib/admin.functions";

describe("claimFirstAdmin — setup secret protection", () => {
    it("rejects a missing secret at the schema level", () => {
        expect(() => claimFirstAdminInput.parse({})).toThrow();
        expect(() => claimFirstAdminInput.parse({ secret: "" })).toThrow();
    });

    it("accepts a non-empty secret at the schema level (actual matching happens server-side)", () => {
        expect(() => claimFirstAdminInput.parse({ secret: "anything" })).not.toThrow();
    });

    it("timingSafeEqual correctly compares matching and non-matching secrets", () => {
        expect(timingSafeEqual("correct-secret", "correct-secret")).toBe(true);
        expect(timingSafeEqual("correct-secret", "wrong-secret")).toBe(false);
        expect(timingSafeEqual("", "")).toBe(true);
        expect(timingSafeEqual("short", "a-much-longer-string")).toBe(false);
    });
});
