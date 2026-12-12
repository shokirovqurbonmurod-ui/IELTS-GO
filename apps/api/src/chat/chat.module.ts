import { Module } from '@nestjs/common';
import { ChatController, ChatModerationController } from './chat.controller.js';
import { ChatService } from './chat.service.js';

@Module({ controllers: [ChatController, ChatModerationController], providers: [ChatService], exports: [ChatService] })
export class ChatModule {}
