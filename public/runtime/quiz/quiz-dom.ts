export interface QuizElementBinding {
  activityId: string;
  rootElement: HTMLElement;
  submitButtonElement: HTMLButtonElement;
  statusElement: HTMLElement;
}

export function findQuizBindings(): QuizElementBinding[] {
  const quizRootElements = document.querySelectorAll<HTMLElement>(".qi-quiz");
  const bindings: QuizElementBinding[] = [];

  for (const quizRootElement of quizRootElements) {
    const activityId = quizRootElement.dataset.activityId;
    const submitButtonElement =
      quizRootElement.querySelector<HTMLButtonElement>("[data-quiz-submit]");
    const statusElement =
      quizRootElement.querySelector<HTMLElement>("[data-quiz-status]");

    if (!activityId || !submitButtonElement || !statusElement) {
      continue;
    }

    bindings.push({
      activityId,
      rootElement: quizRootElement,
      submitButtonElement,
      statusElement,
    });
  }

  return bindings;
}

export function readSelectedQuizAnswer(
  quizRootElement: HTMLElement,
): string | null {
  const selectedInputElement = quizRootElement.querySelector<HTMLInputElement>(
    'input[type="radio"]:checked',
  );
  return selectedInputElement?.value || null;
}

export function updateQuizStatus(binding: QuizElementBinding, message: string) {
  binding.statusElement.textContent = message;
}
