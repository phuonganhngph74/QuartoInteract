import {
  ConnectAckMessage,
  ConnectErrorMessage,
  QuizAggregateMessage,
  StateSyncMessage,
} from "../../src/shared/ws/index.js";
import { renderLatestQuizAggregate } from "./teacher/quiz-aggregate-view.js";

type TeacherServerMessage =
  | ConnectAckMessage
  | ConnectErrorMessage
  | StateSyncMessage
  | QuizAggregateMessage;

const teacherLoginForm = document.querySelector<HTMLFormElement>(
  "#teacher-login-form",
);
const teacherPasswordInput =
  document.querySelector<HTMLInputElement>("#teacher-password");
const teacherConnectButton = document.querySelector<HTMLButtonElement>(
  "#teacher-connect-button",
);
const connectionStatusElement =
  document.querySelector<HTMLElement>("#connection-status");
const connectionLogElement =
  document.querySelector<HTMLElement>("#connection-log");
const quizAggregateOutputElement = document.querySelector<HTMLElement>(
  "#quiz-aggregate-output",
);

if (
  !teacherLoginForm ||
  !teacherPasswordInput ||
  !teacherConnectButton ||
  !connectionStatusElement ||
  !connectionLogElement ||
  !quizAggregateOutputElement
) {
  throw new Error("Teacher dashboard DOM elements are missing");
}

const teacherLoginFormElement = teacherLoginForm;
const teacherPasswordInputElement = teacherPasswordInput;
const teacherConnectButtonElement = teacherConnectButton;
const connectionStatusElementNode = connectionStatusElement;
const connectionLogElementNode = connectionLogElement;
const quizAggregateOutputElementNode = quizAggregateOutputElement;

let teacherSocket: WebSocket | null = null;

teacherLoginFormElement.addEventListener("submit", (event: SubmitEvent) => {
  event.preventDefault();

  const teacherPassword = teacherPasswordInputElement.value.trim();
  if (!teacherPassword) {
    updateStatus("Please enter the teacher password.", "error");
    return;
  }

  if (
    teacherSocket &&
    (teacherSocket.readyState === WebSocket.OPEN ||
      teacherSocket.readyState === WebSocket.CONNECTING)
  ) {
    updateStatus("Already connected to WebSocket server.", "error");
    appendLogLine("Teacher WebSocket is already connected.");
    return;
  }

  teacherConnectButtonElement.disabled = true;
  updateStatus("Connecting to WebSocket server...", "default");
  appendLogLine("Opening teacher WebSocket connection...");

  const webSocketProtocol =
    window.location.protocol === "https:" ? "wss" : "ws";
  const webSocketUrl = `${webSocketProtocol}://${window.location.host}/ws`;

  const socket = new WebSocket(webSocketUrl);
  teacherSocket = socket;

  socket.addEventListener("open", () => {
    appendLogLine(
      "WebSocket connection opened. Sending authentication message...",
    );

    socket.send(
      JSON.stringify({
        type: "connect",
        payload: {
          role: "teacher",
          password: teacherPassword,
        },
      }),
    );
  });

  socket.addEventListener("message", (event: MessageEvent<string>) => {
    appendLogLine(`Received message: ${event.data}`);

    const parsed = tryParseServerMessage(event.data);
    if (!parsed) {
      updateStatus("Received invalid message from server.", "error");
      appendLogLine("Failed to parse server message.");
      teacherConnectButtonElement.disabled = false;
      return;
    }

    handleTeacherServerMessage(parsed);
  });

  socket.addEventListener("close", () => {
    appendLogLine("WebSocket connection closed.");
    teacherConnectButtonElement.disabled = false;
    teacherSocket = null;
  });

  socket.addEventListener("error", () => {
    updateStatus("WebSocket connection error occurred.", "error");
    appendLogLine("WebSocket connection error.");
    teacherConnectButtonElement.disabled = false;
  });
});

function updateStatus(
  message: string,
  variant: "default" | "connected" | "error",
) {
  connectionStatusElementNode.textContent = message;
  connectionStatusElementNode.className =
    variant === "default" ? "status" : `status ${variant}`;
}

function handleTeacherServerMessage(message: TeacherServerMessage) {
  if (message.type === "connect_ack") {
    updateStatus(
      `Connected as ${message.payload.role}. Connection ID: ${message.payload.connectionId}`,
      "connected",
    );
    teacherConnectButtonElement.disabled = false;
    return;
  }

  if (message.type === "connect_error") {
    updateStatus(message.payload.message, "error");
    teacherConnectButtonElement.disabled = false;
    return;
  }

  if (message.type === "state_sync") {
    appendLogLine(
      `State sync received. Server time: ${new Date(message.payload.serverTime).toISOString()}`,
    );
    return;
  }

  if (message.type === "quiz_aggregate") {
    renderLatestQuizAggregate(quizAggregateOutputElementNode, message);
  }
}

function appendLogLine(message: string) {
  const timestamp = new Date().toLocaleTimeString();
  const nextLine = `[${timestamp}] ${message}`;
  connectionLogElementNode.textContent =
    connectionLogElementNode.textContent === "Waiting for WebSocket activity..."
      ? nextLine
      : `${connectionLogElementNode.textContent}\n${nextLine}`;
}

function tryParseServerMessage(
  rawMessage: string,
): ConnectAckMessage | ConnectErrorMessage | StateSyncMessage | null {
  try {
    return JSON.parse(rawMessage) as
      | ConnectAckMessage
      | ConnectErrorMessage
      | StateSyncMessage;
  } catch {
    return null;
  }
}
