import type { SharedSubmissionPreview } from "../../../src/shared/ws/share.js";

export function applyPinnedSubmissionState(
  activityId: string,
  pinnedSubmission: SharedSubmissionPreview | null,
) {
  const panelElement = document.querySelector<HTMLElement>(
    `.qi-code-editor[data-activity-id="${activityId}"] [data-shared-submission]`,
  );
  const outputElement = document.querySelector<HTMLElement>(
    `.qi-code-editor[data-activity-id="${activityId}"] [data-shared-submission-output]`,
  );

  if (!panelElement || !outputElement) {
    return;
  }

  if (!pinnedSubmission) {
    panelElement.hidden = true;
    outputElement.textContent = "No shared submission is pinned.";
    return;
  }

  panelElement.hidden = false;
  outputElement.textContent =
    `Shared submission\n` +
    `Submitted at: ${new Date(pinnedSubmission.submittedAt).toLocaleTimeString()}\n\n` +
    `${pinnedSubmission.codePreview}`;
}

export function hidePinnedSubmission(activityId: string) {
  const panelElement = document.querySelector<HTMLElement>(
    `.qi-code-editor[data-activity-id="${activityId}"] [data-shared-submission]`,
  );
  const outputElement = document.querySelector<HTMLElement>(
    `.qi-code-editor[data-activity-id="${activityId}"] [data-shared-submission-output]`,
  );

  if (!panelElement || !outputElement) {
    return;
  }

  panelElement.hidden = true;
  outputElement.textContent = "No shared submission is pinned.";
}
