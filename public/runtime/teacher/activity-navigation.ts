import type { DeclarativeActivityType as ActivityType } from "../../../src/shared/authoring/activity-schema.js";
import type { ActivityStateSummary } from "../../../src/shared/ws/connect.js";
import type { ActivityTimerStatePayload } from "../../../src/shared/ws/timer.js";
import type { ActivityPhase } from "../../../src/shared/ws/tps.js";
import { formatMessage } from "../i18n/format-message.js";
import messages from "../messages/teacher-activity-navigation.json";

interface ActivityDisplayMetadata {
  activityId: string;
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
}

export interface ActivityNavigationController {
  setManifestMetadata(
    activityMetadataList: Array<{
      activityId: string;
      activityType: ActivityType;
      title: string;
      subtitle: string;
      order: number;
    }>,
  ): void;
  bootstrapActivitiesFromManifest(): void;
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

const manifestMetadataByActivityId = new Map<string, ActivityDisplayMetadata>();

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
  let selectedTimerBadgeIntervalId: number | null = null;

  navigationSelectElement.addEventListener("change", () => {
    setSelectedActivity(navigationSelectElement.value);
  });

  function setManifestMetadata(
    activityMetadataList: Array<{
      activityId: string;
      activityType: ActivityType;
      title: string;
      subtitle: string;
      order: number;
    }>,
  ): void {
    replaceGlobalManifestMetadata(
      activityMetadataList.map((activityMetadata) => ({
        activityId: activityMetadata.activityId,
        activityType: activityMetadata.activityType,
        title: activityMetadata.title,
        subtitle: activityMetadata.subtitle,
        order: activityMetadata.order,
      })),
    );
  }

  function bootstrapActivitiesFromManifest(): void {
    const manifestActivities = buildManifestActivities();

    activities = manifestActivities;

    if (
      !selectedActivityId ||
      !manifestActivities.some(
        (activity) => activity.activityId === selectedActivityId,
      )
    ) {
      selectedActivityId = manifestActivities[0]?.activityId ?? null;
    }

    renderNavigation();
    renderSelectedActivity();
  }

  function applyActivityStateSummaries(
    activitySummaries: ActivityStateSummary[],
  ): void {
    if (activitySummaries.length === 0) {
      bootstrapActivitiesFromManifest();
      return;
    }

    const manifestActivities = buildManifestActivities();
    const activitySummaryById = new Map(
      activitySummaries.map((activitySummary) => [
        activitySummary.activityId,
        activitySummary,
      ]),
    );

    activities = manifestActivities
      .map((manifestActivity) => {
        const matchingSummary = activitySummaryById.get(
          manifestActivity.activityId,
        );

        if (!matchingSummary) {
          return manifestActivity;
        }

        return {
          activityId: matchingSummary.activityId,
          type: matchingSummary.type,
          title: manifestActivity.title,
          subtitle: manifestActivity.subtitle,
          order: manifestActivity.order,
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
      nextOptionElement.textContent = formatMessage(messages.selectOption, {
        title: activity.title,
        type: activity.type,
      });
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
      stopSelectedTimerBadgeInterval();
      selectedTitleElement.textContent = messages.empty.title;
      selectedMetaElement.textContent = messages.empty.meta;
      selectedPhaseBadgeElement.textContent = messages.empty.phaseBadge;
      selectedPhaseBadgeElement.className =
        "dashboard-chip dashboard-chip-phase dashboard-chip-phase-inactive";
      selectedTimerBadgeElement.textContent = messages.empty.timerBadge;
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

    renderSelectedTimerBadge(selectedActivity);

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
  }

  function notifyListeners(): void {
    for (const listener of listeners) {
      listener();
    }
  }

  function renderSelectedTimerBadge(activity: ActivityViewModel): void {
    stopSelectedTimerBadgeInterval();

    selectedTimerBadgeElement.textContent = renderTimerBadgeLabel(activity.timer);

    if (!activity.timer.running || !activity.timer.endsAt) {
      return;
    }

    selectedTimerBadgeIntervalId = window.setInterval(() => {
      const latestSelectedActivity =
        activities.find(
          (candidateActivity) =>
            candidateActivity.activityId === selectedActivityId,
        ) ?? null;

      if (!latestSelectedActivity) {
        stopSelectedTimerBadgeInterval();
        selectedTimerBadgeElement.textContent = messages.empty.timerBadge;
        return;
      }

      selectedTimerBadgeElement.textContent = renderTimerBadgeLabel(
        latestSelectedActivity.timer,
      );

      if (!latestSelectedActivity.timer.running || !latestSelectedActivity.timer.endsAt) {
        stopSelectedTimerBadgeInterval();
      }
    }, 250);
  }

  function stopSelectedTimerBadgeInterval(): void {
    if (selectedTimerBadgeIntervalId === null) {
      return;
    }

    window.clearInterval(selectedTimerBadgeIntervalId);
    selectedTimerBadgeIntervalId = null;
  }

  return {
    setManifestMetadata,
    bootstrapActivitiesFromManifest,
    applyActivityStateSummaries,
    applyPhaseChange,
    applyTimerState,
    getSelectedActivity,
    subscribe,
  };
}

function buildManifestActivities(): ActivityViewModel[] {
  return Array.from(manifestMetadataByActivityId.values())
    .sort((leftMetadata, rightMetadata) => {
      if (leftMetadata.order !== rightMetadata.order) {
        return leftMetadata.order - rightMetadata.order;
      }

      return leftMetadata.activityId.localeCompare(rightMetadata.activityId);
    })
    .map((metadata) =>
      createFallbackActivity(metadata.activityId, metadata.activityType),
    );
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
  const knownMetadata = manifestMetadataByActivityId.get(activityId);

  if (knownMetadata) {
    return knownMetadata;
  }

  return {
    activityId,
    title: formatMessage(messages.fallback.title, { activityId }),
    subtitle: type.toUpperCase(),
    order: 999,
    activityType: type,
  };
}

export function replaceGlobalManifestMetadata(
  activityMetadataList: ActivityDisplayMetadata[],
): void {
  manifestMetadataByActivityId.clear();

  for (const activityMetadata of activityMetadataList) {
    manifestMetadataByActivityId.set(activityMetadata.activityId, {
      activityId: activityMetadata.activityId,
      activityType: activityMetadata.activityType,
      title: activityMetadata.title,
      subtitle: activityMetadata.subtitle,
      order: activityMetadata.order,
    });
  }
}

function renderPhaseBadgeLabel(phase: ActivityPhase): string {
  return messages.phaseBadge[phase] ?? messages.phaseBadge.INACTIVE;
}

function renderTimerBadgeLabel(
  timer: ActivityTimerStatePayload,
): string {
  if (
    timer.durationMs === null &&
    timer.remainingMs === null &&
    timer.endsAt === null
  ) {
    return messages.timerBadge.none;
  }

  if (timer.running && timer.endsAt) {
    return formatMessage(messages.timerBadge.active, {
      remaining: formatRemainingTime(Math.max(0, timer.endsAt - Date.now())),
    });
  }

  return formatMessage(messages.timerBadge.active, {
    remaining: formatRemainingTime(timer.remainingMs ?? timer.durationMs ?? 0),
  });
}

function formatRemainingTime(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
}
