export interface JavaHarnessTemplateInput {
  className: string;
  methodName: string;
  testsJson: string;
}

export function renderJavaHarnessTemplate(
  templateSource: string,
  input: JavaHarnessTemplateInput,
): string {
  return templateSource
    .replaceAll("{{CLASS_NAME}}", input.className)
    .replaceAll("{{METHOD_NAME}}", input.methodName)
    .replaceAll("{{TEST_CASES_JSON}}", input.testsJson);
}