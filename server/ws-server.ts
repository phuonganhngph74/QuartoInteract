import { randomUUID } from "node:crypto";
import type { Server as HttpServer } from "node:http";
import { WebSocketServer, type WebSocket } from "ws";

import { QuizService } from "./quiz/quiz-service.js";
import { QuizStore } from "./quiz/quiz-store.js";
import {
  isQuizAnswerMessage,
  type QuizAggregateMessage,
  type QuizSubmissionAckMessage,
} from "../src/shared/ws/quiz.js";


import {
  isConnectMessage,
  type ConnectAckMessage,
  type ConnectErrorMessage,
  type StateSyncMessage,
} from "../src/shared/ws/connect.js";

import { type UserRole } from "../src/shared/ws/base.js";

interface ConnectionContext {
  connectionId: string;
  role: UserRole;
  authenticatedAt: number;
}

interface WebSocketRuntimeConfig {
  teacherPassword: string;
}

const quizService = new QuizService(new QuizStore());

export function createApplicationWebSocketServer(
  httpServer: HttpServer,
  config: WebSocketRuntimeConfig,
): WebSocketServer {
  const webSocketServer = new WebSocketServer({
    server: httpServer,
    path: "/ws",
  });

  const connectionContexts = new Map<WebSocket, ConnectionContext>();

  webSocketServer.on("connection", (socket) => {
    socket.on("message", (rawMessage) => {
      const parsedMessage = tryParseJson(rawMessage.toString());
      const existingContext = connectionContexts.get(socket);

      if (!existingContext) {
        handleInitialConnectMessage(
          socket,
          parsedMessage,
          connectionContexts,
          config,
        );
        return;
      }

      if (isQuizAnswerMessage(parsedMessage)) {
        handleQuizAnswerMessage(
          socket,
          parsedMessage.payload.activityId,
          parsedMessage.payload.answer,
          existingContext,
          connectionContexts,
        );
        return;
      }

      sendMessage(socket, {
        type: "connect_error",
        payload: {
          message: "Unsupported WebSocket message type.",
        },
      });
    });

    socket.on("close", () => {
      connectionContexts.delete(socket);
    });
  });

  return webSocketServer;
}

function handleInitialConnectMessage(
  socket: WebSocket,
  parsedMessage: unknown,
  connectionContexts: Map<WebSocket, ConnectionContext>,
  config: WebSocketRuntimeConfig,
): void {
  if (!isConnectMessage(parsedMessage)) {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: "The first WebSocket message must be a valid connect message.",
      },
    });

    socket.close();
    return;
  }

  const requestedRole = parsedMessage.payload.role;
  const suppliedPassword = parsedMessage.payload.password;

  if (
    requestedRole === "teacher" &&
    suppliedPassword !== config.teacherPassword
  ) {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: "Teacher authentication failed.",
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
}

function handleQuizAnswerMessage(
  socket: WebSocket,
  activityId: string,
  answer: string,
  connectionContext: ConnectionContext,
  connectionContexts: Map<WebSocket, ConnectionContext>,
): void {
  if (connectionContext.role !== "student") {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: "Only students may submit quiz answers.",
      },
    });
    return;
  }

  const quizSubmissionResult = quizService.submitAnswer(
    activityId,
    connectionContext.connectionId,
    answer,
  );

  sendMessage(socket, quizSubmissionResult.submissionAckMessage);
  broadcastToTeachers(
    connectionContexts,
    quizSubmissionResult.quizAggregateMessage,
  );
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
  message:
    | ConnectAckMessage
    | ConnectErrorMessage
    | StateSyncMessage
    | QuizSubmissionAckMessage
    | QuizAggregateMessage,
): void {
  socket.send(JSON.stringify(message));
}

function broadcastToTeachers(
  connectionContexts: Map<WebSocket, ConnectionContext>,
  message: QuizAggregateMessage,
): void {
  for (const [socket, context] of connectionContexts.entries()) {
    if (context.role !== "teacher") {
      continue;
    }

    sendMessage(socket, message);
  }
}
