/**
 * Limiteur à fenêtre glissante en mémoire.
 * Suffisant en local et comme première barrière ; en production multi-instances,
 * le compléter par un stockage partagé (voir docs/ARCHITECTURE.md §Anti-abus).
 */
export class RateLimiter {
  private hits = new Map<string, number[]>();
  constructor(private max: number, private windowMs: number) {}

  check(key: string, now = Date.now()): { allowed: boolean; retryAfterSec: number } {
    const from = now - this.windowMs;
    const list = (this.hits.get(key) ?? []).filter((t) => t > from);
    if (list.length >= this.max) {
      this.hits.set(key, list);
      const retryAfterSec = Math.max(1, Math.ceil(((list[0] ?? now) + this.windowMs - now) / 1000));
      return { allowed: false, retryAfterSec };
    }
    list.push(now);
    this.hits.set(key, list);
    if (this.hits.size > 10_000) this.gc(from);
    return { allowed: true, retryAfterSec: 0 };
  }

  private gc(from: number) {
    for (const [k, v] of this.hits) if (!v.some((t) => t > from)) this.hits.delete(k);
  }
}
