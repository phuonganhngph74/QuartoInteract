export interface JavaCodeTestCaseDefinition {
  name: string;
  arguments: string[];
  expected: string;
}

export interface JavaCodeTestsFileDefinition {
  className: string;
  methodName: string;
  tests: JavaCodeTestCaseDefinition[];
}

export function isJavaCodeTestsFileDefinition(
  value: unknown,
): value is JavaCodeTestsFileDefinition {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<JavaCodeTestsFileDefinition>;

  if (
    typeof candidate.className !== "string" ||
    typeof candidate.methodName !== "string" ||
    !Array.isArray(candidate.tests)
  ) {
    return false;
  }

  return candidate.tests.every((testCase) => {
    if (typeof testCase !== "object" || testCase === null) {
      return false;
    }

    const nextTestCase = testCase as Partial<JavaCodeTestCaseDefinition>;

    return (
      typeof nextTestCase.name === "string" &&
      Array.isArray(nextTestCase.arguments) &&
      nextTestCase.arguments.every((argument) => typeof argument === "string") &&
      typeof nextTestCase.expected === "string"
    );
  });
}