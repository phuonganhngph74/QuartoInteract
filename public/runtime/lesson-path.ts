export type LessonViewMode =
  | "student_lecture"
  | "teacher_slide"
  | "teacher_dashboard";

export interface LessonRouteInfo {
  lessonId: string;
  viewMode: LessonViewMode;
}

export function getLessonRouteInfo(): LessonRouteInfo {
  const normalizedPath = window.location.pathname.replace(/\/+$/, "");
  const routeMatch = normalizedPath.match(
    /^\/lessons\/([^/]+)\/(lecture|lecture-slide|teacher)$/,
  );

  if (routeMatch) {
    const lessonId = routeMatch[1] ?? "";
    const routeName = routeMatch[2] ?? "lecture";

    if (routeName === "lecture") {
      return {
        lessonId,
        viewMode: "student_lecture",
      };
    }

    if (routeName === "lecture-slide") {
      return {
        lessonId,
        viewMode: "teacher_slide",
      };
    }

    return {
      lessonId,
      viewMode: "teacher_dashboard",
    };
  }

  return {
    lessonId: "lesson-01",
    viewMode: "student_lecture",
  };
}
