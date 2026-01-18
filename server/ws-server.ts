import { randomUUID } from "node:crypto";
import type { Server as HttpServer } from "node:http";
import { WebSocketServer, type WebSocket, type RawData } from "ws";

import {
  isConnectMessage,
  type ConnectMessage,
  type ConnectErrorMessage,
  type ConnectAckMessage,
  type StateSyncMessage,
  type UserRole,
} from "../src/shared/ws-protocol.js";

interface ConnectionContext {
  connectionId: string;
  role: UserRole;
  authenticatedAt: number;
}

interface WebSocketRuntimeConfig {
  teacherPassword: string;
}

export function createApplicationWebSocketServer(
  httpServer: HttpServer,
  config: WebSocketRuntimeConfig,
): WebSocketServer {
  const webSocketServer = new WebSocketServer({
    server: httpServer,
    path: "/ws",
  });

  const connectionContexts = new Map<WebSocket, ConnectionContext>();

  webSocketServer.on("connection", (socket: WebSocket) => {
    socket.on("message", (rawMessage: RawData) => {
      const parsedMessage = tryParseJson(rawMessage.toString());

      if (!isConnectMessage(parsedMessage)) {
        sendMessage(socket, {
          type: "connect_error",
          payload: {
            message:
              "The first WebSocket message must be a valid connect message.",
          },
        });

        socket.close();
        return;
      }
      const connectMessage: ConnectMessage = parsedMessage;
      const requestedRole = connectMessage.payload.role;
      const suppliedPassword = connectMessage.payload.password;

      if (
        requestedRole === "teacher" &&
        suppliedPassword !== config.teacherPassword
      ) {
        sendMessage(socket, {
          type: "connect_error",
          payload: {
            message: "Teacher authentication failed",
          },
        });

        socket.close();
        return;
      }

      const connectionContext: ConnectionContext = {
        connectionId: randomUUID(),
        role: requestedRole,
        authenticatedAt: Date.now(),
      };

      connectionContexts.set(socket, connectionContext);

      const connectAckMessage: ConnectAckMessage = {
        type: "connect_ack",
        payload: {
          connectionId: connectionContext.connectionId,
          role: connectionContext.role,
          authenticatedAt: connectionContext.authenticatedAt,
        },
      };

      const initialStateSyncMessage: StateSyncMessage = {
        type: "state_sync",
        payload: {
          activities: [],
          serverTime: Date.now(),
        },
      };

      sendMessage(socket, connectAckMessage);
      sendMessage(socket, initialStateSyncMessage);
    });

    socket.on("close", () => {
      connectionContexts.delete(socket);
    });
  });

  return webSocketServer;
}

function tryParseJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function sendMessage(
  socket: WebSocket,
  message: ConnectAckMessage | ConnectErrorMessage | StateSyncMessage,
) {
  socket.send(JSON.stringify(message));
}
