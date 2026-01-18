import {
  ConnectAckMessage,
  ConnectErrorMessage,
  StateSyncMessage,
} from "../../src/shared/ws-protocol.js";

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

if (
  !teacherLoginForm ||
  !teacherPasswordInput ||
  !teacherConnectButton ||
  !connectionStatusElement ||
  !connectionLogElement
) {
  throw new Error("Teacher dashboard DOM elements are missing");
}

const teacherLoginFormElement = teacherLoginForm;
const teacherPasswordInputElement = teacherPasswordInput;
const teacherConnectButtonElement = teacherConnectButton;
const connectionStatusElementNode = connectionStatusElement;
const connectionLogElementNode = connectionLogElement;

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
      appendLogLine("Failed to parse server message.");
      return;
    }

    const serverMessage = parsed;

    if (serverMessage.type === "connect_ack") {
      updateStatus(
        `Connected as ${serverMessage.payload.role}. Connection ID: ${serverMessage.payload.connectionId}`,
        "connected",
      );
      teacherConnectButtonElement.disabled = false;
      return;
    }

    if (serverMessage.type === "connect_error") {
      updateStatus(serverMessage.payload.message, "error");
      teacherConnectButtonElement.disabled = false;
      return;
    }

    if (serverMessage.type === "state_sync") {
      appendLogLine(
        `State sync received. Server time: ${new Date(serverMessage.payload.serverTime).toISOString()}`,
      );
    }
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
