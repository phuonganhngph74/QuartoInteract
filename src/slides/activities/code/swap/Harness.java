import java.util.Arrays;

public class Harness {
  private static final String CLASS_NAME = "{{CLASS_NAME}}";
  private static final String METHOD_NAME = "{{METHOD_NAME}}";
  private static final String TEST_CASES_JSON = "{{TEST_CASES_JSON}}";

  public static void main(String[] args) {
    System.out.println("Harness started for " + CLASS_NAME + "." + METHOD_NAME);
    System.out.println(TEST_CASES_JSON);
  }
}