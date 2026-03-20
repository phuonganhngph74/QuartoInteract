import type { ActivityStateSummary } from "../../../src/shared/ws/connect.js";
import type { TimerStateMessage } from "../../../src/shared/ws/timer.js";

export interface TpsTimerControlsDependencies {
  getSocket(): WebSocket | null;
  activityIdInputElement: HTMLInputElement;
  activityTypeSelectElement: HTMLSelectElement;
  durationInputElement: HTMLInputElement;
  startButtonElement: HTMLButtonElement;
  stopButtonElement: HTMLButtonElement;
  clearButtonElement: HTMLButtonElement;
  outputElement: HTMLElement;
}

export function registerTpsTimerControls(
  dependencies: TpsTimerControlsDependencies,
): void {
  const {
    getSocket,
    activityIdInputElement,
    activityTypeSelectElement,
    durationInputElement,
    startButtonElement,
    stopButtonElement,
    clearButtonElement,
    outputElement,
  } = dependencies;

  startButtonElement.addEventListener("click", () => {
    sendTimerUpdate(
      getSocket,
      activityIdInputElement.value.trim(),
      activityTypeSelectElement.value,
      "start",
      Number(durationInputElement.value),
      outputElement,
    );
  });

  stopButtonElement.addEventListener("click", () => {
    sendTimerUpdate(
      getSocket,
      activityIdInputElement.value.trim(),
      activityTypeSelectElement.value,
      "stop",
      undefined,
      outputElement,
    );
  });

  clearButtonElement.addEventListener("click", () => {
    sendTimerUpdate(
      getSocket,
      activityIdInputElement.value.trim(),
      activityTypeSelectElement.value,
      "clear",
      undefined,
      outputElement,
    );
  });
}

export function renderLatestTimerState(
  targetElement: HTMLElement,
  message: TimerStateMessage,
): void {
  renderActivityTimerSummaryList(targetElement, [
    {
      activityId: message.payload.activityId,
      type: message.payload.activityType,
      createdAt: message.payload.timer.updatedAt ?? Date.now(),
      phase: "INACTIVE",
      phaseUpdatedAt: null,
      timer: message.payload.timer,
      pinnedSubmission: null,
      pinnedSubmissionUpdatedAt: null,
      revealState: {
        revealed: false,
        updatedAt: null,
      },
    },
  ]);
}

export function renderActivityTimerSummaryList(
  targetElement: HTMLElement,
  summaries: ActivityStateSummary[],
): void {
  if (summaries.length === 0) {
    targetElement.textContent = "No activity timers received yet.";
    return;
  }

  const blocks = summaries.map((summary) => {
    const timer = summary.timer;

    return (
      `Activity: ${summary.activityId}\n` +
      `Type: ${summary.type}\n` +
      `Running: ${timer.running ? "Yes" : "No"}\n` +
      `Duration: ${formatDuration(timer.durationMs)}\n` +
      `Remaining: ${formatDuration(timer.remainingMs)}\n` +
      `Updated at: ${timer.updatedAt ? new Date(timer.updatedAt).toLocaleTimeString() : "Not set"}\n`
    );
  });
  targetElement.textContent = blocks.join("\n\n---\n\n");
}

function sendTimerUpdate(
  getSocket: () => WebSocket | null,
  activityId: string,
  activityType: string,
  action: "start" | "stop" | "clear",
  durationSeconds: number | undefined,
  targetElement: HTMLElement,
): void {
  const socket = getSocket();

  if (!activityId) {
    targetElement.textContent = "Please enter an activity ID.";
    return;
  }

  if (activityType !== "quiz" && activityType !== "poll" && activityType !== "code") {
    targetElement.textContent = "Please select a valid activity type.";
    return;
  }

  if (!socket || socket.readyState !== WebSocket.OPEN) {
    targetElement.textContent = "WebSocket connection is not open.";
    return;
  }

  const payload: {
    activityId: string;
    activityType: "quiz" | "poll" | "code";
    action: "start" | "stop" | "clear";
    durationMs?: number;
  } = {
    activityId,
    activityType,
    action,
  };

  if (action === "start") {
    payload.durationMs = Math.max(1, durationSeconds ?? 60) * 1000;
  }

  socket.send(
    JSON.stringify({
      type: "timer_update",
      payload,
    }),
  );

  targetElement.textContent =
    `Sending timer update...\n` +
    `Activity: ${activityId}\n` +
    `Type: ${activityType}\n` +
    `Action: ${action}` +
    (payload.durationMs ? `\nDuration: ${formatDuration(payload.durationMs)}` : "");
}

function formatDuration(durationMs: number | null): string {
  if (durationMs === null) {
    return "Not set";
  }

  const totalSeconds = Math.ceil(durationMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
}
