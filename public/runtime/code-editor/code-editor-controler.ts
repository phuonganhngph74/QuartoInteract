import { CodeResultMessage } from "../../../src/shared/ws/code-editor.js";
import {
  CodeEditorBinding,
  findCodeEditorBindings,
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
    updateCodeEditorStatus(matchingBinding, "Compilation failed");
    updateCodeEditorOutput(
      matchingBinding,
      message.payload.compilationError ?? "Unknown compilation error",
    );
    return;
  }

  if (message.payload.timeout) {
    updateCodeEditorStatus(matchingBinding, "Execution timed out");
    updateCodeEditorOutput(
      matchingBinding,
      "The execution exceeded the time limit",
    );
    return;
  }

  if (message.payload.runtimeError) {
    updateCodeEditorStatus(matchingBinding, "Runtime error");
    updateCodeEditorOutput(matchingBinding, message.payload.runtimeError);
    return;
  }

  const renderedTestOutput =
    message.payload.tests.length === 0
      ? "No test results available."
      : message.payload.tests
          .map(
            (testResult) =>
              `${testResult.passed ? "PASS" : "FAIL"} ${testResult.name}\nExpected: ${testResult.expected}\nActual: ${testResult.actual}`,
          )
          .join("\n\n");

  updateCodeEditorStatus(matchingBinding, "Execution finished.");
  updateCodeEditorOutput(matchingBinding, renderedTestOutput);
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
      updateCodeEditorStatus(binding, "WebSocket connection is not open.");
      return;
    }

    updateCodeEditorStatus(binding, "Running code...");
    updateCodeEditorOutput(binding, "Waiting for results...");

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
      updateCodeEditorStatus(binding, "WebSocket connection is not open.");
      return;
    }

    updateCodeEditorStatus(binding, "Submitting code...");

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
