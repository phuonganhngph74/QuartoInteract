export function buildJavaTestHarnessSource(activityId: string): string | null {
  if (activityId === "code_swap_01") {
    return buildSwapHarnessSource();
  }

  return null;
}

function buildSwapHarnessSource(): string {
  return `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class TestHarness {
    private static final class TestResult {
        final String name;
        final boolean passed;
        final String expected;
        final String actual;

        TestResult(String name, boolean passed, String expected, String actual) {
            this.name = name;
            this.passed = passed;
            this.expected = expected;
            this.actual = actual;
        }
    }

    public static void main(String[] args) {
        try {
            List<TestResult> testResults = new ArrayList<>();

            testResults.add(runSwapTest("basic-case", 1, 2, new int[] { 2, 1 }));
            testResults.add(runSwapTest("zero-case", 0, 0, new int[] { 0, 0 }));
            testResults.add(runSwapTest(
                "max-int-case",
                Integer.MAX_VALUE,
                1,
                new int[] { 1, Integer.MAX_VALUE }
            ));

            System.out.println(renderSuccess(testResults));
        } catch (Throwable throwable) {
            System.out.println(renderRuntimeError(throwable));
        }
    }

    private static TestResult runSwapTest(
        String name,
        int left,
        int right,
        int[] expected
    ) {
        try {
            int[] actual = Solution.swap(left, right);
            boolean passed = Arrays.equals(expected, actual);

            return new TestResult(
                name,
                passed,
                Arrays.toString(expected),
                Arrays.toString(actual)
            );
        } catch (Throwable throwable) {
            return new TestResult(
                name,
                false,
                Arrays.toString(expected),
                "Exception: " + throwable.getClass().getSimpleName() + ": " + safeMessage(throwable)
            );
        }
    }

    private static String renderSuccess(List<TestResult> testResults) {
        StringBuilder builder = new StringBuilder();
        builder.append("{");
        builder.append("\\"compiled\\":true,");
        builder.append("\\"tests\\":[");

        for (int index = 0; index < testResults.size(); index++) {
            TestResult testResult = testResults.get(index);

            if (index > 0) {
                builder.append(",");
            }

            builder.append("{");
            builder.append("\\"name\\":\\"").append(escapeJson(testResult.name)).append("\\",");
            builder.append("\\"passed\\":").append(testResult.passed).append(",");
            builder.append("\\"expected\\":\\"").append(escapeJson(testResult.expected)).append("\\",");
            builder.append("\\"actual\\":\\"").append(escapeJson(testResult.actual)).append("\\"");
            builder.append("}");
        }

        builder.append("],");
        builder.append("\\"receivedAt\\":0");
        builder.append("}");

        return builder.toString();
    }

    private static String renderRuntimeError(Throwable throwable) {
        return "{"
            + "\\"compiled\\":true,"
            + "\\"runtimeError\\":\\""
            + escapeJson(throwable.getClass().getSimpleName() + ": " + safeMessage(throwable))
            + "\\","
            + "\\"tests\\":[],"
            + "\\"receivedAt\\":0"
            + "}";
    }

    private static String safeMessage(Throwable throwable) {
        return throwable.getMessage() == null ? "" : throwable.getMessage();
    }

    private static String escapeJson(String value) {
        return value
            .replace("\\\\", "\\\\\\\\")
            .replace("\\"", "\\\\\\"")
            .replace("\\n", "\\\\n")
            .replace("\\r", "\\\\r");
    }
}
`.trim();
}
