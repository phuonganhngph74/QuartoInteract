import {
  CodeActivityStateSummary,
  CodeSubmissionUpdateMessage,
} from "../../../src/shared/ws/code-editor";

export function renderLatestCodeSubmissionUpdate(
  targetElement: HTMLElement,
  message: CodeSubmissionUpdateMessage,
) {
  renderCodeSubmissionSummaryList(targetElement, [message.payload]);
}

export function renderCodeSubmissionSummaryList(
  targetElement: HTMLElement,
  summaries: CodeActivityStateSummary[],
) {
  if (summaries.length === 0) {
    targetElement.textContent = "No code submissions yet.";
    return;
  }

  const blocks = summaries.map((summary) => {
    const latestSubmissionText =
      summary.latestSubmissions.length === 0
        ? "No submissions yet."
        : summary.latestSubmissions
            .map(
              (submissionPreview) =>
                `Submitter: ${submissionPreview.submittedId}\n` +
                `Submitted at: ${new Date(submissionPreview.submittedAt).toLocaleTimeString()}\n` +
                `Preview:\n${submissionPreview.codePreview}`,
            )
            .join("\n\n");

    return (
      `Activity: ${summary.activityId}\n` +
      `Total submissions: ${summary.totalSubmissions}\n` +
      `Updated at: ${new Date(summary.updatedAt).toLocaleTimeString()}\n\n` +
      `${latestSubmissionText}`
    );
  });
  targetElement.textContent = blocks.join("\n\n---\n\n");
}
