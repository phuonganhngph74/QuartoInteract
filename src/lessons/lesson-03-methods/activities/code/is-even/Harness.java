public class Harness {
  public static void main(String[] args) {
    runTest("positive-even", 8, true);
    runTest("positive-odd", 5, false);
    runTest("zero", 0, true);
    runTest("negative-even", -6, true);
  }

  private static void runTest(String name, int value, boolean expected) {
    try {
      boolean actual = Solution.isEven(value);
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
