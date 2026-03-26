import type { ActivityType } from "../../../src/shared/ws/base.js";
import type { ActivityStateSummary } from "../../../src/shared/ws/connect.js";
import type { ActivityTimerStatePayload } from "../../../src/shared/ws/timer.js";
import type { ActivityPhase } from "../../../src/shared/ws/tps.js";
import { formatRemainingTime } from "../tps/timer-display.js";

interface ActivityDisplayMetadata {
  title: string;
  subtitle: string;
  order: number;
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

const fallbackMetadataByActivityId: Record<string, ActivityDisplayMetadata> = {
  quiz_scope_01: {
    title: "Slide 8 · Conceptual quiz",
    subtitle: "EP 1 · Quiz + Peer Instruction",
    order: 10,
  },
  code_swap_01: {
    title: "Slide 14 · Swap exercise",
    subtitle: "EP 2 · Code + TPS",
    order: 20,
  },
  poll_confidence_01: {
    title: "Slide 22 · Confidence poll",
    subtitle: "EP 3 · Confidence poll",
    order: 30,
  },
};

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

    activities = createFallbackActivities();

    if (!selectedActivityId) {
      selectedActivityId = "code_swap_01";
    }

    renderNavigation();
    renderSelectedActivity();
  }

  function applyActivityStateSummaries(
    activitySummaries: ActivityStateSummary[],
  ): void {
    if (activitySummaries.length === 0) {
      bootstrapFallbackActivities();
      return;
    }

    const activitiesById = new Map<string, ActivityViewModel>(
      createFallbackActivities().map((activity) => [activity.activityId, activity]),
    );

    for (const activitySummary of activitySummaries) {
      const metadata = getActivityDisplayMetadata(
        activitySummary.activityId,
        activitySummary.type,
      );

      activitiesById.set(activitySummary.activityId, {
        activityId: activitySummary.activityId,
        type: activitySummary.type,
        title: metadata.title,
        subtitle: metadata.subtitle,
        order: metadata.order,
        phase: activitySummary.phase,
        timer: activitySummary.timer,
      });
    }

    activities = Array.from(activitiesById.values()).sort(
      (leftActivity, rightActivity) => {
        if (leftActivity.order !== rightActivity.order) {
          return leftActivity.order - rightActivity.order;
        }
        return leftActivity.activityId.localeCompare(rightActivity.activityId);
      },
    );

    if (
      !selectedActivityId ||
      !activities.some((activity) => activity.activityId === selectedActivityId)
    ) {
      selectedActivityId = activities[0].activityId ?? null;
    }

    renderNavigation();
    renderSelectedActivity();
  }

  function applyPhaseChange(activityId: string, phase: ActivityPhase): void {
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
    const selectedActivity = activities.find(
      (activity) => activity.activityId === selectedActivityId,
    );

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
      nextOptionElement.textContent = `${activity.title} · ${activity.subtitle}`;
      navigationSelectElement.appendChild(nextOptionElement);
    }

    if (selectedActivityId) {
      navigationSelectElement.value = selectedActivityId;
    }
  }

  function renderSelectedActivity(): void {
    const selectedActivity =
      activities.find(
        (activity) => activity.activityId === selectedActivityId,
      ) ?? null;

    if (!selectedActivity) {
      selectedTitleElement.textContent = "No activity selected";
      selectedMetaElement.textContent =
        "Connect the teacher dashboard to load live activity state";
      selectedPhaseBadgeElement.textContent = "No phase";
      selectedPhaseBadgeElement.className =
        "dashboard-chip dashboard-chip-phase dashboard-chip-phase-inactive";
      selectedTimerBadgeElement.textContent = "No timer";
      syncUtilityInputs(null);
      return;
    }

    selectedTitleElement.textContent = selectedActivity.title;
    selectedMetaElement.textContent = `${selectedActivity.subtitle} · ${selectedActivity.type}`;

    selectedPhaseBadgeElement.textContent = renderPhaseBadgeLabel(
      selectedActivity.phase,
    );
    selectedPhaseBadgeElement.className = `dashboard-chip dashboard-chip-phase dashboard-chip-phase-${selectedActivity.phase.toLowerCase()}`;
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
    utilityInputElements.timerActivityTypeSelectElement.value =
      nextActivityType;
    utilityInputElements.shareActivityIdInputElement.value =
      activity?.type === "code" ? nextActivityId : "";

    const nextCodeFilterValue = activity?.type === "code" ? nextActivityId : "";
    const previsCodeFilterValue =
      utilityInputElements.codeFilterActivityIdInputElement.value;
    utilityInputElements.codeFilterActivityIdInputElement.value =
      nextCodeFilterValue;

    if (nextCodeFilterValue !== previsCodeFilterValue) {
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

function createFallbackActivities(): ActivityViewModel[] {
  return [
    createFallbackActivity("quiz_scope_01", "quiz"),
    createFallbackActivity("code_swap_01", "code"),
    createFallbackActivity("poll_confidence_01", "poll"),
  ];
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
  const knownMetadata = fallbackMetadataByActivityId[activityId];

  if (knownMetadata) {
    return knownMetadata;
  }

  return {
    title: `Activity: ${activityId}`,
    subtitle: `Type: ${type.toUpperCase()}`,
    order: 999,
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

function renderTimerBadgeLabel(timer: ActivityTimerStatePayload): string {
  if (
    timer.durationMs === null &&
    timer.remainingMs === null &&
    timer.endsAt === null
  ) {
    return "No timer";
  }

  if (timer.running && timer.endsAt) {
    return `Time remaining: ${formatRemainingTime(Math.max(0, timer.endsAt - Date.now()))}`;
  }

  return `Timer: ${formatRemainingTime(timer.remainingMs ?? timer.durationMs ?? 0)}`;
}
