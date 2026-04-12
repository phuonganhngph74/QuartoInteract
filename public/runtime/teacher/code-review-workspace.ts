import type {
  CodeActivityStateSummary,
  CodeSubmissionPreview,
} from "../../../src/shared/ws/code-editor.js";
import type { ActivityStateSummary } from "../../../src/shared/ws/connect.js";
import type { SelectedActivitySummary } from "./activity-navigation.js";
import { renderSubmissionStatusLabel } from "./code-submission-view.js";

export interface CodeReviewWorkspaceDependencies {
  getSocket(): WebSocket | null;
  sectionElement: HTMLElement;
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

  function getSelectedSubmission(
    activityId: string,
    submissions: CodeSubmissionPreview[],
  ): CodeSubmissionPreview | null {
    const selectedSubmittedId =
      selectedSubmitterByActivityId.get(activityId) ?? null;
    if (!selectedSubmittedId) {
      return null;
    }

    return (
      submissions.find(
        (submission) => submission.submittedId === selectedSubmittedId,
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

    const submissions = codeSummary?.latestSubmissions ?? [];
    const pinnedSubmitterId =
      activitySummary?.pinnedSubmission?.submittedId ?? null;

    const selectedSubmitterId =
      selectedSubmitterByActivityId.get(selectedActivity.activityId) ??
      pinnedSubmitterId ??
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
    );

    const selectedSubmission = getSelectedSubmission(
      selectedActivity.activityId,
      submissions,
    );

    renderPreview(selectedActivity, selectedSubmission, pinnedSubmitterId);

    const canPin =
      selectedActivity.phase === "SHARE" &&
      !!selectedSubmission &&
      !!getSocket() &&
      getSocket()?.readyState === WebSocket.OPEN;

    const canClearPin =
      selectedActivity.phase === "SHARE" &&
      !!pinnedSubmitterId &&
      !!getSocket() &&
      getSocket()?.readyState === WebSocket.OPEN;

    pinButtonElement.disabled = !canPin;
    clearPinButtonElement.disabled = !canClearPin;

    pinButtonElement.onclick = () => {
      const socket = getSocket();
      const currentSelectedSubmission = getSelectedSubmission(
        selectedActivity.activityId,
        submissions,
      );

      if (
        !socket ||
        socket.readyState !== WebSocket.OPEN ||
        !currentSelectedSubmission
      ) {
        workspaceStatusElement.textContent =
          "The teacher WebSocket is not connected or no submission is selected. Cannot pin submission.";
        return;
      }

      socket.send(
        JSON.stringify({
          type: "pin_submission_update",
          payload: {
            activityId: selectedActivity.activityId,
            action: "pin",
            submittedId: currentSelectedSubmission.submittedId,
          },
        }),
      );
      workspaceStatusElement.textContent = `Pin request sent for submission ${currentSelectedSubmission.submittedId}.`;
    };

    clearPinButtonElement.onclick = () => {
      const socket = getSocket();

      if (!socket || socket.readyState !== WebSocket.OPEN) {
        workspaceStatusElement.textContent =
          "The teacher WebSocket is not connected. Cannot clear pin.";
        return;
      }
      socket.send(
        JSON.stringify({
          type: "pin_submission_update",
          payload: {
            activityId: selectedActivity.activityId,
            action: "clear",
          },
        }),
      );

      workspaceStatusElement.textContent = `Clear pin request sent for activity ${selectedActivity.activityId}.`;
    };

    if (selectedActivity.phase !== "SHARE") {
      workspaceStatusElement.textContent =
        "Pinning becomes active during Share phase.";
    } else if (!selectedSubmission) {
      workspaceStatusElement.textContent =
        "No submission is available for pinning yet.";
    } else if (pinnedSubmitterId) {
      workspaceStatusElement.textContent = `Pinned submission: ${pinnedSubmitterId}`;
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
  ): void {
    if (submissions.length === 0) {
      submissionRailElement.innerHTML = `<div class="dashboard-empty-state">No code submissions are available yet.</div>`;
      return;
    }

    submissionRailElement.innerHTML = submissions
      .map((submission) => {
        const selectedClass =
          submission.submittedId === selectedSubmitterId
            ? "dashboard-submission-tab dashboard-submission-tab-active"
            : "dashboard-submission-tab";
        const pinnedBadge =
          submission.submittedId === pinnedSubmitterId
            ? `<span class="dashboard-submission-tab-pill">Pinned</span>`
            : "";
        const statusLabel = renderSubmissionStatusLabel(submission);

        return (
          `<button ` +
          `type="button" ` +
          `class="${selectedClass}" ` +
          `data-submitter-id="${submission.submittedId}">` +
          `<span class="dashboard-submission-tab-top">` +
          `<span class="dashboard-submission-tab-title">${submission.submittedId}</span>` +
          pinnedBadge +
          `</span>` +
          `<span class="dashboard-submission-tab-meta">${statusLabel}</span>` +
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

        selectedSubmitterByActivityId.set(
          activityId,
          nextSelectedSubmissionId,
        );

        const nextSubmissions =
          Array.from(
            submissionRailElement.querySelectorAll<HTMLButtonElement>(
              "[data-submitter-id]",
            ),
          ) ?? [];
        for (const nextButton of nextSubmissions) {
          nextButton.classList.toggle(
            "dashboard-submission-tab-active",
            nextButton.dataset.submitterId === nextSelectedSubmissionId,
          );
        }

        const nextSelectedSubmission =
          submissions.find(
            (submission) => submission.submittedId === nextSelectedSubmissionId,
          ) ?? null;

        previewTitleElement.textContent = nextSelectedSubmission
          ? nextSelectedSubmission.submittedId
          : "No submission selected";
        previewMetaElement.textContent = nextSelectedSubmission
          ? `${new Date(nextSelectedSubmission.submittedAt).toLocaleTimeString()} · ${activityId}`
          : activityId;
        previewStatusElement.textContent = nextSelectedSubmission
          ? `${renderSubmissionStatusLabel(nextSelectedSubmission)}${
              pinnedSubmitterId === nextSelectedSubmission.submittedId
                ? " currently pinned"
                : ""
            }`
          : "No submission is currently available for preview.";
        previewTestsElement.textContent = nextSelectedSubmission
          ? `${nextSelectedSubmission.passedCount} passed, ${nextSelectedSubmission.failedCount} failed`
          : "No test summary available";
        previewCodeElement.textContent =
          nextSelectedSubmission?.codePreview ?? "No code preview available";

        const socket = getSocket();
        const canPin =
          !!nextSelectedSubmission &&
          socket?.readyState === WebSocket.OPEN;
        const canClearPin =
          !!pinnedSubmitterId &&
          socket?.readyState === WebSocket.OPEN;

        pinButtonElement.disabled = !canPin;
        clearPinButtonElement.disabled = !canClearPin;

        workspaceStatusElement.textContent = nextSelectedSubmission
          ? `Selected submission: ${nextSelectedSubmission.submittedId}`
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
      previewStatusElement.textContent =
        "No submission is currently available for preview.";
      previewTestsElement.textContent = "No test summary available";
      previewCodeElement.textContent = "No code preview available";
      return;
    }

    previewTitleElement.textContent = submission.submittedId;
    previewMetaElement.textContent = `${new Date(submission.submittedAt).toLocaleTimeString()} · ${selectedActivity.activityId}`;

    const pinnedLabel =
      pinnedSubmitterId === submission.submittedId ? " currently pinned" : "";
    previewStatusElement.textContent = `${renderSubmissionStatusLabel(submission)}${pinnedLabel}`;
    previewTestsElement.textContent = `${submission.passedCount} passed, ${submission.failedCount} failed`;
    previewCodeElement.textContent = submission.codePreview;
  }

  return {
    render,
  };
}
