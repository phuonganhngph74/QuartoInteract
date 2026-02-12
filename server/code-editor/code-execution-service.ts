import {
  CodeResultPayload,
  CodeTestResult,
} from "../../src/shared/ws/code-editor.js";

export class CodeExecutionService {
  async runCode(activityId: string, code: string): Promise<CodeResultPayload> {
    const normalizedCode = code.trim();

    if (!normalizedCode) {
      return {
        activityId,
        compiled: false,
        compilationError: "No code provided.",
        tests: [],
        receivedAt: Date.now(),
      };
    }

    if (normalizedCode.includes("SYNTAX_ERROR")) {
      return {
        activityId,
        compiled: false,
        compilationError:
          "Simulated compilation error. Remove the 'SYNTAX_ERROR' keyword to fix.",
        tests: [],
        receivedAt: Date.now(),
      };
    }

    if (normalizedCode.includes("RUNTIME_ERROR")) {
      return {
        activityId,
        compiled: true,
        timeout: true,
        tests: [],
        receivedAt: Date.now(),
      };
    }

    if (normalizedCode.includes("RUNTIME_ERROR_SIMULATION")) {
      return {
        activityId,
        compiled: true,
        runtimeError:
          "Simulated runtime error. Remove the 'RUNTIME_ERROR_SIMULATION' keyword to fix.",
        tests: [],
        receivedAt: Date.now(),
      };
    }

    return {
      activityId,
      compiled: true,
      tests: createStubTestResults(normalizedCode),
      receivedAt: Date.now(),
    };
  }
}

function createStubTestResults(code: string): CodeTestResult[] {
  const looksLikeAReasonableSolution =
    code.includes("return") || code.includes("System.out");

  if (looksLikeAReasonableSolution) {
    return [
      {
        name: "basic-case",
        passed: true,
        expected: "[2, 1]",
        actual: "[2, 1]",
      },
      {
        name: "edge-case",
        passed: true,
        expected: "[0, 0]",
        actual: "[0, 0]",
      },
    ];
  }

  return [
    {
      name: "basic-case",
      passed: false,
      expected: "[2, 1]",
      actual: "No matching output detected",
    },
  ];
}
