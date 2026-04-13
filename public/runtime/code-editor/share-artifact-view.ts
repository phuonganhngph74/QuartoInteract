import type { SharedSubmissionPreview } from "../../../src/shared/ws/share.js";
import { renderHighlightedJavaCode } from "./highlight-code.js";
import messages from "../messages/code-editor-collaboration.json";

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
    outputElement.textContent = messages.sharedSubmission.empty;
    return;
  }

  panelElement.hidden = false;
  outputElement.innerHTML =
    `<article class="qi-code-collaboration-card qi-code-collaboration-card-share">` +
    `<div class="qi-code-collaboration-card-header">` +
    `<span class="qi-code-collaboration-badge">${messages.sharedSubmission.badge}</span>` +
    `<strong>${messages.sharedSubmission.title}</strong>` +
    `<span>${new Date(pinnedSubmission.submittedAt).toLocaleTimeString()}</span>` +
    `</div>` +
    renderHighlightedJavaCode(pinnedSubmission.codePreview) +
    `</article>`;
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
  outputElement.textContent = messages.sharedSubmission.empty;
}
