export interface QuizElementBinding {
  activityId: string;
  rootElement: HTMLElement;
  submitButtonElement: HTMLButtonElement;
  statusElement: HTMLElement;
  submitLabel: string;
  resubmitLabel: string;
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
    const submitLabel =
      submitButtonElement?.textContent?.trim() ?? "Submit answer";
    const resubmitLabel =
      submitButtonElement?.dataset.quizResubmitLabel?.trim() ||
      "Resubmit answer";

    if (!activityId || !submitButtonElement || !statusElement) {
      continue;
    }

    bindings.push({
      activityId,
      rootElement: quizRootElement,
      submitButtonElement,
      statusElement,
      submitLabel,
      resubmitLabel,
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

export function updateQuizSubmitLabel(
  binding: QuizElementBinding,
  submitted: boolean,
) {
  binding.submitButtonElement.textContent = submitted
    ? binding.resubmitLabel
    : binding.submitLabel;
}

export function resetQuizUi(binding: QuizElementBinding) {
  const selectedInputElement = binding.rootElement.querySelector<HTMLInputElement>(
    'input[type="radio"]:checked',
  );

  if (selectedInputElement) {
    selectedInputElement.checked = false;
  }

  binding.statusElement.textContent = binding.defaultStatus;
  updateQuizSubmitLabel(binding, false);
}
