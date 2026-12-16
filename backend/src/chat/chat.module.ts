import { Module } from '@nestjs/common';
import { CmsModule } from '../cms/cms.module';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { VoiceService } from './voice.service';

@Module({
  imports: [CmsModule],
  controllers: [ChatController],
  providers: [ChatService, VoiceService],
})
export class ChatModule {}
