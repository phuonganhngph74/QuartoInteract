import { QuizRevealStateMessage } from "../../../src/shared/ws/quiz.js";
import { formatMessage } from "../i18n/format-message.js";
import messages from "../messages/teacher-controls.json";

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
  targetElement.textContent = formatMessage(messages.reveal.state, {
    activityId: message.payload.activityId,
    revealed: message.payload.revealed
      ? messages.reveal.revealedYes
      : messages.reveal.revealedNo,
    updatedAt: new Date(message.payload.updatedAt).toLocaleTimeString(),
  });
}

function sendRevealUpdate(
  getSocket: () => WebSocket | null,
  activityId: string,
  revealed: boolean,
  targetElement: HTMLElement,
) {
  const socket = getSocket();

  if (!activityId) {
    targetElement.textContent = messages.reveal.missingActivityId;
    return;
  }

  if (!socket || socket.readyState !== WebSocket.OPEN) {
    targetElement.textContent = messages.reveal.socketNotConnected;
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

  targetElement.textContent = formatMessage(messages.reveal.sendingUpdate, {
    activityId,
    revealed: revealed
      ? messages.reveal.revealedYes
      : messages.reveal.revealedNo,
  });
}
