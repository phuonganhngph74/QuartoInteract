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
  outputElement.innerHTML =
    `<article class="qi-code-collaboration-card qi-code-collaboration-card-share">` +
    `<div class="qi-code-collaboration-card-header">` +
    `<span class="qi-code-collaboration-badge">Pinned</span>` +
    `<strong>Shared submission</strong>` +
    `<span>${new Date(pinnedSubmission.submittedAt).toLocaleTimeString()}</span>` +
    `</div>` +
    `<code>${escapeHtml(pinnedSubmission.codePreview)}</code>` +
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
  outputElement.textContent = "No shared submission is pinned.";
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
