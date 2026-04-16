import java.util.ArrayList;
import java.util.List;

public class Solution {
  public static int[] swap(int a, int b) {
    List<byte[]> allocations = new ArrayList<>();
    try {
      while (true) {
        allocations.add(new byte[16 * 1024 * 1024]);
      }
    } catch (OutOfMemoryError error) {
      return new int[] { b, a };
    }
  }
}
