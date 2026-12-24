import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import {
  editMessageSchema,
  messageListQuerySchema,
  sendMessageSchema,
  type EditMessageInput,
  type MessageListQueryInput,
  type SendMessageInput,
} from '@cm/validation';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/request.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { MessagesService } from './messages.service';

@Roles('CUSTOMER', 'BUILDER')
@Controller()
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get('conversations/:conversationId/messages')
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Param('conversationId') conversationId: string,
    @Query(new ZodValidationPipe(messageListQuerySchema)) query: MessageListQueryInput,
  ) {
    return this.messagesService.list(user.userId, conversationId, query);
  }

  @Post('conversations/:conversationId/messages')
  send(
    @CurrentUser() user: AuthenticatedUser,
    @Param('conversationId') conversationId: string,
    @Body(new ZodValidationPipe(sendMessageSchema)) body: SendMessageInput,
  ) {
    return this.messagesService.send(user, conversationId, body);
  }

  @Patch('messages/:id')
  edit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(editMessageSchema)) body: EditMessageInput,
  ) {
    return this.messagesService.edit(user.userId, id, body);
  }

  @Delete('messages/:id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.messagesService.remove(user, id);
  }
}
