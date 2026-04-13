import type { ActivityStateSummary } from "../../../src/shared/ws/connect.js";
import {
  findCodeEditorBindings,
  resetCodeEditorUi,
} from "../code-editor/code-editor-dom.js";
import {
  hidePeerSolutions,
  renderPeerSolutions,
} from "../code-editor/peer-solutions-view.js";
import {
  applyPinnedSubmissionState,
  hidePinnedSubmission,
} from "../code-editor/share-artifact-view.js";
import { findPollBindings, resetPollUi } from "../poll/poll-dom.js";
import { findQuizBindings, resetQuizUi } from "../quiz/quiz-dom.js";
import { applyQuizRevealState } from "../quiz/quiz-reveal-view.js";
import { applyActivityPhase } from "../tps/phase-banner.js";
import {
  applyActivityTimerState,
  hideActivityTimer,
} from "../tps/timer-display.js";

export function applyDefaultInactiveState(): void {
  const activityIds = new Set<string>();

  for (const quizBinding of findQuizBindings()) {
    activityIds.add(quizBinding.activityId);
  }

  for (const pollBinding of findPollBindings()) {
    activityIds.add(pollBinding.activityId);
  }

  for (const codeBinding of findCodeEditorBindings()) {
    activityIds.add(codeBinding.activityId);
  }

  for (const activityId of activityIds) {
    applyActivityPhase(activityId, "INACTIVE");
  }
}

export function applyActivityStateFromSessionSnapshot(
  activitiesSummaries: ActivityStateSummary[],
): void {
  resetActivityUiBeforeStateSync();

  for (const activitySummary of activitiesSummaries) {
    applyActivityPhase(activitySummary.activityId, activitySummary.phase);
    applyActivityTimerState(activitySummary.activityId, activitySummary.timer);

    if (activitySummary.type === "quiz") {
      applyQuizRevealState(
        activitySummary.activityId,
        activitySummary.revealState.revealed,
      );
    }

    if (activitySummary.type === "code") {
      if (activitySummary.phase !== "PAIR") {
        hidePeerSolutions(activitySummary.activityId);
      }

      if (activitySummary.phase === "SHARE") {
        applyPinnedSubmissionState(
          activitySummary.activityId,
          activitySummary.pinnedSubmission,
        );
      } else {
        hidePinnedSubmission(activitySummary.activityId);
      }
    }
  }
}

export function applyCodePhaseSideEffects(
  activityId: string,
  phase: string,
): void {
  if (phase !== "PAIR") {
    hidePeerSolutions(activityId);
  }

  if (phase !== "SHARE") {
    hidePinnedSubmission(activityId);
  }
}

function resetActivityUiBeforeStateSync(): void {
  for (const quizBinding of findQuizBindings()) {
    applyActivityPhase(quizBinding.activityId, "INACTIVE");
    hideActivityTimer(quizBinding.activityId);
    applyQuizRevealState(quizBinding.activityId, false);
    resetQuizUi(quizBinding);
  }

  for (const pollBinding of findPollBindings()) {
    applyActivityPhase(pollBinding.activityId, "INACTIVE");
    hideActivityTimer(pollBinding.activityId);
    resetPollUi(pollBinding);
  }

  for (const codeBinding of findCodeEditorBindings()) {
    applyActivityPhase(codeBinding.activityId, "INACTIVE");
    hideActivityTimer(codeBinding.activityId);
    hidePeerSolutions(codeBinding.activityId);
    hidePinnedSubmission(codeBinding.activityId);
    resetCodeEditorUi(codeBinding);
  }
}
