public class Harness {
  public static void main(String[] args) {
    runTest("basic", new int[] {1, 2, 3}, 6);
    runTest("includes-zero", new int[] {0, 7}, 7);
    runTest("negative-values", new int[] {-3, 5}, 2);
  }

  private static void runTest(String name, int[] input, int expected) {
    try {
      int actual = Solution.sum(input);
      boolean passed = actual == expected;
      System.out.println("TEST|" + name + "|" + passed + "|" + expected + "|" + actual);
    } catch (Exception exception) {
      System.out.println(
        "RUNTIME|" + name + "|" + exception.getClass().getSimpleName() + "|" + exception.getMessage()
      );
    }
  }
}