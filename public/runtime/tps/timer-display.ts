import type { ActivityTimerStatePayload } from "../../../src/shared/ws/timer.js";

const timerIntervalsByActivityId = new Map<string, number>();
const latestTimerStateByActivityId = new Map<string, ActivityTimerStatePayload>();
let timerReapplyHooksRegistered = false;

export function applyActivityTimerState(
  activityId: string,
  timer: ActivityTimerStatePayload,
): void {
  latestTimerStateByActivityId.set(activityId, timer);
  ensureTimerReapplyHooks();

  const escapedActivityId = CSS.escape(activityId);
  const activityRootElements = document.querySelectorAll<HTMLElement>(
    `.qi-quiz[data-activity-id="${escapedActivityId}"], ` +
      `.qi-poll[data-activity-id="${escapedActivityId}"], ` +
      `.qi-code-editor[data-activity-id="${escapedActivityId}"]`,
  );

  stopTimerInterval(activityId);

  if (activityRootElements.length === 0) {
    return;
  }

  for (const activityRootElement of activityRootElements) {
    if (!(activityRootElement instanceof HTMLElement)) {
      continue;
    }

    if (isClearedTimerState(timer)) {
      removeTimerElement(activityRootElement);
      continue;
    }

    const timerElement = ensureTimerElement(activityRootElement);
    timerElement.hidden = false;

    if (timer.running && timer.endsAt) {
      updateTimerText(timerElement, Math.max(0, timer.endsAt - Date.now()));

      const intervalId = window.setInterval(() => {
        const remainingMs = Math.max(0, timer.endsAt! - Date.now());
        updateTimerText(timerElement, remainingMs);

        if (remainingMs <= 0) {
          stopTimerInterval(activityId);
        }
      }, 250);
      timerIntervalsByActivityId.set(activityId, intervalId);
    } else {
      updateTimerText(timerElement, timer.remainingMs ?? timer.durationMs ?? 0);
    }
  }

  requestRevealLayout();
}

export function hideActivityTimer(activityId: string) {
  stopTimerInterval(activityId);

  const timerElements = document.querySelectorAll<HTMLElement>(
    `.qi-quiz[data-activity-id="${activityId}"] [data-activity-timer], ` +
      `.qi-poll[data-activity-id="${activityId}"] [data-activity-timer], ` +
      `.qi-code-editor[data-activity-id="${activityId}"] [data-activity-timer]`,
  );

  for (const timerElement of timerElements) {
    timerElement.hidden = true;
    timerElement.textContent = "";
  }

  requestRevealLayout();
}

export function reapplyCachedTimerState(activityId: string): void {
  const cachedTimerState = latestTimerStateByActivityId.get(activityId);

  if (!cachedTimerState) {
    return;
  }

  applyActivityTimerState(activityId, cachedTimerState);
}

function ensureTimerReapplyHooks(): void {
  if (timerReapplyHooksRegistered) {
    return;
  }

  timerReapplyHooksRegistered = true;

  document.addEventListener("DOMContentLoaded", () => {
    reapplyCachedTimerStates();
  });

  window.setTimeout(() => {
    reapplyCachedTimerStates();
    registerRevealTimerHooks();
  }, 0);
}

function registerRevealTimerHooks(): void {
  const revealInstance = (
    window as Window & {
      Reveal?: {
        on?: (eventName: string, listener: () => void) => void;
        isReady?: () => boolean;
      };
    }
  ).Reveal;

  if (!revealInstance?.on) {
    return;
  }

  revealInstance.on("ready", reapplyCachedTimerStates);
  revealInstance.on("slidechanged", reapplyCachedTimerStates);

  if (revealInstance.isReady?.()) {
    reapplyCachedTimerStates();
  }
}

function reapplyCachedTimerStates(): void {
  for (const [activityId, timer] of latestTimerStateByActivityId.entries()) {
    const escapedActivityId = CSS.escape(activityId);
    const activityRootExists = document.querySelector(
      `.qi-quiz[data-activity-id="${escapedActivityId}"], ` +
        `.qi-poll[data-activity-id="${escapedActivityId}"], ` +
        `.qi-code-editor[data-activity-id="${escapedActivityId}"]`,
    );

    if (!activityRootExists) {
      continue;
    }

    applyActivityTimerState(activityId, timer);
  }
}

function requestRevealLayout(): void {
  window.requestAnimationFrame(() => {
    const revealInstance = (
      window as Window & {
        Reveal?: { layout?: () => void; sync?: () => void };
      }
    ).Reveal;

    revealInstance?.layout?.();
    revealInstance?.sync?.();
  });
}

function isClearedTimerState(timer: ActivityTimerStatePayload): boolean {
  return (
    timer.durationMs === null &&
    timer.remainingMs === null &&
    timer.endsAt === null
  );
}

function removeTimerElement(activityRootElement: HTMLElement): void {
  activityRootElement.querySelector("[data-activity-timer]")?.remove();
}

function ensureTimerElement(activityRootElement: HTMLElement): HTMLElement {
  const existingTimerElement = activityRootElement.querySelector(
    "[data-activity-timer]",
  );
  if (existingTimerElement instanceof HTMLElement) {
    return existingTimerElement;
  }

  const nextTimerElement = document.createElement("div");
  nextTimerElement.setAttribute("data-activity-timer", "true");
  nextTimerElement.className = "qi-activity-timer";
  nextTimerElement.hidden = true;

  activityRootElement.prepend(nextTimerElement);

  return nextTimerElement;
}

function updateTimerText(timerElement: HTMLElement, remainingMs: number): void {
  timerElement.textContent = `Timer: ${formatRemainingTime(remainingMs)}`;
}

export function formatRemainingTime(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
}

function stopTimerInterval(activityId: string): void {
  const existingIntervalId = timerIntervalsByActivityId.get(activityId);

  if (existingIntervalId !== undefined) {
    window.clearInterval(existingIntervalId);
    timerIntervalsByActivityId.delete(activityId);
  }
}
