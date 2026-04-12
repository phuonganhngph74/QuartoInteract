import type { DeclarativeActivityType } from "../../../src/shared/authoring/activity-schema.js";
import { getLessonRouteInfo } from "../lesson-path.js";

export interface TeacherLessonManifestActivity {
  activityId: string;
  activityType: DeclarativeActivityType;
  title: string;
  slideLabel: string;
  prompt: string;
}

export interface TeacherLessonManifestDocument {
  lessonId: string;
  generatedAt: number;
  activities: TeacherLessonManifestActivity[];
}

export async function loadTeacherLessonManifest(): Promise<TeacherLessonManifestDocument | null> {
  const { lessonId } = getLessonRouteInfo();

  try {
    const response = await fetch(
      `/generated/lessons/${encodeURIComponent(lessonId)}/activity-manifest.json`,
    );

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as TeacherLessonManifestDocument;
  } catch {
    return null;
  }
}
