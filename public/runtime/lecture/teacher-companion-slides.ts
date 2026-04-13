export function removeTeacherCompanionSlidesInStudentMode(): void {
  const teacherOnlySections = document.querySelectorAll<HTMLElement>(
    ".reveal .slides section:has(.qi-teacher-only-slide)",
  );

  if (teacherOnlySections.length === 0) {
    return;
  }

  teacherOnlySections.forEach((sectionElement) => {
    sectionElement.remove();
  });

  const revealInstance = (window as Window & {
    Reveal?: { sync?: () => void };
  }).Reveal;

  revealInstance?.sync?.();
}
