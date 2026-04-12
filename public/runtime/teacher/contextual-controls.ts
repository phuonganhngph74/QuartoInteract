import type { SelectedActivitySummary } from "./activity-navigation.js";

export interface ContextualControlsDependencies {
  codeFilterSectionElement: HTMLElement;
  peerIdentitySectionElement: HTMLElement;
  timerSectionElement: HTMLElement;
  revealSectionElement: HTMLElement;
  codeReviewSectionElement: HTMLElement;
  detailedCodeSectionElement: HTMLElement;
  phaseButtonElements: {
    think: HTMLButtonElement;
    pair: HTMLButtonElement;
    share: HTMLButtonElement;
    done: HTMLButtonElement;
  };
}

export interface ContextualControlsController {
  applySelectedActivity(selectedActivity: SelectedActivitySummary | null): void;
}

export function createContextualControlsController(
  dependencies: ContextualControlsDependencies,
): ContextualControlsController {
  const {
    codeFilterSectionElement,
    peerIdentitySectionElement,
    timerSectionElement,
    revealSectionElement,
    codeReviewSectionElement,
    detailedCodeSectionElement,
    phaseButtonElements,
  } = dependencies;

  function applySelectedActivity(
    selectedActivity: SelectedActivitySummary | null,
  ) {
    const selectedType = selectedActivity?.type ?? null;
    const selectedPhase = selectedActivity?.phase ?? "INACTIVE";

    timerSectionElement.hidden = false;

    revealSectionElement.hidden = selectedType !== "quiz";
    peerIdentitySectionElement.hidden = selectedType !== "code";
    codeFilterSectionElement.hidden = selectedType !== "code";
    codeReviewSectionElement.hidden = selectedType !== "code";
    detailedCodeSectionElement.hidden = selectedType !== "code";

    updatePhaseButtonState(selectedPhase);
  }
  function updatePhaseButtonState(phase: string): void {
    phaseButtonElements.think.classList.toggle(
      "dashboard-action-button-active",
      phase === "THINK",
    );
    phaseButtonElements.pair.classList.toggle(
      "dashboard-action-button-active",
      phase === "PAIR",
    );
    phaseButtonElements.share.classList.toggle(
      "dashboard-action-button-active",
      phase === "SHARE",
    );
    phaseButtonElements.done.classList.toggle(
      "dashboard-action-button-active",
      phase === "DONE",
    );
  }

  return {
    applySelectedActivity,
  };
}
