import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { ChatService } from './chat.service';
import { ChatDto } from './dto';
import { RateLimit } from './rate-limit';

const MINUTE = 60_000;

@Controller('public/chat')
export class ChatController {
  private readonly perVisitor = new RateLimit([
    { max: 12, ms: MINUTE },
    { max: 150, ms: 24 * 60 * MINUTE },
  ]);
  private readonly everyone = new RateLimit([{ max: 50, ms: MINUTE }]);

  constructor(private readonly chat: ChatService) {}

  /** Asked when the window opens; starts loading the model when it is asleep. */
  @Get()
  open() {
    return { state: this.chat.wake() };
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  reply(@Body() dto: ChatDto, @Req() req: Request) {
    if (!this.perVisitor.take(visitor(req)) || !this.everyone.take('all')) {
      throw new HttpException(
        'Too Many Requests',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return this.chat.reply(dto.messages);
  }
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
