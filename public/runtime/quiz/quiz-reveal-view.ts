export function applyQuizRevealState(activityId: string, revealed: boolean) {
  const quizRootElement = document.querySelector<HTMLElement>(
    `.qi-quiz[data-activity-id="${activityId}"]`,
  );

  if (!quizRootElement) {
    return;
  }

  const correctAnswer = quizRootElement.dataset.correctAnswer;
  const explanationElement = quizRootElement.querySelector<HTMLElement>(
    "[data-quiz-explanation]",
  );
  const optionLabelElements =
    quizRootElement.querySelectorAll<HTMLElement>(
      ".qi-choice-option, .qi-quiz-option",
    );

  for (const optionLabelElement of optionLabelElements) {
    const inputElement = optionLabelElement.querySelector<HTMLInputElement>(
      'input[type="radio"]',
    );

    const isCorrectOption =
      !!correctAnswer && inputElement?.value === correctAnswer;

    optionLabelElement.classList.remove(
      "qi-quiz-option-revealed-correct",
      "qi-quiz-option-revealed-neutral",
      "qi-choice-option-revealed-correct",
      "qi-choice-option-revealed-neutral",
    );

    if (!revealed) {
      continue;
    }

    if (isCorrectOption) {
      optionLabelElement.classList.add("qi-quiz-option-revealed-correct");
      optionLabelElement.classList.add("qi-choice-option-revealed-correct");
    } else {
      optionLabelElement.classList.add("qi-quiz-option-revealed-neutral");
      optionLabelElement.classList.add("qi-choice-option-revealed-neutral");
    }
  }

  if (explanationElement) {
    explanationElement.hidden = !revealed;
  }
}
