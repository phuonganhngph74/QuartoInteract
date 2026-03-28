import { describe, expect, it } from "vitest";

import { CodeExecutionService } from "./code-execution-service.js";

describe("CodeExecutionService", () => {
  it("returns a compilation-style error when no code is provided", async () => {
    const executionService = new CodeExecutionService();

    const result = await executionService.runCode("code_swap_01", "   ");

    expect(result.compiled).toBe(false);
    expect(result.compilationError).toContain("No code provided");
  });

  it("returns a configuration error when no declarative activity definition exists", async () => {
    const executionService = new CodeExecutionService();

    const result = await executionService.runCode(
      "missing_activity",
      "public class Solution {}",
    );

    expect(result.compiled).toBe(false);
    expect(result.compilationError).toContain(
      "No declarative code activity definition",
    );
  });

  it("accepts a known declarative code activity ID from the shared catalog", async () => {
    const executionService = new CodeExecutionService();

    const result = await executionService.runCode(
      "code_swap_01",
      `public class Solution {
  public static int[] swap(int a, int b) {
    return new int[] { b, a };
  }
}`,
    );

    expect(result.activityId).toBe("code_swap_01");
  });
});
