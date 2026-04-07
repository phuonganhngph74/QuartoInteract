import type { DeclarativeActivityType as ActivityType } from "../../../src/shared/authoring/activity-schema.js";
import type { ActivityStateSummary } from "../../../src/shared/ws/connect.js";
import type { ActivityTimerStatePayload } from "../../../src/shared/ws/timer.js";
import type { ActivityPhase } from "../../../src/shared/ws/tps.js";
import { getLessonRouteInfo } from "../lesson-path.js";

interface ActivityDisplayMetadata {
  title: string;
  subtitle: string;
  order: number;
  activityType: ActivityType;
}

export interface SelectedActivitySummary {
  activityId: string;
  type: ActivityType;
  title: string;
  subtitle: string;
  phase: ActivityPhase;
  timer: ActivityTimerStatePayload;
}

interface ActivityViewModel extends SelectedActivitySummary {
  order: number;
}

interface UtilityInputElements {
  quizRevealActivityIdInputElement: HTMLInputElement;
  tpsActivityIdInputElement: HTMLInputElement;
  tpsActivityTypeSelectElement: HTMLSelectElement;
  timerActivityIdInputElement: HTMLInputElement;
  timerActivityTypeSelectElement: HTMLSelectElement;
  shareActivityIdInputElement: HTMLInputElement;
  codeFilterActivityIdInputElement: HTMLInputElement;
}

export interface ActivityNavigationController {
  bootstrapFallbackActivities(): void;
  applyActivityStateSummaries(activitySummaries: ActivityStateSummary[]): void;
  applyPhaseChange(activityId: string, phase: ActivityPhase): void;
  applyTimerState(activityId: string, timer: ActivityTimerStatePayload): void;
  getSelectedActivity(): SelectedActivitySummary | null;
  subscribe(listener: () => void): void;
}

export interface ActivityNavigationDependencies {
  navigationContainerElement: HTMLElement;
  navigationSelectElement: HTMLSelectElement;
  selectedTitleElement: HTMLElement;
  selectedMetaElement: HTMLElement;
  selectedPhaseBadgeElement: HTMLElement;
  selectedTimerBadgeElement: HTMLElement;
  utilityInputElements: UtilityInputElements;
}

const fallbackMetadataByActivityId = new Map<string, ActivityDisplayMetadata>();

void loadGeneratedManifestMetadata();

export function createActivityNavigationController(
  dependencies: ActivityNavigationDependencies,
): ActivityNavigationController {
  const {
    navigationContainerElement,
    navigationSelectElement,
    selectedTitleElement,
    selectedMetaElement,
    selectedPhaseBadgeElement,
    selectedTimerBadgeElement,
    utilityInputElements,
  } = dependencies;

  let activities: ActivityViewModel[] = [];
  let selectedActivityId: string | null = null;
  const listeners: Array<() => void> = [];

  navigationSelectElement.addEventListener("change", () => {
    setSelectedActivity(navigationSelectElement.value);
  });

  function bootstrapFallbackActivities(): void {
    if (activities.length > 0) {
      return;
    }

    const defaultFallbackActivities = buildFallbackActivities();

    activities = defaultFallbackActivities;
    selectedActivityId = defaultFallbackActivities[1]?.activityId ?? defaultFallbackActivities[0]?.activityId ?? null;

    renderNavigation();
    renderSelectedActivity();
  }

  function applyActivityStateSummaries(
    activitySummaries: ActivityStateSummary[],
  ): void {
    const fallbackActivities = buildFallbackActivities();
    const activitySummaryById = new Map(
      activitySummaries.map((activitySummary) => [
        activitySummary.activityId,
        activitySummary,
      ]),
    );

    activities = fallbackActivities
      .map((fallbackActivity) => {
        const matchingSummary = activitySummaryById.get(
          fallbackActivity.activityId,
        );

        if (!matchingSummary) {
          return fallbackActivity;
        }

        return {
          activityId: matchingSummary.activityId,
          type: matchingSummary.type,
          title: fallbackActivity.title,
          subtitle: fallbackActivity.subtitle,
          order: fallbackActivity.order,
          phase: matchingSummary.phase,
          timer: matchingSummary.timer,
        };
      })
      .sort((leftActivity, rightActivity) => {
        if (leftActivity.order !== rightActivity.order) {
          return leftActivity.order - rightActivity.order;
        }

        return leftActivity.activityId.localeCompare(rightActivity.activityId);
      });

    if (
      !selectedActivityId ||
      !activities.some((activity) => activity.activityId === selectedActivityId)
    ) {
      selectedActivityId = activities[0]?.activityId ?? null;
    }

    renderNavigation();
    renderSelectedActivity();
  }

  function applyPhaseChange(
    activityId: string,
    phase: ActivityPhase,
  ): void {
    const matchingActivity = activities.find(
      (activity) => activity.activityId === activityId,
    );

    if (!matchingActivity) {
      return;
    }

    matchingActivity.phase = phase;
    renderNavigation();
    renderSelectedActivity();
  }

  function applyTimerState(
    activityId: string,
    timer: ActivityTimerStatePayload,
  ): void {
    const matchingActivity = activities.find(
      (activity) => activity.activityId === activityId,
    );

    if (!matchingActivity) {
      return;
    }

    matchingActivity.timer = timer;
    renderSelectedActivity();
  }

  function getSelectedActivity(): SelectedActivitySummary | null {
    const selectedActivity =
      activities.find((activity) => activity.activityId === selectedActivityId) ??
      null;

    if (!selectedActivity) {
      return null;
    }

    return {
      activityId: selectedActivity.activityId,
      type: selectedActivity.type,
      title: selectedActivity.title,
      subtitle: selectedActivity.subtitle,
      phase: selectedActivity.phase,
      timer: selectedActivity.timer,
    };
  }

  function subscribe(listener: () => void): void {
    listeners.push(listener);
  }

  function setSelectedActivity(activityId: string): void {
    if (!activities.some((activity) => activity.activityId === activityId)) {
      return;
    }

    selectedActivityId = activityId;
    renderNavigation();
    renderSelectedActivity();
  }

  function renderNavigation(): void {
    navigationContainerElement.innerHTML = "";

    for (const activity of activities) {
      const nextButtonElement = document.createElement("button");
      nextButtonElement.type = "button";
      nextButtonElement.className =
        activity.activityId === selectedActivityId
          ? "dashboard-activity-tab dashboard-activity-tab-active"
          : "dashboard-activity-tab";

      nextButtonElement.innerHTML =
        `<span class="dashboard-activity-tab-title">${activity.title}</span>` +
        `<span class="dashboard-activity-tab-subtitle">${activity.subtitle}</span>`;

      nextButtonElement.addEventListener("click", () => {
        setSelectedActivity(activity.activityId);
      });

      navigationContainerElement.appendChild(nextButtonElement);
    }

    navigationSelectElement.innerHTML = "";

    for (const activity of activities) {
      const nextOptionElement = document.createElement("option");
      nextOptionElement.value = activity.activityId;
      nextOptionElement.textContent = `${activity.title} (${activity.type})`;
      navigationSelectElement.appendChild(nextOptionElement);
    }

    if (selectedActivityId) {
      navigationSelectElement.value = selectedActivityId;
    }
  }

  function renderSelectedActivity(): void {
    const selectedActivity =
      activities.find((activity) => activity.activityId === selectedActivityId) ??
      null;

    if (!selectedActivity) {
      selectedTitleElement.textContent = "No activity selected";
      selectedMetaElement.textContent =
        "Connect the teacher dashboard to load live activity state.";
      selectedPhaseBadgeElement.textContent = "No phase";
      selectedPhaseBadgeElement.className =
        "dashboard-chip dashboard-chip-phase dashboard-chip-phase-inactive";
      selectedTimerBadgeElement.textContent = "No timer";
      syncUtilityInputs(null);
      notifyListeners();
      return;
    }

    selectedTitleElement.textContent = selectedActivity.title;
    selectedMetaElement.textContent =
      `${selectedActivity.subtitle} · ${selectedActivity.activityId}`;

    selectedPhaseBadgeElement.textContent = renderPhaseBadgeLabel(
      selectedActivity.phase,
    );
    selectedPhaseBadgeElement.className =
      `dashboard-chip dashboard-chip-phase dashboard-chip-phase-${selectedActivity.phase.toLowerCase()}`;

    selectedTimerBadgeElement.textContent = renderTimerBadgeLabel(
      selectedActivity.timer,
    );

    syncUtilityInputs(selectedActivity);
    notifyListeners();
  }

  function syncUtilityInputs(activity: ActivityViewModel | null): void {
    const nextActivityId = activity?.activityId ?? "";
    const nextActivityType = activity?.type ?? "quiz";

    utilityInputElements.quizRevealActivityIdInputElement.value =
      activity?.type === "quiz" ? nextActivityId : "";
    utilityInputElements.tpsActivityIdInputElement.value = nextActivityId;
    utilityInputElements.tpsActivityTypeSelectElement.value = nextActivityType;
    utilityInputElements.timerActivityIdInputElement.value = nextActivityId;
    utilityInputElements.timerActivityTypeSelectElement.value = nextActivityType;
    utilityInputElements.shareActivityIdInputElement.value =
      activity?.type === "code" ? nextActivityId : "";

    const nextCodeFilterValue = activity?.type === "code" ? nextActivityId : "";
    const previousCodeFilterValue =
      utilityInputElements.codeFilterActivityIdInputElement.value;

    utilityInputElements.codeFilterActivityIdInputElement.value =
      nextCodeFilterValue;

    if (previousCodeFilterValue !== nextCodeFilterValue) {
      utilityInputElements.codeFilterActivityIdInputElement.dispatchEvent(
        new Event("input", { bubbles: true }),
      );
    }
  }

  function notifyListeners(): void {
    for (const listener of listeners) {
      listener();
    }
  }

  return {
    bootstrapFallbackActivities,
    applyActivityStateSummaries,
    applyPhaseChange,
    applyTimerState,
    getSelectedActivity,
    subscribe,
  };
}

function buildFallbackActivities(): ActivityViewModel[] {
  const defaultFallbackIds: Array<{
    activityId: string;
    type: ActivityType;
  }> =
    fallbackMetadataByActivityId.size > 0
      ? Array.from(fallbackMetadataByActivityId.entries())
          .sort((leftEntry, rightEntry) => leftEntry[1].order - rightEntry[1].order)
          .map(([activityId, metadata]) => ({
            activityId,
            type: metadata.activityType,
          }))
      : [
          { activityId: "quiz_scope_01", type: "quiz" },
          { activityId: "code_swap_01", type: "code" },
          { activityId: "poll_confidence_01", type: "poll" },
        ];

  return defaultFallbackIds.map(({ activityId, type }) =>
    createFallbackActivity(activityId, type),
  );
}

async function loadGeneratedManifestMetadata(): Promise<void> {
  try {
    const { lessonId } = getLessonRouteInfo();
    const response = await fetch(
      `/generated/lessons/${lessonId}/activity-manifest.json`,
    );

    if (!response.ok) {
      return;
    }

    const manifestDocument = (await response.json()) as {
      activities?: Array<{
        activityId: string;
        activityType: ActivityType;
        title: string;
        slideLabel: string;
      }>;
    };

    const nextActivities = manifestDocument.activities ?? [];

    nextActivities.forEach((activityDefinition, index) => {
      fallbackMetadataByActivityId.set(activityDefinition.activityId, {
        title: activityDefinition.title,
        subtitle: activityDefinition.slideLabel,
        order: (index + 1) * 10,
        activityType: activityDefinition.activityType,
      });
    });
  } catch {
    // ignore fallback metadata fetch errors
  }
}

function createFallbackActivity(
  activityId: string,
  type: ActivityType,
): ActivityViewModel {
  const metadata = getActivityDisplayMetadata(activityId, type);

  return {
    activityId,
    type,
    title: metadata.title,
    subtitle: metadata.subtitle,
    order: metadata.order,
    phase: "INACTIVE",
    timer: {
      running: false,
      durationMs: null,
      remainingMs: null,
      startedAt: null,
      endsAt: null,
      updatedAt: null,
    },
  };
}

function getActivityDisplayMetadata(
  activityId: string,
  type: ActivityType,
): ActivityDisplayMetadata {
  const knownMetadata = fallbackMetadataByActivityId.get(activityId);

  if (knownMetadata) {
    return knownMetadata;
  }

  return {
    title: `Activity · ${activityId}`,
    subtitle: type.toUpperCase(),
    order: 999,
    activityType: type,
  };
}

function renderPhaseBadgeLabel(phase: ActivityPhase): string {
  if (phase === "THINK") {
    return "Think phase";
  }

  if (phase === "PAIR") {
    return "Pair phase";
  }

  if (phase === "SHARE") {
    return "Share phase";
  }

  if (phase === "DONE") {
    return "Done";
  }

  return "Inactive";
}

function renderTimerBadgeLabel(
  timer: ActivityTimerStatePayload,
): string {
  if (
    timer.durationMs === null &&
    timer.remainingMs === null &&
    timer.endsAt === null
  ) {
    return "No timer";
  }

  if (timer.running && timer.endsAt) {
    return `Timer · ${formatRemainingTime(
      Math.max(0, timer.endsAt - Date.now()),
    )}`;
  }

  return `Timer · ${formatRemainingTime(
    timer.remainingMs ?? timer.durationMs ?? 0,
  )}`;
}

function formatRemainingTime(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
}
