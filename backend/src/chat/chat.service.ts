import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { CmsService } from '../cms/cms.service';
import {
  ANSWER_SCHEMA,
  parseAnswer,
  recent,
  siteFacts,
  systemPrompt,
  withLanguage,
} from './chat.prompt';
import type { ChatAnswer, ChatTurn } from './chat.prompt';

/** ready = answers in seconds · waking = the model is being loaded (about a minute) · off = not reachable or not set up */
export type ChatState = 'ready' | 'waking' | 'off';

/** The server unloads the model after 30 idle minutes; count it as loaded a little less than that. */
const LOADED_MS = 25 * 60_000;
/** After a failure, answer "off" at once for this long instead of making every visitor wait. */
const PAUSE_MS = 60_000;
const ANSWER_MS = 30_000;
/** Cloudflare gives up on a request after 100 s; loading takes about 60. */
const WAKE_MS = 80_000;
/** The model serves 6 at a time, shared with chat.pmndigital.co; the site takes 2 and lets a few wait. */
const MAX_PARALLEL = 2;
const MAX_WAITING = 8;
/** Shown on the site when neither the settings nor the home content hold a number. */
const PHONE = '062-949-2351';

/**
 * The brain of the "ถาม PMN" chat: any OpenAI-compatible server (PMN's own DGX Spark through LiteLLM).
 * Off until CHAT_LLM_URL and CHAT_LLM_KEY are set; the chat window then works from the FAQ and still
 * takes messages for sales. Conversations are neither stored nor logged here.
 */
@Injectable()
export class ChatService {
  private readonly logger = new Logger('ChatService');
  private lastOk = 0;
  private pausedUntil = 0;
  private waking: Promise<void> | null = null;
  private running = 0;
  private readonly waiting: (() => void)[] = [];
  private prompt: { text: string; at: number } | null = null;

  constructor(private readonly cms: CmsService) {}

  private get url(): string {
    return (process.env.CHAT_LLM_URL || '').replace(/\/+$/, '');
  }

  state(now = Date.now()): ChatState {
    if (!this.url || !process.env.CHAT_LLM_KEY) return 'off';
    if (now - this.lastOk < LOADED_MS) return 'ready';
    return now < this.pausedUntil ? 'off' : 'waking';
  }

  /** Called when a visitor starts to type: loads the model while they read and type. */
  wake(): ChatState {
    const state = this.state();
    if (state === 'waking' && !this.waking) {
      this.waking = this.complete(
        [{ role: 'user', content: 'สวัสดี' }],
        WAKE_MS,
        1,
      )
        .then(() => undefined)
        .catch(() => undefined)
        .finally(() => (this.waking = null));
    }
    return state;
  }

  async reply(turns: ChatTurn[]): Promise<ChatAnswer> {
    if (this.wake() === 'waking') await this.waking;
    if (this.state() !== 'ready')
      throw new ServiceUnavailableException({ reason: 'off' });
    await this.slot();
    const t = Date.now();
    try {
      for (let i = 0; i < 2; i++) {
        const a = parseAnswer(
          await this.complete(withLanguage(recent(turns)), ANSWER_MS, 500),
          turns,
        );
        if (a) {
          this.logger.log(
            `answer ${Date.now() - t} ms, ${turns.length} turns, step ${a.step}`,
          );
          return a;
        }
      }
      throw new ServiceUnavailableException({ reason: 'unreadable' });
    } finally {
      const next = this.waiting.shift();
      if (next) next();
      else this.running--;
    }
  }

  private async slot(): Promise<void> {
    if (this.running < MAX_PARALLEL) {
      this.running++;
      return;
    }
    if (this.waiting.length >= MAX_WAITING)
      throw new ServiceUnavailableException({ reason: 'busy' });
    // the one who finishes hands its place over
    await new Promise<void>((go) => this.waiting.push(go));
  }

  private async complete(
    turns: ChatTurn[],
    ms: number,
    maxTokens: number,
  ): Promise<string> {
    try {
      const res = await fetch(`${this.url}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.CHAT_LLM_KEY}`,
        },
        body: JSON.stringify({
          model: process.env.CHAT_LLM_MODEL || 'qwen4-35b-a3b-uncensored',
          temperature: 0.2,
          max_tokens: maxTokens,
          messages: [
            { role: 'system', content: await this.system() },
            ...turns,
          ],
          response_format: {
            type: 'json_schema',
            json_schema: {
              name: 'answer',
              strict: true,
              schema: ANSWER_SCHEMA,
            },
          },
        }),
        signal: AbortSignal.timeout(ms),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      this.lastOk = Date.now();
      return body.choices?.[0]?.message?.content ?? '';
    } catch (e) {
      this.lastOk = 0;
      this.pausedUntil = Date.now() + PAUSE_MS;
      this.logger.warn(
        `model call failed: ${e instanceof Error ? e.message : String(e)}`,
      );
      throw new ServiceUnavailableException({ reason: 'off' });
    }
  }

  private async system(): Promise<string> {
    if (this.prompt && Date.now() - this.prompt.at < 60_000)
      return this.prompt.text;
    const [home, s] = await Promise.all([
      this.cms.getHome(),
      this.cms.getSettings(),
    ]);
    const data = (home.data ?? {}) as Record<string, any>;
    const text = systemPrompt(
      siteFacts(data, {
        phone: s.contactPhone || data.contact?.phone || PHONE,
        email: s.contactEmail || data.contact?.email || 'support@pmndigital.co',
      }),
    );
    this.prompt = { text, at: Date.now() };
    return text;
  }
}
