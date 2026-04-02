import { describe, expect, it } from "vitest";

import { renderJavaHarnessTemplate } from "./harness-template-renderer.js";

describe("renderJavaHarnessTemplate", () => {
  it("replaces the supported harness placeholders", () => {
    const templateSource = `
class Harness {
  String className = "{{CLASS_NAME}}";
  String methodName = "{{METHOD_NAME}}";
  String tests = '{{TEST_CASES_JSON}}';
}
`;

    const renderedHarness = renderJavaHarnessTemplate(templateSource, {
      className: "Solution",
      methodName: "swap",
      testsJson: '[{"name":"basic","arguments":["1","2"],"expected":"[2, 1]"}]',
    });

    expect(renderedHarness).toContain("Solution");
    expect(renderedHarness).toContain("swap");
    expect(renderedHarness).toContain('"basic"');
  });
});