import { User } from "@entities";
import { createMock } from "@golevelup/ts-vitest";
import { WsAuthenticator } from "@nestjs/authentication";
import { Namespace, Socket } from "socket.io";

import { ChatGateway } from "./chat.gateway.js";
import { ChatService } from "./chat.service.js";
import { SocketConnectionService } from "./socket-connection.service.js";

describe("chatGateway", () => {
  const connectionService = createMock<SocketConnectionService>();
  const chatService = createMock<ChatService>();
  const wsAuthenticator = createMock<WsAuthenticator>();
  const gateway = new ChatGateway(connectionService, chatService, wsAuthenticator);
  gateway.server = createMock<Namespace>();

  const buildClient = () =>
    createMock<Socket>({
      disconnect: vi.fn<Socket["disconnect"]>(),
      emit: vi.fn<Socket["emit"]>(),
      handshake: { headers: { authorization: "some-token" } },
      id: "socket-1",
    });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registers the connection for an authenticated user", async () => {
    const user = new User({ firstName: "a", id: 1 });
    wsAuthenticator.authenticateConnection.mockResolvedValue({ user } as never);
    const client = buildClient();

    await gateway.handleConnection(client);

    expect(connectionService.saveConnection).toHaveBeenCalledWith({
      connectedUser: user,
      socketId: "socket-1",
    });
    expect(client.disconnect).not.toHaveBeenCalled();
  });

  it("does not register when authentication fails", async () => {
    wsAuthenticator.authenticateConnection.mockResolvedValue(null as never);
    const client = buildClient();

    await gateway.handleConnection(client);

    expect(connectionService.saveConnection).not.toHaveBeenCalled();
  });

  it("does not register when no user is returned", async () => {
    wsAuthenticator.authenticateConnection.mockResolvedValue({ user: null } as never);
    const client = buildClient();

    await gateway.handleConnection(client);

    expect(connectionService.saveConnection).not.toHaveBeenCalled();
  });

  it("announces online users once connected", async () => {
    wsAuthenticator.authenticateConnection.mockResolvedValue({
      user: new User({ firstName: "a", id: 1 }),
    } as never);
    connectionService.getAllOnlineUSers.mockReturnValue(["a"] as never);

    await gateway.handleConnection(buildClient());

    expect(gateway.server.emit).toHaveBeenCalledWith("onlineUsers", ["a"]);
  });
});
