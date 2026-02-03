export interface PollElementBinding {
  activityId: string;
  rootElement: HTMLElement;
  submitButtonElement: HTMLButtonElement;
  statusElement: HTMLElement | null;
}

export function findPollBindings(): PollElementBinding[] {
  const pollRootElements = document.querySelectorAll<HTMLElement>(".qi-poll");
  const bindings: PollElementBinding[] = [];

  for (const pollRootElement of pollRootElements) {
    const activityId = pollRootElement.dataset.activityId;
    const submitButtonElement =
      pollRootElement.querySelector<HTMLButtonElement>("[data-poll-submit]");
    const statusElement =
      pollRootElement.querySelector<HTMLElement>("[data-poll-status]");

    if (!activityId || !submitButtonElement) {
      continue;
    }

    bindings.push({
      activityId,
      rootElement: pollRootElement,
      submitButtonElement,
      statusElement,
    });
  }
  return bindings;
}

export function readSelectedPollAnswer(
  pollRootElement: HTMLElement,
): string | null {
  const selectedInputElement = pollRootElement.querySelector<HTMLInputElement>(
    'input[type="radio"]:checked',
  );
  return selectedInputElement?.value ?? null;
}

export function updatePollStatus(binding: PollElementBinding, message: string) {
  if (!binding.statusElement) {
    return;
  }

  binding.statusElement.textContent = message;
}
