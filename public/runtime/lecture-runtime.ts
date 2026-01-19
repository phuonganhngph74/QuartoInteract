import {
  ConnectAckMessage,
  ConnectErrorMessage,
  StateSyncMessage,
} from "../../src/shared/ws-protocol.js";

type StudentServerMessage =
  | ConnectAckMessage
  | ConnectErrorMessage
  | StateSyncMessage;

let studentSocket: WebSocket | null = null;

initializeLectureRuntime();

function initializeLectureRuntime() {
  attachConnectionBadge();
  connectStudentSocket();
}

function connectStudentSocket() {
  if (
    studentSocket &&
    (studentSocket.readyState === WebSocket.OPEN ||
      studentSocket.readyState === WebSocket.CONNECTING)
  ) {
    updateConnectionBadge("Student socket already connected.", "connected");
    return;
  }

  updateConnectionBadge("Connecting student socket...", "pending");

  const webSocketProtocol =
    window.location.protocol === "https:" ? "wss" : "ws";
  const webSocketUrl = `${webSocketProtocol}://${window.location.host}/ws`;

  const socket = new WebSocket(webSocketUrl);
  studentSocket = socket;

  socket.addEventListener("open", () => {
    console.log(
      "[QuartoInteract] Student WebSocket connection opened. Sending authentication message...",
    );

    socket.send(
      JSON.stringify({
        type: "connect",
        payload: {
          role: "student",
        },
      }),
    );
  });

  socket.addEventListener("message", (event: MessageEvent<string>) => {
    console.log("[QuartoInteract] Student message received:", event.data);

    const parsedMessage = tryParseServerMessage(event.data);
    if (!parsedMessage) {
      updateConnectionBadge("Invalid server message", "error");
      return;
    }

    if (parsedMessage.type === "connect_ack") {
      updateConnectionBadge(
        `Connected as ${parsedMessage.payload.role}`,
        "connected",
      );
      return;
    }

    if (parsedMessage.type === "connect_error") {
      updateConnectionBadge(
        `Connection error: ${parsedMessage.payload.message}`,
        "error",
      );
      return;
    }

    if (parsedMessage.type === "state_sync") {
      console.log(
        "[QuartoInteract] State sync received:",
        parsedMessage.payload,
      );
      return;
    }
  });

  socket.addEventListener("close", () => {
    console.log("[QuartoInteract] Student WebSocket connection closed.");
    updateConnectionBadge("Connection closed", "error");
    studentSocket = null;
  });

  socket.addEventListener("error", (event) => {
    console.error("[QuartoInteract] Student WebSocket error:", event);
    updateConnectionBadge("WebSocket error", "error");
  });
}

function attachConnectionBadge() {
  if (document.getElementById("qi-student-connection-badge")) {
    return;
  }

  const badgeElement = document.createElement("div");
  badgeElement.id = "qi-student-connection-badge";
  badgeElement.className = "qi-connection-badge qi-connection-badge-pending";
  badgeElement.textContent = "Student runtime loading...";

  document.body.appendChild(badgeElement);
}

function updateConnectionBadge(
  message: string,
  variant: "pending" | "connected" | "error",
) {
  const badgeElement = document.getElementById("qi-student-connection-badge");
  if (!badgeElement) {
    console.warn("Connection badge element not found.");
    return;
  }

  badgeElement.textContent = message;
  badgeElement.className = `qi-connection-badge qi-connection-badge-${variant}`;
}

function tryParseServerMessage(
  rawMessage: string,
): StudentServerMessage | null {
  try {
    const parsed = JSON.parse(rawMessage);
    return parsed as StudentServerMessage;
  } catch (error) {
    console.error("Failed to parse server message:", error);
    return null;
  }
}
