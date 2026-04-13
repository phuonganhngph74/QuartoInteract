export interface QuizElementBinding {
  activityId: string;
  rootElement: HTMLElement;
  submitButtonElement: HTMLButtonElement;
  statusElement: HTMLElement;
  defaultStatus: string;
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
      defaultStatus: statusElement.textContent?.trim() ?? "",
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

export function resetQuizUi(binding: QuizElementBinding) {
  const selectedInputElement = binding.rootElement.querySelector<HTMLInputElement>(
    'input[type="radio"]:checked',
  );

  if (selectedInputElement) {
    selectedInputElement.checked = false;
  }

  binding.statusElement.textContent = binding.defaultStatus;
}
