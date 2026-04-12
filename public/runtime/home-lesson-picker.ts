import type { LessonMetadata } from "../../src/shared/lessons/lesson-metadata.js";

const lessonPickerStatusElement =
  document.querySelector<HTMLElement>("#lesson-picker-status");
const lessonPickerGridElement =
  document.querySelector<HTMLElement>("#lesson-picker-grid");

if (!lessonPickerStatusElement || !lessonPickerGridElement) {
  throw new Error("Lesson picker DOM elements are missing.");
}

const lessonPickerStatusElementNode = lessonPickerStatusElement;
const lessonPickerGridElementNode = lessonPickerGridElement;

void initializeLessonPicker();

async function initializeLessonPicker(): Promise<void> {
  try {
    const response = await fetch("/api/lessons");

    if (!response.ok) {
      lessonPickerStatusElementNode.textContent =
        "Could not load the lesson catalog.";
      return;
    }

    const lessons = (await response.json()) as LessonMetadata[];

    renderLessonCatalog(lessons);
  } catch {
    lessonPickerStatusElementNode.textContent =
      "Could not load the lesson catalog.";
  }
}

function renderLessonCatalog(lessons: LessonMetadata[]): void {
  if (lessons.length === 0) {
    lessonPickerStatusElementNode.textContent = "";
    lessonPickerGridElementNode.hidden = false;
    lessonPickerGridElementNode.innerHTML =
      '<div class="lesson-picker-empty">No lesson packages were found in src/lessons.</div>';
    return;
  }

  lessonPickerStatusElementNode.textContent = `${lessons.length} lesson package${
    lessons.length === 1 ? "" : "s"
  } available.`;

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
    `<div class="lesson-card-meta">Teacher label: ${lessonLabel}</div>` +
    `</div>` +
    `<div class="lesson-card-actions">` +
    `<a class="lesson-link lesson-link-primary" href="/lessons/${encodedLessonId}/lecture">Open student lecture</a>` +
    `<a class="lesson-link" href="/lessons/${encodedLessonId}/lecture-slide">Open teacher slide</a>` +
    `<a class="lesson-link" href="/lessons/${encodedLessonId}/teacher">Open teacher dashboard</a>` +
    `</div>` +
    `</article>`
  );
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
