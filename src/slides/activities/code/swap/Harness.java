import java.util.Arrays;

public class Harness {
  public static void main(String[] args) {
    runTest("basic-positive", 1, 2, "[2, 1]");
    runTest("includes-zero", 0, 7, "[7, 0]");
    runTest("negative-values", -3, 5, "[5, -3]");
  }

  private static void runTest(String name, int a, int b, String expected) {
    try {
      int[] result = Solution.swap(a, b);
      String actual = Arrays.toString(result);
      boolean passed = expected.equals(actual);

      System.out.println(
        "TEST|" + name + "|" + passed + "|" + expected + "|" + actual
      );
    } catch (Exception exception) {
      System.out.println(
        "RUNTIME|" + name + "|" + exception.getClass().getSimpleName() + "|" + safeMessage(exception)
      );
    }
  }

  private static String safeMessage(Throwable throwable) {
    return throwable.getMessage() == null ? "" : throwable.getMessage();
  }
}
