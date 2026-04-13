import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { LessonMetadata } from "../../src/shared/lessons/lesson-metadata.js";
import { resolveProjectRootPath } from "../project-root.js";

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectoryPath = path.dirname(currentFilePath);
const projectRootPath = resolveProjectRootPath(currentDirectoryPath);
const lessonsRootPath = path.join(projectRootPath, "src", "lessons");

export function resolveDefaultLessonId(): string | null {
  return readLessonCatalog()[0]?.lessonId ?? null;
}

export function readLessonCatalog(): LessonMetadata[] {
  if (!fs.existsSync(lessonsRootPath)) {
    return [];
  }

  const lessonDirectories = fs
    .readdirSync(lessonsRootPath, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  const lessons: LessonMetadata[] = [];

  for (const lessonDirectoryName of lessonDirectories) {
    const lessonJsonPath = path.join(
      lessonsRootPath,
      lessonDirectoryName,
      "lesson.json",
    );

    if (!fs.existsSync(lessonJsonPath)) {
      continue;
    }

    try {
      const rawLessonJson = fs.readFileSync(lessonJsonPath, "utf8");
      const parsedLesson = JSON.parse(rawLessonJson) as Partial<LessonMetadata>;

      if (
        typeof parsedLesson.lessonId !== "string" ||
        typeof parsedLesson.title !== "string"
      ) {
        continue;
      }

      lessons.push({
        lessonId: parsedLesson.lessonId,
        title: parsedLesson.title,
        course:
          typeof parsedLesson.course === "string"
            ? parsedLesson.course
            : undefined,
        teacherRouteLabel:
          typeof parsedLesson.teacherRouteLabel === "string"
            ? parsedLesson.teacherRouteLabel
            : undefined,
        description:
          typeof parsedLesson.description === "string"
            ? parsedLesson.description
            : undefined,
      });
    } catch {
      // Ignore malformed lesson metadata files for now.
    }
  }

  return lessons.sort((leftLesson, rightLesson) =>
    leftLesson.lessonId.localeCompare(rightLesson.lessonId),
  );
}
