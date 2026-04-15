export interface PollElementBinding {
  activityId: string;
  rootElement: HTMLElement;
  submitButtonElement: HTMLButtonElement;
  statusElement: HTMLElement | null;
  submitLabel: string;
  resubmitLabel: string;
  defaultStatus: string;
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
    const submitLabel =
      submitButtonElement?.textContent?.trim() ?? "Submit response";
    const resubmitLabel =
      submitButtonElement?.dataset.pollResubmitLabel?.trim() ||
      "Resubmit response";

    if (!activityId || !submitButtonElement) {
      continue;
    }

    bindings.push({
      activityId,
      rootElement: pollRootElement,
      submitButtonElement,
      statusElement,
      submitLabel,
      resubmitLabel,
      defaultStatus: statusElement?.textContent?.trim() ?? "",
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

export function updatePollSubmitLabel(
  binding: PollElementBinding,
  submitted: boolean,
) {
  binding.submitButtonElement.textContent = submitted
    ? binding.resubmitLabel
    : binding.submitLabel;
}

export function resetPollUi(binding: PollElementBinding) {
  const selectedInputElement = binding.rootElement.querySelector<HTMLInputElement>(
    'input[type="radio"]:checked',
  );

  if (selectedInputElement) {
    selectedInputElement.checked = false;
  }

  if (binding.statusElement) {
    binding.statusElement.textContent = binding.defaultStatus;
  }

  updatePollSubmitLabel(binding, false);
}
