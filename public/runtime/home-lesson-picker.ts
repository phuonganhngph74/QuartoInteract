import type { LessonMetadata } from "../../src/shared/lessons/lesson-metadata.js";
import { formatMessage } from "./i18n/format-message.js";
import messages from "./messages/home-lesson-picker.json";
import { escapeHtml } from "./utils/escape-html.js";

const lessonPickerStatusElement =
  document.querySelector<HTMLElement>("#lesson-picker-status");
const lessonPickerGridElement =
  document.querySelector<HTMLElement>("#lesson-picker-grid");

if (!lessonPickerStatusElement || !lessonPickerGridElement) {
  throw new Error(messages.errors.missingDom);
}

const lessonPickerStatusElementNode = lessonPickerStatusElement;
const lessonPickerGridElementNode = lessonPickerGridElement;

void initializeLessonPicker();

async function initializeLessonPicker(): Promise<void> {
  try {
    const response = await fetch("/api/lessons");

    if (!response.ok) {
      lessonPickerStatusElementNode.textContent =
        messages.errors.catalogLoadFailed;
      return;
    }

    const lessons = (await response.json()) as LessonMetadata[];

    renderLessonCatalog(lessons);
  } catch {
    lessonPickerStatusElementNode.textContent =
      messages.errors.catalogLoadFailed;
  }
}

function renderLessonCatalog(lessons: LessonMetadata[]): void {
  if (lessons.length === 0) {
    lessonPickerStatusElementNode.textContent = messages.empty.status;
    lessonPickerGridElementNode.hidden = false;
    lessonPickerGridElementNode.innerHTML =
      `<div class="lesson-picker-empty">${messages.empty.state}</div>`;
    return;
  }

  lessonPickerStatusElementNode.textContent = formatMessage(
    messages.catalog.availableCount,
    {
      count: lessons.length,
      suffix: lessons.length === 1 ? "" : "s",
    },
  );

  lessonPickerGridElementNode.hidden = false;
  lessonPickerGridElementNode.innerHTML = lessons
    .map((lesson) => renderLessonCard(lesson))
    .join("");
}

function renderLessonCard(lesson: LessonMetadata): string {
  const lessonLabel = escapeHtml(lesson.teacherRouteLabel ?? lesson.title);
  const courseLabel = lesson.course
    ? `<div class="lesson-card-meta">${escapeHtml(lesson.course)}</div>`
    : "";
  const descriptionLabel = lesson.description
    ? `<div class="lesson-card-meta">${escapeHtml(lesson.description)}</div>`
    : "";
  const encodedLessonId = encodeURIComponent(lesson.lessonId);

  return (
    `<article class="lesson-card">` +
    `<div class="lesson-card-top">` +
    `<div class="lesson-card-id">${escapeHtml(lesson.lessonId)}</div>` +
    `<h2 class="lesson-card-title">${escapeHtml(lesson.title)}</h2>` +
    courseLabel +
    descriptionLabel +
    `<div class="lesson-card-meta">${formatMessage(
      messages.catalog.teacherLabel,
      { label: lessonLabel },
    )}</div>` +
    `</div>` +
    `<div class="lesson-card-actions">` +
    `<a class="lesson-link lesson-link-primary" href="/lessons/${encodedLessonId}/lecture">${messages.actions.openStudentLecture}</a>` +
    `<a class="lesson-link" href="/lessons/${encodedLessonId}/lecture-slide">${messages.actions.openTeacherSlide}</a>` +
    `<a class="lesson-link" href="/lessons/${encodedLessonId}/teacher">${messages.actions.openTeacherDashboard}</a>` +
    `</div>` +
    `</article>`
  );
}
