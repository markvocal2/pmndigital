/** The model writes its answer as JSON, piece by piece. These read the parts that are already there. */

/** The `step` once it is complete. */
export const stepSoFar = (raw: string): string =>
  /"step"\s*:\s*"(\w+)"/.exec(raw)?.[1] ?? '';

/** The text of `reply` as far as it is written. */
export function replySoFar(raw: string): string {
  const m = /"reply"\s*:\s*"((?:[^"\\]|\\.)*)/s.exec(raw);
  if (!m) return '';
  // a \uXXXX escape may still be incomplete
  const s = m[1].replace(/\\u[0-9a-fA-F]{0,3}$/, '');
  try {
    return JSON.parse(`"${s.replace(/\n/g, '\\n')}"`) as string;
  } catch {
    return '';
  }
}

/** Whether `reply` is written to its end (other fields may follow). */
export const replyEnded = (raw: string): boolean =>
  /"reply"\s*:\s*"(?:[^"\\]|\\.)*"/s.test(raw);

const END = /(?:ค่ะ|คะ|ครับ)(?=\s)|[.!?](?=\s)|[。！？](?=.)|\n/g;

/**
 * Where the next piece to speak ends, or 0 while more text is needed. The first piece is short so that the
 * voice starts early; later ones are whole sentences, which sound better.
 */
export function nextCut(text: string, from: number): number {
  const rest = text.slice(from);
  const least = from ? 24 : 6;
  for (const m of rest.matchAll(END)) {
    const at = m.index + m[0].length;
    if (at >= least && rest.length - at >= 2) return from + at;
  }
  // no end of a sentence in sight. Thai has a space between phrases; other languages wait for a comma
  const thai = /[\u0E00-\u0E7F]/.test(rest);
  const long = thai ? (from ? 110 : 34) : from ? 150 : 60;
  if (rest.length < long + 12) return 0;
  // never next to a number ("28,000 บาท" stays together) or an English name ("ระบบ ERP")
  const gap = thai
    ? /(?<=[\u0E00-\u0E7F]{2})\s(?=[\u0E00-\u0E7F])/g
    : /(?<=[,;:])\s/g;
  for (const m of rest.matchAll(gap))
    if (m.index >= long - 14 && rest.length - m.index >= 2)
      return from + m.index;
  return 0;
}
