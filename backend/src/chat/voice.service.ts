import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';

export type VoiceState = 'ready' | 'waking' | 'off';

/**
 * Ears and mouth of the "ถาม PMN" chat: the pmn-voice container on PMN's own DGX Spark, over WireGuard.
 * Off until CHAT_VOICE_URL and CHAT_VOICE_KEY are set; the window then has no microphone and works by typing.
 * Recordings go there and nowhere else, and are neither stored nor logged on either side.
 */
@Injectable()
export class VoiceService {
  private readonly logger = new Logger('VoiceService');

  private get url(): string {
    return (process.env.CHAT_VOICE_URL || '').replace(/\/+$/, '');
  }

  get enabled(): boolean {
    return !!this.url && !!process.env.CHAT_VOICE_KEY;
  }

  /** Loads the speech models when nobody used them for a while (about 35 s). */
  async wake(): Promise<VoiceState> {
    if (!this.enabled) return 'off';
    try {
      const res = await this.post('wake', undefined, AbortSignal.timeout(5000));
      const { state } = (await res.json()) as { state: string };
      return state === 'ready'
        ? 'ready'
        : state === 'loading'
          ? 'waking'
          : 'off';
    } catch (e) {
      this.warn('wake', e);
      return 'off';
    }
  }

  /** Speech to text. The language comes with it; `hint` is the one spoken so far. */
  async hear(
    wav: Buffer,
    hint: string,
  ): Promise<{ text: string; lang: string }> {
    try {
      const res = await this.post(
        `hear?hint=${encodeURIComponent(hint)}`,
        wav,
        AbortSignal.timeout(30_000),
      );
      const o = (await res.json()) as { text?: string; lang?: string };
      return {
        text: String(o.text ?? '').slice(0, 500),
        lang: String(o.lang ?? 'th').slice(0, 5),
      };
    } catch (e) {
      this.warn('hear', e);
      throw new ServiceUnavailableException({ reason: 'voice' });
    }
  }

  /** Text to speech: 24 kHz mono 16-bit samples, handed over while they are being made. */
  async say(
    text: string,
    lang: string,
    out: (pcm: Buffer) => void,
    signal: AbortSignal,
  ): Promise<void> {
    const res = await this.post(
      'say',
      JSON.stringify({ text, lang }),
      AbortSignal.any([signal, AbortSignal.timeout(60_000)]),
    );
    let odd: Buffer = Buffer.alloc(0);
    for await (const part of res.body as unknown as AsyncIterable<Uint8Array>) {
      const b = Buffer.concat([odd, part]);
      const even = b.length - (b.length % 2); // a sample may be cut between two reads
      odd = b.subarray(even);
      if (even) out(b.subarray(0, even));
    }
  }

  private async post(
    path: string,
    body: Buffer | string | undefined,
    signal: AbortSignal,
  ): Promise<Response> {
    const res = await fetch(`${this.url}/${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.CHAT_VOICE_KEY}`,
        'Content-Type':
          typeof body === 'string' ? 'application/json' : 'audio/wav',
      },
      body: typeof body === 'string' || !body ? body : new Uint8Array(body),
      signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
  }

  private warn(what: string, e: unknown): void {
    this.logger.warn(
      `${what} failed: ${e instanceof Error ? e.message : String(e)}`,
    );
  }
}
