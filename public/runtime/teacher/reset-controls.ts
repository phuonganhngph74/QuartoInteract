import type { SelectedActivitySummary } from "./activity-navigation.js";
import { formatMessage } from "../i18n/format-message.js";
import messages from "../messages/teacher-controls.json";

export interface ResetControlsDependencies {
  getSocket(): WebSocket | null;
  getSelectedActivity(): SelectedActivitySummary | null;
  resetSelectedActivityButtonElement: HTMLButtonElement;
  resetAllActivitiesButtonElement: HTMLButtonElement;
  outputElement: HTMLElement;
}

export function registerResetControls(
  dependencies: ResetControlsDependencies,
): void {
  const {
    getSocket,
    getSelectedActivity,
    resetSelectedActivityButtonElement,
    resetAllActivitiesButtonElement,
    outputElement,
  } = dependencies;

  resetSelectedActivityButtonElement.addEventListener("click", () => {
    const selectedActivity = getSelectedActivity();

    if (!selectedActivity) {
      outputElement.textContent = messages.reset.missingSelectedActivity;
      return;
    }

    if (!window.confirm(messages.reset.confirmSelected)) {
      return;
    }

    const socket = getSocket();

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      outputElement.textContent = messages.reset.socketNotConnected;
      return;
    }

    socket.send(
      JSON.stringify({
        type: "activity_reset",
        payload: {
          scope: "activity",
          activityId: selectedActivity.activityId,
          activityType: selectedActivity.type,
        },
      }),
    );

    outputElement.textContent = formatMessage(messages.reset.sendingSelected, {
      activityId: selectedActivity.activityId,
      activityType: selectedActivity.type,
    });
  });

  resetAllActivitiesButtonElement.addEventListener("click", () => {
    if (!window.confirm(messages.reset.confirmAll)) {
      return;
    }

    const socket = getSocket();

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      outputElement.textContent = messages.reset.socketNotConnected;
      return;
    }

    socket.send(
      JSON.stringify({
        type: "activity_reset",
        payload: {
          scope: "all",
        },
      }),
    );

    outputElement.textContent = messages.reset.sendingAll;
  });
}
