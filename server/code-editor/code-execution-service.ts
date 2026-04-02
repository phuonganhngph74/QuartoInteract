import { randomUUID } from "node:crypto";
import type { CodeResultPayload } from "../../src/shared/ws/code-editor.js";
import path from "node:path";
import os from "node:os";
import { promises as fs } from "node:fs";
import { spawn } from "node:child_process";

import { resolveCodeActivityResources } from "./code-activity-resource-loader.js";
import { renderJavaHarnessTemplate } from "./harness-template-renderer.js";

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

  async runCode(activityId: string, code: string): Promise<CodeResultPayload> {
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

    const codeActivityResources = resolveCodeActivityResources(activityId);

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
    const testsDefinition = codeActivityResources.testsDefinition;
    const timeoutMs = codeActivityResources.timeoutMs;
    const configuredTests = testsDefinition.tests;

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

    if (
      !testsDefinition.className ||
      !testsDefinition.methodName ||
      configuredTests.length === 0
    ) {
      return {
        activityId,
        compiled: false,
        compilationError:
          "The declarative code activity definition does not include a valid evaluation contract.",
        tests: [],
        receivedAt: Date.now(),
      };
    }

    const harnessSource = renderJavaHarnessTemplate(
      codeActivityResources.harnessTemplate,
      {
        className: testsDefinition.className,
        methodName: testsDefinition.methodName,
        testsJson: JSON.stringify(testsDefinition.tests),
      },
    );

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
        path.join(workspaceDirectoryPath, "TestHarness.java"),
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
  } catch (error) {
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
