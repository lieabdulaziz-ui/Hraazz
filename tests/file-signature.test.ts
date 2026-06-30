import { describe, it, expect } from "vitest";
import { detectFileKind, fileMatchesDeclaredMime } from "@/lib/file-signature";

describe("file-signature — magic bytes validation", () => {
    it("detects a real PNG", () => {
        const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
        expect(detectFileKind(png)).toBe("image/png");
        expect(fileMatchesDeclaredMime(png, "image/png")).toBe(true);
    });

    it("detects a real JPEG", () => {
        const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
        expect(detectFileKind(jpeg)).toBe("image/jpeg");
        expect(fileMatchesDeclaredMime(jpeg, "image/jpg")).toBe(true); // normalized alias
    });

    it("detects a real PDF", () => {
        const pdf = Buffer.from("%PDF-1.7\n...");
        expect(detectFileKind(pdf)).toBe("application/pdf");
        expect(fileMatchesDeclaredMime(pdf, "application/pdf")).toBe(true);
    });

    it("rejects a fake/forged file — wrong bytes for the declared MIME type", () => {
        // An executable header (MZ) disguised with a declared image MIME type.
        const fakeExe = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]);
        expect(detectFileKind(fakeExe)).toBeNull();
        expect(fileMatchesDeclaredMime(fakeExe, "image/png")).toBe(false);
    });

    it("rejects a real image whose bytes don't match the mismatched declared type", () => {
        const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
        expect(fileMatchesDeclaredMime(png, "application/pdf")).toBe(false);
    });

    it("rejects an unsupported declared MIME type outright", () => {
        const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
        expect(fileMatchesDeclaredMime(png, "application/octet-stream")).toBe(false);
    });
});
