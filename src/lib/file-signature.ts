// Pure, dependency-free file-signature ("magic bytes") detection.
// Used to verify a file's *actual* content matches its declared MIME type,
// instead of trusting the client-supplied `fileMime` string alone.

export type DetectedKind = "image/jpeg" | "image/png" | "image/webp" | "application/pdf" | null;

function bytesStartWith(buf: Buffer, offset: number, sig: number[]): boolean {
    if (buf.length < offset + sig.length) return false;
    for (let i = 0; i < sig.length; i++) {
        if (buf[offset + i] !== sig[i]) return false;
    }
    return true;
}

/**
 * Inspects the first bytes of a buffer and returns the detected file kind
 * based on well-known magic-byte signatures, or null if none match.
 */
export function detectFileKind(buf: Buffer): DetectedKind {
    // JPEG: FF D8 FF
    if (bytesStartWith(buf, 0, [0xff, 0xd8, 0xff])) return "image/jpeg";

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (bytesStartWith(buf, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";

    // WEBP: "RIFF"....."WEBP"
    if (
        bytesStartWith(buf, 0, [0x52, 0x49, 0x46, 0x46]) &&
        bytesStartWith(buf, 8, [0x57, 0x45, 0x42, 0x50])
    ) {
        return "image/webp";
    }

    // PDF: "%PDF-"
    if (bytesStartWith(buf, 0, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf";

    return null;
}

const EQUIVALENT_MIME: Record<string, DetectedKind> = {
    "image/jpeg": "image/jpeg",
    "image/jpg": "image/jpeg",
    "image/png": "image/png",
    "image/webp": "image/webp",
    "application/pdf": "application/pdf",
};

/**
 * Returns true only if the buffer's real magic-byte signature matches the
 * declared MIME type (after normalizing image/jpg -> image/jpeg).
 */
export function fileMatchesDeclaredMime(buf: Buffer, declaredMime: string): boolean {
    const expected = EQUIVALENT_MIME[declaredMime.toLowerCase()];
    if (!expected) return false;
    return detectFileKind(buf) === expected;
}
