import type {
  CodeActivityStateSummary,
  CodeSubmissionPreview,
} from "../../../src/shared/ws/code-editor.js";
import type {
  PollActivityStateSummary,
  QuizActivityStateSummary,
} from "../../../src/shared/ws/connect.js";
import type { SelectedActivitySummary } from "./activity-navigation.js";

export interface ActivityPanelsRenderData {
  selectedActivity: SelectedActivitySummary | null;
  quizActivities: QuizActivityStateSummary[];
  pollActivities: PollActivityStateSummary[];
  codeActivities: CodeActivityStateSummary[];
}

export function renderSelectedActivityPanels(
  chartTitleElement: HTMLElement,
  chartSubtitleElement: HTMLElement,
  chartBodyElement: HTMLElement,
  recentSubmissionsElement: HTMLElement,
  data: ActivityPanelsRenderData,
) {
  if (!data.selectedActivity) {
    chartTitleElement.textContent = "Selected activity overview";
    chartSubtitleElement.textContent =
      "Choose an activity from the dashboard navigation.";
    chartBodyElement.innerHTML = `<div class="dashboard-empty-state">No live activity selected.</div>`;
    recentSubmissionsElement.innerHTML = `<div class="dashboard-empty-state">Select a code activity to inspect recent submissions.</div>`;
    return;
  }

  if (data.selectedActivity.type === "quiz") {
    const quizSummary =
      data.quizActivities.find(
        (summary) => summary.activityId === data.selectedActivity?.activityId,
      ) ?? null;

    chartTitleElement.textContent = "Quiz answer distribution";
    chartSubtitleElement.textContent =
      "Live answer counts for the selected quiz activity.";
    chartBodyElement.innerHTML = renderDistributionChart(
      quizSummary?.distribution ?? {},
      quizSummary?.totalSubmissions ?? 0,
    );
    recentSubmissionsElement.innerHTML = `<div class="dashboard-empty-state">Recent code submissions are only available for code activities.</div>`;
    return;
  }

  if (data.selectedActivity.type === "poll") {
    const pollSummary =
      data.pollActivities.find(
        (summary) => summary.activityId === data.selectedActivity?.activityId,
      ) ?? null;

    chartTitleElement.textContent = "Poll distribution";
    chartSubtitleElement.textContent =
      "Live response groups for the selected poll activity.";
    chartBodyElement.innerHTML = renderDistributionChart(
      pollSummary?.distribution ?? {},
      pollSummary?.totalSubmissions ?? 0,
    );
    recentSubmissionsElement.innerHTML = `<div class="dashboard-empty-state">Recent code submissions are only available for code activities.</div>`;
    return;
  }

  const codeSummary =
    data.codeActivities.find(
      (summary) => summary.activityId === data.selectedActivity?.activityId,
    ) ?? null;

  const latestSubmissions = codeSummary?.latestSubmissions ?? [];
  const passingCount = latestSubmissions.filter(
    (submission) => submission.passed,
  ).length;
  const compileErrorCount = latestSubmissions.filter(
    (submission) => !submission.compiled,
  ).length;
  const runtimeErrorCount = latestSubmissions.filter(
    (submission) => !!submission.runtimeError,
  ).length;
  const timeoutCount = latestSubmissions.filter(
    (submission) => !!submission.timeout,
  ).length;
  const failingTestCount = latestSubmissions.filter(
    (submission) => submission.compiled && !submission.passed,
  ).length;

  chartTitleElement.textContent = "Code evaluation summary";
  chartSubtitleElement.textContent =
    "Passing, failing, and compilation outcomes for the selected code activity.";
  chartBodyElement.innerHTML = renderCodeOutcomeChart({
    total: codeSummary?.totalSubmissions ?? 0,
    passingCount,
    failingTestCount,
    compileErrorCount,
    runtimeErrorCount,
    timeoutCount,
  });

  recentSubmissionsElement.innerHTML =
    renderRecentCodeSubmissions(latestSubmissions);
}

function renderDistributionChart(
  distribution: Record<string, number>,
  totalSubmissions: number,
): string {
  const distributionEntries = Object.entries(distribution).sort(
    (a, b) => b[1] - a[1],
  );

  if (distributionEntries.length === 0) {
    return `<div class="dashboard-empty-state">No submissions for this activity yet.</div>`;
  }

  return (
    `<div class="dashboard-distribution-chart">` +
    distributionEntries
      .map(([answer, count]) => {
        const percentage =
          totalSubmissions > 0
            ? Math.round((count / totalSubmissions) * 100)
            : 0;

        return (
          `<div class="dashboard-distribution-row">` +
          `<div class="dashboard-distribution-label">${answer}</div>` +
          `<div class="dashboard-distribution-bar-track">` +
          `<div class="dashboard-distribution-bar-fill" style="width:${percentage}%"></div>` +
          `</div>` +
          `<div class="dashboard-distribution-value">${count} · ${percentage}%</div>` +
          `</div>`
        );
      })
      .join("") +
    `</div>`
  );
}

function renderCodeOutcomeChart(input: {
  total: number;
  passingCount: number;
  failingTestCount: number;
  compileErrorCount: number;
  runtimeErrorCount: number;
  timeoutCount: number;
}): string {
  if (input.total === 0) {
    return `<div class="dashboard-empty-state">No submissions for this activity yet.</div>`;
  }

  const outcomeEntries = [
    {
      label: "Pass all tests",
      count: input.passingCount,
    },
    {
      label: "Fail tests",
      count: input.failingTestCount,
    },
    {
      label: "Compilation errors",
      count: input.compileErrorCount,
    },
    {
      label: "Runtime errors",
      count: input.runtimeErrorCount,
    },
    {
      label: "Timeouts",
      count: input.timeoutCount,
    },
  ];

  return (
    `<div class="dashboard-distribution-chart">` +
    outcomeEntries
      .map((entry) => {
        const percentage =
          input.total > 0 ? Math.round((entry.count / input.total) * 100) : 0;

        return (
          `<div class="dashboard-distribution-row">` +
          `<div class="dashboard-distribution-label">${entry.label}</div>` +
          `<div class="dashboard-distribution-bar-track">` +
          `<div class="dashboard-distribution-bar-fill" style="width:${percentage}%"></div>` +
          `</div>` +
          `<div class="dashboard-distribution-value">${entry.count} · ${percentage}%</div>` +
          `</div>`
        );
      })
      .join("") +
    `</div>`
  );
}

function renderRecentCodeSubmissions(
  submissions: CodeSubmissionPreview[],
): string {
  if (submissions.length === 0) {
    return `<div class="dashboard-empty-state">No code submissions for this activity yet.</div>`;
  }

  return (
    `<div class="dashboard-submission-list">` +
    submissions
      .slice(0, 4)
      .map((submission) => renderSubmissionCard(submission))
      .join("") +
    `</div>`
  );
}

function renderSubmissionCard(submission: CodeSubmissionPreview): string {
  const { label, variant } = getSubmissionStatusPresentation(submission);

  return (
    `<article class="dashboard-submission-card">` +
    `<div class="dashboard-submission-card-top">` +
    `<div>` +
    `<div class="dashboard-submission-title">${submission.submittedId}</div>` +
    `<div class="dashboard-submission-meta">${new Date(
      submission.submittedAt,
    ).toLocaleTimeString()}</div>` +
    `</div>` +
    `<span class="dashboard-submission-badge ${variant}">${label}</span>` +
    `</div>` +
    `<div class="dashboard-submission-tests">${submission.passedCount} passed · ${submission.failedCount} failed</div>` +
    `<pre class="dashboard-code-preview">${escapeHtml(
      submission.codePreview,
    )}</pre>` +
    `</article>`
  );
}

function getSubmissionStatusPresentation(submission: CodeSubmissionPreview): {
  label: string;
  variant: string;
} {
  if (submission.timeout) {
    return { label: "Timeout", variant: "dashboard-submission-badge-timeout" };
  }

  if (submission.runtimeError) {
    return {
      label: "Runtime Error",
      variant: "dashboard-submission-badge-error",
    };
  }

  if (!submission.compiled) {
    return {
      label: "Compile Error",
      variant: "dashboard-submission-badge-error",
    };
  }

  if (submission.passed) {
    return { label: "Passed", variant: "dashboard-submission-badge-pass" };
  }

  return {
    label: "Failed Tests",
    variant: "dashboard-submission-badge-fail",
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
