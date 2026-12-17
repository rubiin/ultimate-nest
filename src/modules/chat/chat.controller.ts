import { GenericController, LoggedInUser } from "@common/decorators/index.js";
import { User } from "@entities";
import { Can } from "@nestjs/authorization";
import { Get } from "@nestjs/common";

import { ChatService } from "./chat.service.js";

@GenericController("chat")
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get()
  @Can.Anyone()
  async getConversationForUser(@LoggedInUser() user: User) {
    return this.chatService.getConversationForUser(user);
  }
}
