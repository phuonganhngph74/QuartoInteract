public class Harness {
  public static void main(String[] args) {
    runTest("larger-first", 9, 4, 9);
    runTest("larger-second", 3, 12, 12);
    runTest("equal-values", 7, 7, 7);
    runTest("negative-values", -5, -2, -2);
  }

  private static void runTest(String name, int a, int b, int expected) {
    try {
      int actual = Solution.maxOfTwo(a, b);
      boolean passed = actual == expected;
      System.out.println("TEST|" + name + "|" + passed + "|" + expected + "|" + actual);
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
