import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ChatService } from './chat.service';
import { ChatDto, TalkDto } from './dto';
import { RateLimit } from './rate-limit';
import { VoiceService } from './voice.service';

const MINUTE = 60_000;
/** 30 s at 16 kHz, 16 bit. */
const MAX_WAV = 1_000_000;
/** One voice speaks at a time and is twice as fast as speech, so two conversations fit. */
const MAX_TALKING = 2;

@Controller('public/chat')
export class ChatController {
  private readonly perVisitor = new RateLimit([
    { max: 12, ms: MINUTE },
    { max: 150, ms: 24 * 60 * MINUTE },
  ]);
  private readonly everyone = new RateLimit([{ max: 50, ms: MINUTE }]);

  private readonly ears = new RateLimit([
    { max: 25, ms: MINUTE },
    { max: 300, ms: 24 * 60 * MINUTE },
  ]);
  private readonly allEars = new RateLimit([{ max: 80, ms: MINUTE }]);
  private talking = 0;

  constructor(
    private readonly chat: ChatService,
    private readonly voice: VoiceService,
  ) {}

  /**
   * The window asks for the state when it opens. `?wake=1` comes with the first key the visitor types:
   * only then is the model loaded (45 GB on the DGX), not for everyone who just looks.
   */
  @Get()
  async open(@Query('wake') wake?: string, @Query('voice') voice?: string) {
    return {
      state: wake ? this.chat.wake() : this.chat.state(),
      // only a visitor who pressed the microphone or the speaker loads the speech models
      voice:
        wake && voice
          ? await this.voice.wake()
          : this.voice.enabled
            ? 'on'
            : 'off',
    };
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  reply(@Body() dto: ChatDto, @Req() req: Request) {
    limit(this.perVisitor.take(visitor(req)) && this.everyone.take('all'));
    return this.chat.reply(dto.messages);
  }

  /** One utterance (audio/wav, 16 kHz) to text. Also used for a name or a phone number, which never reach the AI. */
  @Post('hear')
  @HttpCode(HttpStatus.OK)
  async hear(@Req() req: Request, @Query('hint') hint = '') {
    limit(this.ears.take(visitor(req)) && this.allEars.take('all'));
    const parts: Buffer[] = [];
    let size = 0;
    for await (const part of req as AsyncIterable<Buffer>) {
      size += part.length;
      if (size > MAX_WAV)
        throw new HttpException('Too Large', HttpStatus.PAYLOAD_TOO_LARGE);
      parts.push(part);
    }
    if (size < 3000) return { text: '', lang: hint || 'th' };
    return this.voice.hear(
      Buffer.concat(parts),
      /^[a-z]{2}$/.test(hint) ? hint : '',
    );
  }

  /**
   * The answer with its voice, as server-sent events: `t` a piece of the reply, `a` sound (24 kHz 16-bit,
   * base64), `mute` the voice failed and the text goes on, `done` the whole answer, `fail` no answer.
   */
  @Post('talk')
  async talk(@Body() dto: TalkDto, @Req() req: Request, @Res() res: Response) {
    limit(this.perVisitor.take(visitor(req)) && this.everyone.take('all'));
    if (!this.voice.enabled || this.talking >= MAX_TALKING)
      throw new HttpException(
        { reason: 'busy' },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    this.talking++;
    const gone = new AbortController();
    res.on('close', () => gone.abort());
    const send = (o: object) => {
      if (!gone.signal.aborted) res.write(`data: ${JSON.stringify(o)}\n\n`);
    };
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    });
    let mute = false;
    let line = Promise.resolve();
    const say = (piece: string) => {
      line = line.then(async () => {
        send({ t: piece });
        if (mute || gone.signal.aborted) return;
        try {
          await this.voice.say(
            piece,
            dto.lang ?? '',
            (pcm) => send({ a: pcm.toString('base64') }),
            gone.signal,
          );
        } catch {
          mute = true;
          send({ mute: 1 });
        }
      });
    };
    try {
      const a = await this.chat.replyAloud(dto.messages, dto, say, gone.signal);
      await line;
      send({ done: a });
    } catch {
      await line;
      send({ fail: 1 });
    } finally {
      this.talking--;
      res.end();
    }
  }
}

function limit(ok: boolean): void {
  if (!ok)
    throw new HttpException('Too Many Requests', HttpStatus.TOO_MANY_REQUESTS);
}

/** Cloudflare's header first: the first X-Forwarded-For entry can be written by the caller. */
function visitor(req: Request): string {
  const h = (n: string) =>
    typeof req.headers[n] === 'string' ? req.headers[n] : '';
  return (
    h('cf-connecting-ip') ||
    h('x-forwarded-for').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'unknown'
  );
}
