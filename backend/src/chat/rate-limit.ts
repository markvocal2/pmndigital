/** Sliding-window counter per key, kept in memory: one backend container serves the site. */
export class RateLimit {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly rules: { max: number; ms: number }[]) {}

  /** True when the call is allowed (and counted). */
  take(key: string, now = Date.now()): boolean {
    const longest = Math.max(...this.rules.map((r) => r.ms));
    if (this.hits.size > 5000) this.sweep(now - longest);
    const list = (this.hits.get(key) ?? []).filter((t) => t > now - longest);
    const ok = this.rules.every(
      (r) => list.filter((t) => t > now - r.ms).length < r.max,
    );
    if (ok) list.push(now);
    this.hits.set(key, list);
    return ok;
  }

  private sweep(before: number): void {
    for (const [k, v] of this.hits)
      if (!v.length || v[v.length - 1] <= before) this.hits.delete(k);
  }
}
