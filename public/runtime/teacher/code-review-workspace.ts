import type {
  CodeActivityStateSummary,
  CodeSubmissionPreview,
} from "../../../src/shared/ws/code-editor.js";
import type { ActivityStateSummary } from "../../../src/shared/ws/connect.js";
import type { SelectedActivitySummary } from "./activity-navigation.js";

export interface CodeReviewWorkspaceDependencies {
  getSocket(): WebSocket | null;
  sectionElement: HTMLElement;
  filterStatusElement: HTMLSelectElement;
  sortModeElement: HTMLSelectElement;
  submissionRailElement: HTMLElement;
  previewTitleElement: HTMLElement;
  previewMetaElement: HTMLElement;
  previewStatusElement: HTMLElement;
  previewTestsElement: HTMLElement;
  previewCodeElement: HTMLElement;
  pinButtonElement: HTMLButtonElement;
  clearPinButtonElement: HTMLButtonElement;
  workspaceStatusElement: HTMLElement;
}

export interface CodeReviewWorkspaceControllerRenderData {
  selectedActivity: SelectedActivitySummary | null;
  activitySummaries: ActivityStateSummary[];
  codeActivities: CodeActivityStateSummary[];
}

export interface CodeReviewWorkspaceController {
  render(data: CodeReviewWorkspaceControllerRenderData): void;
}

export function createCodeReviewWorkspaceController(
  dependencies: CodeReviewWorkspaceDependencies,
): CodeReviewWorkspaceController {
  const {
    getSocket,
    sectionElement,
    filterStatusElement,
    sortModeElement,
    submissionRailElement,
    previewTitleElement,
    previewMetaElement,
    previewStatusElement,
    previewTestsElement,
    previewCodeElement,
    pinButtonElement,
    clearPinButtonElement,
    workspaceStatusElement,
  } = dependencies;

  const selectedSubmitterByActivityId = new Map<string, string>();

  function getVisibleSubmissions(
    submissions: CodeSubmissionPreview[],
  ): CodeSubmissionPreview[] {
    return sortAndFilterSubmissions(
      submissions,
      filterStatusElement.value || "all",
      sortModeElement.value || "latest",
    );
  }

  function getSelectedSubmission(
    activityId: string,
    submissions: CodeSubmissionPreview[],
  ): CodeSubmissionPreview | null {
    const selectedSubmitterId =
      selectedSubmitterByActivityId.get(activityId) ?? null;
    if (!selectedSubmitterId) {
      return null;
    }

    return (
      submissions.find(
        (submission) => submission.submittedId === selectedSubmitterId,
      ) ?? null
    );
  }

  function render(data: CodeReviewWorkspaceControllerRenderData): void {
    const selectedActivity = data.selectedActivity;

    if (!selectedActivity || selectedActivity.type !== "code") {
      sectionElement.hidden = true;
      workspaceStatusElement.textContent = "No code activity selected.";
      return;
    }

    sectionElement.hidden = false;

    const activitySummary =
      data.activitySummaries.find(
        (summary) => summary.activityId === selectedActivity.activityId,
      ) ?? null;
    const codeSummary =
      data.codeActivities.find(
        (summary) => summary.activityId === selectedActivity.activityId,
      ) ?? null;

    const submissions = getVisibleSubmissions(
      codeSummary?.latestSubmissions ?? [],
    );
    const pinnedSubmitterId =
      activitySummary?.pinnedSubmission?.submittedId ?? null;
    const preferredSubmitterId =
      selectedSubmitterByActivityId.get(selectedActivity.activityId) ??
      pinnedSubmitterId ??
      null;
    const selectedSubmitterId =
      submissions.find(
        (submission) => submission.submittedId === preferredSubmitterId,
      )?.submittedId ??
      submissions[0]?.submittedId ??
      null;

    if (selectedSubmitterId) {
      selectedSubmitterByActivityId.set(
        selectedActivity.activityId,
        selectedSubmitterId,
      );
    }

    renderSubmissionRail(
      selectedActivity.activityId,
      submissions,
      selectedSubmitterId,
      pinnedSubmitterId,
      selectedActivity,
    );

    const selectedSubmission = getSelectedSubmission(
      selectedActivity.activityId,
      submissions,
    );

    renderPreview(selectedActivity, selectedSubmission, pinnedSubmitterId);

    const socket = getSocket();
    const socketConnected = socket?.readyState === WebSocket.OPEN;
    const canPin =
      selectedActivity.phase === "SHARE" &&
      !!selectedSubmission &&
      socketConnected;
    const canClearPin =
      selectedActivity.phase === "SHARE" &&
      !!pinnedSubmitterId &&
      socketConnected;

    pinButtonElement.disabled = !canPin;
    clearPinButtonElement.disabled = !canClearPin;

    pinButtonElement.onclick = () => {
      const nextSocket = getSocket();
      const currentSelectedSubmission = getSelectedSubmission(
        selectedActivity.activityId,
        submissions,
      );

      if (
        !nextSocket ||
        nextSocket.readyState !== WebSocket.OPEN ||
        !currentSelectedSubmission
      ) {
        workspaceStatusElement.textContent =
          "The teacher WebSocket is not connected or no submission is selected. Cannot pin submission.";
        return;
      }

      nextSocket.send(
        JSON.stringify({
          type: "pin_submission_update",
          payload: {
            activityId: selectedActivity.activityId,
            action: "pin",
            submittedId: currentSelectedSubmission.submittedId,
          },
        }),
      );
      workspaceStatusElement.textContent =
        `Pin request sent for ${formatSubmissionLabel(currentSelectedSubmission.submittedId)}.`;
    };

    clearPinButtonElement.onclick = () => {
      const nextSocket = getSocket();
      if (!nextSocket || nextSocket.readyState !== WebSocket.OPEN) {
        workspaceStatusElement.textContent =
          "The teacher WebSocket is not connected. Cannot clear pin.";
        return;
      }

      nextSocket.send(
        JSON.stringify({
          type: "pin_submission_update",
          payload: {
            activityId: selectedActivity.activityId,
            action: "clear",
          },
        }),
      );
      workspaceStatusElement.textContent =
        `Clear pin request sent for ${selectedActivity.activityId}.`;
    };

    if (selectedActivity.phase !== "SHARE") {
      workspaceStatusElement.textContent =
        "Pinning becomes active during Share phase.";
    } else if (!selectedSubmission) {
      workspaceStatusElement.textContent =
        "No submission matches the current filter.";
    } else if (pinnedSubmitterId) {
      workspaceStatusElement.textContent =
        `Pinned submission: ${formatSubmissionLabel(pinnedSubmitterId)}.`;
    } else {
      workspaceStatusElement.textContent =
        "Select a submission and pin it for the Share phase.";
    }
  }

  function renderSubmissionRail(
    activityId: string,
    submissions: CodeSubmissionPreview[],
    selectedSubmitterId: string | null,
    pinnedSubmitterId: string | null,
    selectedActivity: SelectedActivitySummary,
  ): void {
    if (submissions.length === 0) {
      submissionRailElement.innerHTML =
        `<div class="dashboard-empty-state">No code submissions match the current filters.</div>`;
      return;
    }

    submissionRailElement.innerHTML = submissions
      .map((submission) => {
        const status = getSubmissionStatusPresentation(submission);
        const selectedClass =
          submission.submittedId === selectedSubmitterId
            ? "dashboard-submission-tab dashboard-submission-tab-active"
            : "dashboard-submission-tab";
        const pinnedBadge =
          submission.submittedId === pinnedSubmitterId
            ? `<span class="dashboard-submission-tab-pill">Pinned</span>`
            : "";

        return (
          `<button ` +
          `type="button" ` +
          `class="${selectedClass}" ` +
          `data-submitter-id="${submission.submittedId}">` +
          `<span class="dashboard-submission-tab-top">` +
          `<span class="dashboard-submission-tab-title">${formatSubmissionLabel(submission.submittedId)}</span>` +
          pinnedBadge +
          `</span>` +
          `<span class="dashboard-submission-tab-status ${status.tabVariant}">${status.label}</span>` +
          `<span class="dashboard-submission-tab-meta">${new Date(
            submission.submittedAt,
          ).toLocaleTimeString()}</span>` +
          `<span class="dashboard-submission-tab-meta">${submission.passedCount} passed · ${submission.failedCount} failed</span>` +
          `</button>`
        );
      })
      .join("");

    const tabButtons = submissionRailElement.querySelectorAll<HTMLButtonElement>(
      "[data-submitter-id]",
    );
    for (const tabButton of tabButtons) {
      tabButton.addEventListener("click", () => {
        const nextSelectedSubmissionId = tabButton.dataset.submitterId ?? null;
        if (!nextSelectedSubmissionId) {
          return;
        }

        selectedSubmitterByActivityId.set(activityId, nextSelectedSubmissionId);

        for (const nextButton of tabButtons) {
          nextButton.classList.toggle(
            "dashboard-submission-tab-active",
            nextButton.dataset.submitterId === nextSelectedSubmissionId,
          );
        }

        const nextSelectedSubmission =
          submissions.find(
            (submission) => submission.submittedId === nextSelectedSubmissionId,
          ) ?? null;

        renderPreview(
          selectedActivity,
          nextSelectedSubmission,
          pinnedSubmitterId,
        );

        const socketConnected = getSocket()?.readyState === WebSocket.OPEN;
        pinButtonElement.disabled = !nextSelectedSubmission || !socketConnected;
        clearPinButtonElement.disabled = !pinnedSubmitterId || !socketConnected;

        workspaceStatusElement.textContent = nextSelectedSubmission
          ? `Selected submission: ${formatSubmissionLabel(nextSelectedSubmission.submittedId)}.`
          : "No submission is currently available for preview.";
      });
    }
  }

  function renderPreview(
    selectedActivity: SelectedActivitySummary,
    submission: CodeSubmissionPreview | null,
    pinnedSubmitterId: string | null,
  ): void {
    if (!submission) {
      previewTitleElement.textContent = "No submission selected";
      previewMetaElement.textContent = selectedActivity.activityId;
      previewStatusElement.textContent = "No submission available";
      previewStatusElement.className = "dashboard-review-preview-status";
      previewTestsElement.textContent = "No test summary available";
      previewCodeElement.textContent = "No code preview available";
      return;
    }

    const status = getSubmissionStatusPresentation(submission);
    previewTitleElement.textContent = formatSubmissionLabel(
      submission.submittedId,
    );
    previewMetaElement.textContent =
      `${new Date(submission.submittedAt).toLocaleTimeString()} · ` +
      `${selectedActivity.activityId} · ` +
      `${submission.submittedId}${
        pinnedSubmitterId === submission.submittedId ? " · pinned" : ""
      }`;
    previewStatusElement.textContent = status.label;
    previewStatusElement.className =
      `dashboard-review-preview-status ${status.previewVariant}`;
    previewTestsElement.textContent =
      `${submission.passedCount} passed · ${submission.failedCount} failed`;
    previewCodeElement.textContent = submission.codePreview;
  }

  return {
    render,
  };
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

  return [...filtered].sort((left, right) => {
    if (sortMode === "correctness") {
      if (left.passed === right.passed) {
        return right.submittedAt - left.submittedAt;
      }

      return left.passed ? -1 : 1;
    }

    return right.submittedAt - left.submittedAt;
  });
}

function formatSubmissionLabel(submittedId: string): string {
  if (submittedId.length <= 22) {
    return submittedId;
  }

  return `${submittedId.slice(0, 8)}...${submittedId.slice(-6)}`;
}

function getSubmissionStatusPresentation(submission: CodeSubmissionPreview): {
  label: string;
  tabVariant: string;
  previewVariant: string;
} {
  if (submission.timeout) {
    return {
      label: "Timed out",
      tabVariant: "dashboard-submission-tab-status-timeout",
      previewVariant: "dashboard-review-preview-status-timeout",
    };
  }

  if (submission.runtimeError) {
    return {
      label: "Runtime error",
      tabVariant: "dashboard-submission-tab-status-error",
      previewVariant: "dashboard-review-preview-status-error",
    };
  }

  if (!submission.compiled) {
    return {
      label: "Compilation error",
      tabVariant: "dashboard-submission-tab-status-error",
      previewVariant: "dashboard-review-preview-status-error",
    };
  }

  if (submission.passed) {
    return {
      label: "Passed all tests",
      tabVariant: "dashboard-submission-tab-status-pass",
      previewVariant: "dashboard-review-preview-status-pass",
    };
  }

  return {
    label: "Failed tests",
    tabVariant: "dashboard-submission-tab-status-fail",
    previewVariant: "dashboard-review-preview-status-fail",
  };
}
