export interface CodeEditorBinding {
  activityId: string;
  rootElement: HTMLElement;
  editorHostElement: HTMLElement;
  runButtonElement: HTMLButtonElement;
  submitButtonElement: HTMLButtonElement;
  submitLabel: string;
  resubmitLabel: string;
  statusElement: HTMLElement | null;
  outputElement: HTMLElement | null;
  starterCode: string;
  defaultStatus: string;
  defaultOutput: string;
}

export function findCodeEditorBindings(): CodeEditorBinding[] {
  const codeEditorRootElements =
    document.querySelectorAll<HTMLElement>(".qi-code-editor");
  const bindings: CodeEditorBinding[] = [];

  for (const codeEditorRootElement of codeEditorRootElements) {
    const activityId = codeEditorRootElement.dataset.activityId;
    const editorHostElement = codeEditorRootElement.querySelector<HTMLElement>(
      "[data-code-editor-host]",
    );
    const runButtonElement =
      codeEditorRootElement.querySelector<HTMLButtonElement>("[data-code-run]");
    const submitButtonElement =
      codeEditorRootElement.querySelector<HTMLButtonElement>(
        "[data-code-submit]",
      );
    const statusElement =
      codeEditorRootElement.querySelector<HTMLElement>("[data-code-status]");
    const outputElement =
      codeEditorRootElement.querySelector<HTMLElement>("[data-code-output]");
    const starterTemplateElement =
      codeEditorRootElement.querySelector<HTMLElement>(
        "[data-code-starter-template]",
      );
    const starterCode =
      starterTemplateElement?.textContent?.replace(/\n$/, "") ?? "";
    const submitLabel = submitButtonElement?.textContent?.trim() ?? "Submit";
    const resubmitLabel =
      submitButtonElement?.dataset.codeResubmitLabel?.trim() || "Resubmit";
    const defaultStatus = statusElement?.textContent?.trim() ?? "";
    const defaultOutput = outputElement?.textContent?.trim() ?? "";

    if (
      !activityId ||
      !editorHostElement ||
      !runButtonElement ||
      !submitButtonElement
    ) {
      continue;
    }

    bindings.push({
      activityId,
      rootElement: codeEditorRootElement,
      editorHostElement,
      runButtonElement,
      submitButtonElement,
      submitLabel,
      resubmitLabel,
      statusElement,
      outputElement,
      starterCode,
      defaultStatus,
      defaultOutput,
    });
  }
  return bindings;
}

export function updateCodeEditorStatus(
  binding: CodeEditorBinding,
  message: string,
) {
  if (!binding.statusElement) {
    return;
  }
  binding.statusElement.textContent = message;
}

export function updateCodeEditorOutput(
  binding: CodeEditorBinding,
  message: string,
) {
  if (!binding.outputElement) {
    return;
  }
  binding.outputElement.textContent = message;
}

export function updateCodeEditorOutputHtml(
  binding: CodeEditorBinding,
  html: string,
) {
  if (!binding.outputElement) {
    return;
  }
  binding.outputElement.innerHTML = html;
}

export function updateCodeEditorSubmitLabel(
  binding: CodeEditorBinding,
  submitted: boolean,
) {
  binding.submitButtonElement.textContent = submitted
    ? binding.resubmitLabel
    : binding.submitLabel;
}

export function resetCodeEditorUi(binding: CodeEditorBinding) {
  updateCodeEditorSubmitLabel(binding, false);

  if (binding.statusElement) {
    binding.statusElement.textContent = binding.defaultStatus;
  }

  if (binding.outputElement) {
    binding.outputElement.textContent = binding.defaultOutput;
  }
}
