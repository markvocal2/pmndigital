import { Module } from '@nestjs/common';
import { CmsModule } from '../cms/cms.module';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';

@Module({
  imports: [CmsModule],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
