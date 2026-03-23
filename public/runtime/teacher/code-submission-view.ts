import {
  type CodeActivityStateSummary,
  type CodeSubmissionPreview,
  type CodeSubmissionUpdateMessage,
} from "../../../src/shared/ws/code-editor.js";

let latestCodeSubmissionSummaries: CodeActivityStateSummary[] = [];

export function renderLatestCodeSubmissionUpdate(
  targetElement: HTMLElement,
  message: CodeSubmissionUpdateMessage,
) {
  upsertSummary(message.payload);
  renderCodeSubmissionSummaryList(targetElement, latestCodeSubmissionSummaries);
}

export function renderCodeSubmissionSummaryList(
  targetElement: HTMLElement,
  summaries: CodeActivityStateSummary[],
) {
  latestCodeSubmissionSummaries = summaries;

  const activeActivityId = getInputValue("#code-filter-activity-id") || null;
  const filterMode = getSelectValue("#code-filter-status") ?? "all";
  const sortMode = getSelectValue("#code-sort-mode") ?? "latest";

  const filteredSummaries = activeActivityId
    ? summaries.filter((summary) => summary.activityId === activeActivityId)
    : summaries;
  if (filteredSummaries.length === 0) {
    targetElement.textContent = "No code submission activity found.";
    return;
  }

  const blocks = filteredSummaries.map((summary) => {
    const visibleSubmissions = sortAndFilterSubmissions(
      summary.latestSubmissions,
      filterMode,
      sortMode,
    );
    const latestSubmissionText =
      visibleSubmissions.length === 0
        ? "No submissions match the filter criteria."
        : visibleSubmissions.map(renderSubmissionPreview).join("\n\n");

    return (
      `Activity: ${summary.activityId}\n` +
      `Total submissions: ${summary.totalSubmissions}\n` +
      `Updated at: ${new Date(summary.updatedAt).toLocaleTimeString()}\n\n` +
      `${latestSubmissionText}`
    );
  });

  targetElement.textContent = blocks.join("\n\n---\n\n");
}

export function attachCodeSubmissionFilterControls(targetElement: HTMLElement) {
  const filterStatusElement = document.querySelector<HTMLSelectElement>(
    "#code-filter-status",
  );
  const sortModeElement =
    document.querySelector<HTMLSelectElement>("#code-sort-mode");
  const activityIdInput = document.querySelector<HTMLInputElement>(
    "#code-filter-activity-id",
  );

  if (!filterStatusElement || !sortModeElement || !activityIdInput) {
    return;
  }

  const rerender = () => {
    renderCodeSubmissionSummaryList(
      targetElement,
      latestCodeSubmissionSummaries,
    );
  };

  filterStatusElement.addEventListener("change", rerender);
  sortModeElement.addEventListener("change", rerender);
  activityIdInput.addEventListener("input", rerender);
}

function upsertSummary(nextSummary: CodeActivityStateSummary) {
  const existingIndex = latestCodeSubmissionSummaries.findIndex(
    (summary) => summary.activityId === nextSummary.activityId,
  );

  if (existingIndex >= 0) {
    latestCodeSubmissionSummaries[existingIndex] = nextSummary;
    return;
  }

  latestCodeSubmissionSummaries = [
    ...latestCodeSubmissionSummaries,
    nextSummary,
  ];
}

function sortAndFilterSubmissions(
  submissions: CodeSubmissionPreview[],
  filterMode: string,
  sortMode: string,
): CodeSubmissionPreview[] {
  const filtered = submissions.filter((submission) => {
    if (filterMode === "passing") {
      return submission.passed;
    }

    if (filterMode === "failing") {
      return !submission.passed;
    }

    return true;
  });

  const sorted = [...filtered].sort((left, right) => {
    if (sortMode === "correctness") {
      if (left.passed === right.passed) {
        return right.submittedAt - left.submittedAt;
      }

      return left.passed ? -1 : 1;
    }
    return right.submittedAt - left.submittedAt;
  });
  return sorted;
}

function renderSubmissionPreview(
  submissionPreview: CodeSubmissionPreview,
): string {
  return (
    `Submitter: ${submissionPreview.submittedId}\n` +
    `Submitted at: ${new Date(submissionPreview.submittedAt).toLocaleTimeString()}\n` +
    `Compiled: ${submissionPreview.compiled ? "yes" : "no"}\n` +
    `Passed: ${submissionPreview.passed ? "yes" : "no"}\n` +
    `Tests: ${submissionPreview.passedCount} passed / ${submissionPreview.failedCount} failed\n\n` +
    `Preview:\n${submissionPreview.codePreview}`
  );
}

export function renderSubmissionStatusLabel(
  submissionPreview: CodeSubmissionPreview,
): string {
  if (submissionPreview.timeout) {
    return "Timed out";
  }

  if (submissionPreview.runtimeError) {
    return "Runtime error";
  }
  if (!submissionPreview.compiled) {
    return "Compilation error";
  }

  if (submissionPreview.passed) {
    return "Passed all tests";
  }

  return "Failed tests";
}

function getInputValue(selector: string): string | null {
  return (
    document.querySelector<HTMLInputElement>(selector)?.value.trim() || null
  );
}

function getSelectValue(selector: string): string | null {
  return document.querySelector<HTMLSelectElement>(selector)?.value || null;
}
