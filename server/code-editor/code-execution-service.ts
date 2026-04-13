import { randomUUID } from "node:crypto";
import type { CodeResultPayload } from "../../src/shared/ws/code-editor.js";
import path from "node:path";
import os from "node:os";
import { promises as fs } from "node:fs";
import { spawn } from "node:child_process";

import { resolveDefaultLessonId } from "../lessons/lesson-catalog.js";
import { resolveCodeActivityResources } from "./code-activity-resource-loader.js";

interface DockerCommanResult {
  exitCode: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

export class CodeExecutionService {
  private readonly dockerImageName: string;
  private readonly executionTimeoutMs: number;

  constructor() {
    this.dockerImageName =
      process.env.DOCKER_EXECUTION_IMAGE ?? "quartointeract-java-runner";
    this.executionTimeoutMs = resolveExecutionTimeoutMs(
      process.env.CODE_EXECUTION_TIMEOUT_MS,
    );
  }

  async runCode(
    lessonIdOrActivityId: string,
    activityIdOrCode: string,
    maybeCode?: string,
  ): Promise<CodeResultPayload> {
    const lessonId = maybeCode
      ? lessonIdOrActivityId
      : (resolveDefaultLessonId() ?? "");
    const activityId = maybeCode ? activityIdOrCode : lessonIdOrActivityId;
    const code = maybeCode ?? activityIdOrCode;
    const normalizedCode = code.trim();
    if (!normalizedCode) {
      return {
        activityId,
        compiled: false,
        compilationError: "No code was provided.",
        tests: [],
        receivedAt: Date.now(),
      };
    }

    const codeActivityResources = resolveCodeActivityResources(
      lessonId,
      activityId,
    );

    if (!codeActivityResources) {
      return {
        activityId,
        compiled: false,
        compilationError:
          "No declarative code activity definition is registered for this activity.",
        tests: [],
        receivedAt: Date.now(),
      };
    }

    const starterTemplate = codeActivityResources.starterTemplate;
    const harnessSource = codeActivityResources.harnessSource;
    const timeoutMs = codeActivityResources.timeoutMs;

    if (!starterTemplate.trim()) {
      return {
        activityId,
        compiled: false,
        compilationError:
          "The declarative code activity definition does not include a starter template.",
        tests: [],
        receivedAt: Date.now(),
      };
    }

    if (!harnessSource.trim()) {
      return {
        activityId,
        compiled: false,
        compilationError:
          "The declarative code activity definition does not include a harness file.",
        tests: [],
        receivedAt: Date.now(),
      };
    }

    const sandboxId = `qi-${randomUUID()}`;
    const workspaceDirectoryPath = path.join(os.tmpdir(), sandboxId);
    const containerName = `qi-run-${randomUUID()}`;

    try {
      await fs.mkdir(workspaceDirectoryPath, { recursive: true });

      await fs.writeFile(
        path.join(workspaceDirectoryPath, "Solution.java"),
        normalizedCode,
        "utf8",
      );
      await fs.writeFile(
        path.join(workspaceDirectoryPath, "Harness.java"),
        harnessSource,
        "utf8",
      );

      const dockerResult = await runDockerExecution(
        workspaceDirectoryPath,
        this.dockerImageName,
        containerName,
        Math.min(this.executionTimeoutMs, timeoutMs),
      );

      if (dockerResult.timedOut) {
        return {
          activityId,
          compiled: true,
          timeout: true,
          tests: [],
          receivedAt: Date.now(),
        };
      }

      if (dockerResult.exitCode !== 0 && !dockerResult.stdout.trim()) {
        return {
          activityId,
          compiled: true,
          runtimeError:
            dockerResult.stderr.trim() ||
            "Docker execution failed before a structured result was returned",
          tests: [],
          receivedAt: Date.now(),
        };
      }

      return normalizeExecutionResult(
        activityId,
        dockerResult.stdout,
        dockerResult.stderr,
      );
    } catch (error) {
      return {
        activityId,
        compiled: true,
        runtimeError: toErrorMessage(error),
        tests: [],
        receivedAt: Date.now(),
      };
    } finally {
      await fs.rm(workspaceDirectoryPath, { recursive: true, force: true });
      await forceRemoveContainer(containerName);
    }
  }
}

async function runDockerExecution(
  workspaceDirectoryPath: string,
  dockerImageName: string,
  containerName: string,
  executionTimeoutMs: number,
): Promise<DockerCommanResult> {
  const dockerArguments = [
    "run",
    "--rm",
    "--name",
    containerName,
    "--network",
    "none",
    "--memory",
    "256m",
    "--cpus",
    "0.5",
    "--pids-limit",
    "64",
    "--read-only",
    "--tmpfs",
    "/tmp:rw,size=16m",
    "-v",
    `${workspaceDirectoryPath}:/workspace:rw`,
    dockerImageName,
  ];

  return new Promise<DockerCommanResult>((resolve, reject) => {
    const childProcess = spawn("docker", dockerArguments, {
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timeoutHandle = setTimeout(() => {
      timedOut = true;
      childProcess.kill("SIGKILL");
    }, executionTimeoutMs);

    childProcess.stdout.on("data", (chunk: Buffer | string) => {
      stdout += chunk.toString();
    });

    childProcess.stderr.on("data", (chunk: Buffer | string) => {
      stderr += chunk.toString();
    });

    childProcess.on("error", (error) => {
      clearTimeout(timeoutHandle);
      reject(error);
    });

    childProcess.on("close", (exitCode) => {
      clearTimeout(timeoutHandle);
      resolve({
        exitCode,
        stdout,
        stderr,
        timedOut,
      });
    });
  });
}

async function forceRemoveContainer(containerName: string): Promise<void> {
  await new Promise<void>((resolve) => {
    const childProcess = spawn("docker", ["rm", "-f", containerName], {
      stdio: "ignore",
    });
    childProcess.on("error", () => resolve());
    childProcess.on("close", () => resolve());
  });
}

function normalizeExecutionResult(
  activityId: string,
  stdout: string,
  stderr: string,
): CodeResultPayload {
  const trimmedStdout = stdout.trim();
  if (!trimmedStdout) {
    return {
      activityId,
      compiled: true,
      runtimeError: stderr.trim() || "No output received from execution",
      tests: [],
      receivedAt: Date.now(),
    };
  }

  try {
    const parsedPayload = JSON.parse(
      trimmedStdout,
    ) as Partial<CodeResultPayload>;
    return {
      activityId,
      compiled: parsedPayload.compiled ?? false,
      compilationError: parsedPayload.compilationError,
      runtimeError: parsedPayload.runtimeError,
      timeout: parsedPayload.timeout,
      tests: parsedPayload.tests ?? [],
      receivedAt: Date.now(),
    };
  } catch {
    const parsedHarnessOutput = parseHarnessOutput(trimmedStdout);

    if (parsedHarnessOutput) {
      return {
        activityId,
        compiled: true,
        runtimeError: parsedHarnessOutput.runtimeError,
        tests: parsedHarnessOutput.tests,
        receivedAt: Date.now(),
      };
    }

    return {
      activityId,
      compiled: true,
      runtimeError:
        `Failed to parse execution result. Raw stdout:\n${trimmedStdout}` +
        (stderr.trim() ? `\n\nRaw stderr:\n${stderr.trim()}` : ""),
      tests: [],
      receivedAt: Date.now(),
    };
  }
}

function parseHarnessOutput(stdout: string): {
  tests: CodeResultPayload["tests"];
  runtimeError?: string;
} | null {
  const lines = stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return null;
  }

  const tests: CodeResultPayload["tests"] = [];
  let firstRuntimeError: string | undefined;

  for (const line of lines) {
    const testParts = line.split("|");

    if (testParts[0] === "TEST" && testParts.length >= 5) {
      const name = testParts[1] ?? "";
      const passedValue = testParts[2] ?? "false";
      const expected = testParts[3] ?? "";
      const actual = testParts[4] ?? "";

      tests.push({
        name,
        passed: passedValue === "true",
        expected,
        actual,
      });
      continue;
    }

    if (testParts[0] === "RUNTIME" && testParts.length >= 4) {
      const name = testParts[1] ?? "";
      const exceptionType = testParts[2] ?? "RuntimeError";
      const messageParts = testParts.slice(3);
      const runtimeMessage = `${exceptionType}: ${messageParts.join("|")}`.trim();

      tests.push({
        name,
        passed: false,
        expected: "No runtime exception",
        actual: runtimeMessage,
      });

      if (!firstRuntimeError) {
        firstRuntimeError = runtimeMessage;
      }
      continue;
    }

    return null;
  }

  return {
    tests,
    runtimeError: firstRuntimeError,
  };
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Unknown error occurred during code execution.";
}

function resolveExecutionTimeoutMs(rawTimeoutValue: string | undefined): number {
  if (!rawTimeoutValue) {
    return 10000;
  }

  const parsedTimeoutValue = Number(rawTimeoutValue);

  if (!Number.isFinite(parsedTimeoutValue) || parsedTimeoutValue <= 0) {
    return 10000;
  }

  return parsedTimeoutValue;
}
