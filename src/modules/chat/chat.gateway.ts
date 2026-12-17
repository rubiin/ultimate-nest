import { LoggedInUser } from "@common/decorators/index.js";
import { WsValidationPipe } from "@common/pipes/index.js";
import { User } from "@entities";
import { WsAuthenticator } from "@nestjs/authentication";
import { Logger, UnauthorizedException, UsePipes } from "@nestjs/common";
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit } from "@nestjs/websockets";
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Namespace, Socket } from "socket.io";

import { ChatService } from "./chat.service.js";
import { CreateChatDto, MessageSeenDto } from "./dto/index.js";
import { SocketConnectionService } from "./socket-connection.service.js";

@UsePipes(WsValidationPipe)
@WebSocketGateway({
  namespace: "chat",
})
export class ChatGateway implements OnGatewayConnection, OnGatewayInit, OnGatewayDisconnect {
  @WebSocketServer() server!: Namespace;
  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly connectionService: SocketConnectionService,
    private readonly chatService: ChatService,
    private readonly wsAuthenticator: WsAuthenticator,
  ) {}

  async handleConnection(client: Socket) {
    const result = await this.wsAuthenticator.authenticateConnection(client);
    const user = result?.user as User | undefined;

    if (!user) return;

    this.connectionService.saveConnection({
      connectedUser: user,
      socketId: client.id,
    });

    this.logger.log(`🔗 Client connected: ${user.firstName}`);

    return this.server.emit("onlineUsers", this.connectionService.getAllOnlineUSers());
  }

  afterInit() {
    this.logger.log(`💬 Websocket Gateway initialized ${this.server.name} `);
  }

  handleDisconnect(client: Socket) {
    this.connectionService.deleteBySocketId(client.id);
    this.disconnect(client);
  }

  @SubscribeMessage("send")
  async create(
    @MessageBody() createChatDto: CreateChatDto,
    @ConnectedSocket()
    _client: Socket,
    @LoggedInUser()
    user: User,
  ) {
    const receiver = this.connectionService.findBySocketId(createChatDto.to);

    await this.chatService.sendMessage({
      message: createChatDto.message,
      users: [user, receiver],
    });
    _client.to(createChatDto.to).emit("receive", createChatDto.message);

    return createChatDto;
  }

  @SubscribeMessage("markAsSeen")
  async markAsSeen(
    @MessageBody() markAsSeenDto: MessageSeenDto,
    @ConnectedSocket()
    client: Socket,
  ) {
    const sender = this.connectionService.findBySocketId(client.id);
    const receiver = this.connectionService.findBySocketId(markAsSeenDto.receiver);

    await this.chatService.markMessagesAsSeen(sender.id, receiver.id);
  }

  private disconnect(socket: Socket) {
    socket.emit("Error", new UnauthorizedException());
    socket.disconnect();
  }
}
