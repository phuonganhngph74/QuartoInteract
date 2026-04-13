import type { ActivityPhase } from "../../../src/shared/ws/tps.js";

export function applyActivityPhase(activityId: string, phase: ActivityPhase) {
  const activityRootElements = document.querySelectorAll<HTMLElement>(
    `.qi-quiz[data-activity-id="${activityId}"], ` +
      `.qi-poll[data-activity-id="${activityId}"], ` +
      `.qi-code-editor[data-activity-id="${activityId}"]`,
  );

  for (const activityRootElement of activityRootElements) {
    const bannerElement = ensurePhaseBanner(activityRootElement);
    bannerElement.textContent = renderPhaseLabel(phase);
    bannerElement.className = `qi-activity-phase-banner qi-activity-phase-banner-${phase.toLowerCase()}`;

    applyInteractionLocking(activityRootElement, phase);
  }
}

function ensurePhaseBanner(activityRootElement: HTMLElement): HTMLElement {
  const existingBannerElement = activityRootElement.querySelector<HTMLElement>(
    "[data-activity-phase-banner]",
  );

  if (existingBannerElement) {
    return existingBannerElement;
  }

  const nextBannerElement = document.createElement("div");
  nextBannerElement.setAttribute("data-activity-phase-banner", "true");
  nextBannerElement.className =
    "qi-activity-phase-banner qi-activity-phase-banner-inactive";

  activityRootElement.prepend(nextBannerElement);

  return nextBannerElement;
}

function applyInteractionLocking(activityRootElement: HTMLElement, phase: ActivityPhase) {
  const submissionAllowed = phase === "THINK" || phase === "PAIR";

  const quizOptionInputs =
    activityRootElement.querySelectorAll<HTMLInputElement>(
      '.qi-choice-option input[type="radio"]',
    );
  const pollOptionInputs =
    activityRootElement.querySelectorAll<HTMLInputElement>(
      '.qi-choice-option input[type="radio"]',
    );
  const quizSubmitButton =
    activityRootElement.querySelector<HTMLButtonElement>("[data-quiz-submit]");
  const pollSubmitButton =
    activityRootElement.querySelector<HTMLButtonElement>("[data-poll-submit]");
  const codeRunButton =
    activityRootElement.querySelector<HTMLButtonElement>("[data-code-run]");
  const codeSubmitButton =
    activityRootElement.querySelector<HTMLButtonElement>("[data-code-submit]");

  for (const quizOptionInput of quizOptionInputs) {
    quizOptionInput.disabled = !submissionAllowed;
  }

  for (const pollOptionInput of pollOptionInputs) {
    pollOptionInput.disabled = !submissionAllowed;
  }

  if (quizSubmitButton) {
    quizSubmitButton.disabled = !submissionAllowed;
  }
  if (pollSubmitButton) {
    pollSubmitButton.disabled = !submissionAllowed;
  }
  if (codeRunButton) {
    codeRunButton.disabled = !submissionAllowed;
  }
  if (codeSubmitButton) {
    codeSubmitButton.disabled = !submissionAllowed;
  }
}

function renderPhaseLabel(phase: ActivityPhase): string {
  if (phase === "THINK") {
    return "Think phase";
  }

  if (phase === "PAIR") {
    return "Pair phase";
  }

  if (phase === "SHARE") {
    return "Share phase";
  }

  if (phase === "DONE") {
    return "Done";
  }

  return "Inactive";
}
