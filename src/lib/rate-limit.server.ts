// Lightweight in-memory rate limiter for public server functions.
//
// LIMITATION (documented, not hidden): this is per-process memory. It works
// correctly for a single long-running server instance (Node/Bun server,
// traditional VPS/container deployment). On serverless/edge platforms that
// spin up multiple isolated instances (e.g. Cloudflare Workers with many
// concurrent isolates), each instance has its own counters, so the *effective*
// limit becomes (limit × number of warm instances) rather than a hard global
// cap. For a hard distributed limit, a shared store (Upstash Redis, Supabase
// Postgres counter table, Cloudflare KV) would be required — intentionally
// not added here per "no heavy dependency without reason".
//
// This still meaningfully stops casual spam/bots/scripted abuse, which is
// the threat model asked for.

import { getRequest } from "@tanstack/react-start/server";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

// Periodic cleanup so the map doesn't grow unbounded under sustained traffic.
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
let lastCleanup = Date.now();
function maybeCleanup(now: number) {
    if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
    lastCleanup = now;
    for (const [key, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(key);
    }
}

export class RateLimitError extends Error {
    constructor(message = "عدد كبير من المحاولات، الرجاء المحاولة لاحقًا") {
        super(message);
    }
}

/**
 * Returns the best-effort client IP from request headers. Trusts the first
 * hop of X-Forwarded-For (set by the platform's edge/proxy in front of the
 * app) — falls back to a constant if unavailable (e.g. local dev), which
 * effectively rate-limits "all unidentified clients" together as a fallback
 * rather than disabling the limiter.
 */
function getClientKey(prefix: string): string {
    try {
        const request = getRequest();
        const xff = request?.headers?.get("x-forwarded-for");
        const realIp = request?.headers?.get("x-real-ip");
        const ip = (xff?.split(",")[0]?.trim() || realIp || "unknown-ip").slice(0, 64);
        return `${prefix}:${ip}`;
    } catch {
        return `${prefix}:unknown-ip`;
    }
}

/**
 * Throws RateLimitError if the caller (identified by IP) has exceeded
 * `limit` calls within `windowMs` for the given `bucketName`.
 */
export function enforceRateLimit(
    bucketName: string,
    options: { limit: number; windowMs: number } = { limit: 10, windowMs: 60_000 },
) {
    const now = Date.now();
    maybeCleanup(now);

    const key = getClientKey(bucketName);
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
        buckets.set(key, { count: 1, resetAt: now + options.windowMs });
        return;
    }

    if (existing.count >= options.limit) {
        throw new RateLimitError();
    }

    existing.count += 1;
}
