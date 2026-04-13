import { CodeResultMessage } from "../../../src/shared/ws/code-editor.js";
import messages from "../messages/code-editor-runtime.json";
import { escapeHtml } from "../utils/escape-html.js";
import {
  CodeEditorBinding,
  findCodeEditorBindings,
  updateCodeEditorOutputHtml,
  updateCodeEditorOutput,
  updateCodeEditorStatus,
} from "./code-editor-dom.js";
import { EditorAdapterFactory } from "./editor-adapter.js";

export interface CodeEditorControllerDependencies {
  getSocket(): WebSocket | null;
  editorAdapterFactory: EditorAdapterFactory;
}

export function registerCodeEditorController(
  dependencies: CodeEditorControllerDependencies,
) {
  const codeEditorBindings = findCodeEditorBindings();

  for (const codeEditorBinding of codeEditorBindings) {
    registerSingleCodeEditorBinding(codeEditorBinding, dependencies);
  }
}

export function handleCodeResultMessage(message: CodeResultMessage) {
  const matchingBinding = findCodeEditorBindings().find(
    (binding) => binding.activityId === message.payload.activityId,
  );

  if (!matchingBinding) {
    return;
  }

  if (!message.payload.compiled) {
    updateCodeEditorStatus(matchingBinding, messages.status.compilationFailed);
    updateCodeEditorOutput(
      matchingBinding,
      message.payload.compilationError ??
        messages.status.unknownCompilationError,
    );
    return;
  }

  if (message.payload.timeout) {
    updateCodeEditorStatus(matchingBinding, messages.status.executionTimedOut);
    updateCodeEditorOutput(
      matchingBinding,
      messages.status.executionExceededLimit,
    );
    return;
  }

  if (message.payload.runtimeError) {
    updateCodeEditorStatus(matchingBinding, messages.status.runtimeError);
    updateCodeEditorOutput(matchingBinding, message.payload.runtimeError);
    return;
  }

  const renderedTestOutput =
    message.payload.tests.length === 0
      ? `<div class="qi-code-test-empty">${messages.tests.empty}</div>`
      : message.payload.tests
          .map(
            (testResult) =>
              renderCodeTestResult({
                actual: testResult.actual,
                expected: testResult.expected,
                name: testResult.name,
                passed: testResult.passed,
              }),
          )
          .join("");

  updateCodeEditorStatus(matchingBinding, messages.status.executionFinished);
  updateCodeEditorOutputHtml(matchingBinding, renderedTestOutput);
}

function renderCodeTestResult(testResult: {
  actual: string;
  expected: string;
  name: string;
  passed: boolean;
}): string {
  const statusClassName = testResult.passed
    ? "qi-code-test-result-pass"
    : "qi-code-test-result-fail";
  const statusLabel = testResult.passed
    ? messages.tests.pass
    : messages.tests.fail;

  return (
    `<div class="qi-code-test-result ${statusClassName}">` +
    `<div class="qi-code-test-result-header">` +
    `<span class="qi-code-test-result-badge">${statusLabel}</span>` +
    `<span class="qi-code-test-result-name">${escapeHtml(testResult.name)}</span>` +
    `</div>` +
    `<div class="qi-code-test-result-grid">` +
    `<div><span>${messages.tests.expected}</span><code>${escapeHtml(testResult.expected)}</code></div>` +
    `<div><span>${messages.tests.actual}</span><code>${escapeHtml(testResult.actual)}</code></div>` +
    `</div>` +
    `</div>`
  );
}
function registerSingleCodeEditorBinding(
  binding: CodeEditorBinding,
  dependencies: CodeEditorControllerDependencies,
) {
  const editorAdapter = dependencies.editorAdapterFactory.create(
    binding.editorHostElement,
    binding.starterCode,
  );

  binding.runButtonElement.addEventListener("click", () => {
    const socket = dependencies.getSocket();
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      updateCodeEditorStatus(binding, messages.status.socketNotOpen);
      return;
    }

    updateCodeEditorStatus(binding, messages.status.runningCode);
    updateCodeEditorOutput(binding, messages.status.waitingForResults);

    socket.send(
      JSON.stringify({
        type: "code_run",
        payload: {
          activityId: binding.activityId,
          code: editorAdapter.getValue(),
        },
      }),
    );
  });

  binding.submitButtonElement.addEventListener("click", () => {
    const socket = dependencies.getSocket();
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      updateCodeEditorStatus(binding, messages.status.socketNotOpen);
      return;
    }

    updateCodeEditorStatus(binding, messages.status.submittingCode);

    socket.send(
      JSON.stringify({
        type: "code_submit",
        payload: {
          activityId: binding.activityId,
          code: editorAdapter.getValue(),
        },
      }),
    );
  });

  editorAdapter.focus();
}
