import { QuizRevealStateMessage } from "../../../src/shared/ws/quiz.js";

export interface QuizRevealControlsDependencies {
  getSocket(): WebSocket | null;
  activityIdInputElement: HTMLInputElement;
  revealButtonElement: HTMLButtonElement;
  hideButtonElement: HTMLButtonElement;
  revealStateOutputElement: HTMLElement;
}

export function registerQuizRevealControls(
  dependencies: QuizRevealControlsDependencies,
) {
  const {
    getSocket,
    activityIdInputElement,
    revealButtonElement,
    hideButtonElement,
    revealStateOutputElement,
  } = dependencies;

  revealButtonElement.addEventListener("click", () => {
    sendRevealUpdate(
      getSocket,
      activityIdInputElement.value.trim(),
      true,
      revealStateOutputElement,
    );
  });

  hideButtonElement.addEventListener("click", () => {
    sendRevealUpdate(
      getSocket,
      activityIdInputElement.value.trim(),
      false,
      revealStateOutputElement,
    );
  });
}

export function renderQuizRevealState(
  targetElement: HTMLElement,
  message: QuizRevealStateMessage,
) {
  targetElement.textContent =
    `Activity: ${message.payload.activityId}\n` +
    `Revealed: ${message.payload.revealed ? "yes" : "no"}\n` +
    `Updated at: ${new Date(message.payload.updatedAt).toLocaleTimeString()}`;
}

function sendRevealUpdate(
  getSocket: () => WebSocket | null,
  activityId: string,
  revealed: boolean,
  targetElement: HTMLElement,
) {
  const socket = getSocket();

  if (!activityId) {
    targetElement.textContent = "Please enter an activity ID.";
    return;
  }

  if (!socket || socket.readyState !== WebSocket.OPEN) {
    targetElement.textContent = "Teacher WS connection is not open.";
    return;
  }

  socket.send(
    JSON.stringify({
      type: "quiz_reveal_update",
      payload: {
        activityId,
        revealed,
      },
    }),
  );

  targetElement.textContent =
    `Sending reveal update...\n` +
    `Activity: ${activityId}\n` +
    `Revealed: ${revealed ? "yes" : "no"}`;
}
