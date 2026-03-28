import {
  assertUniqueActivityIds,
  CodeActivityDefinition,
  DeclarativeActivityDefinition,
  getActivityDefinitionById,
} from "./activity-contract.js";

export const lectureActivityCatalog: readonly DeclarativeActivityDefinition[] =
  [
    {
      activityId: "quiz_scope_01",
      activityType: "quiz",
      title: "Slide 8 · Conceptual quiz",
      slideLabel: "EP 1 · Quiz + Peer Instruction",
      prompt: "Which statement about Java variable scope is correct?",
      revealMode: "teacher_controlled",
      options: [
        {
          value: "A",
          label:
            "A local variable declared inside a block is only visible inside that block.",
        },
        {
          value: "B",
          label:
            "A local variable declared inside a method is automatically visible in all classes.",
        },
        {
          value: "C",
          label:
            "A method parameter can only be accessed after the method returns.",
        },
        {
          value: "D",
          label:
            "A local variable stays visible in the next slide once declared.",
        },
      ],
    },
    {
      activityId: "code_swap_01",
      activityType: "code",
      title: "Slide 14 · Swap exercise",
      slideLabel: "EP 2 · Code + TPS",
      prompt:
        "Implement a method that returns the two input values in swapped order.",
      language: "java",
      peerPreviewLimit: 2,
      starterTemplate: `public class Solution {
  public static int[] swap(int a, int b) {
    // TODO: implement
    return new int[] { a, b };
  }
}`,
      evaluation: {
        className: "Solution",
        methodName: "swap",
        timeoutMs: 4000,
        tests: [
          {
            name: "basic-positive",
            arguments: ["1", "2"],
            expected: "[2, 1]",
          },
          {
            name: "includes-zero",
            arguments: ["0", "7"],
            expected: "[7, 0]",
          },
          {
            name: "negative-values",
            arguments: ["-3", "5"],
            expected: "[5, -3]",
          },
        ],
      },
    },
    {
      activityId: "poll_confidence_01",
      activityType: "poll",
      title: "Slide 22 · Confidence poll",
      slideLabel: "EP 3 · Confidence poll",
      prompt: "How confident do you feel about the swap exercise right now?",
      options: [
        {
          value: "A",
          label: "I am still very unsure.",
        },
        {
          value: "B",
          label: "I understand parts of it, but I am not confident yet.",
        },
        {
          value: "C",
          label: "I could solve it with a little support.",
        },
        {
          value: "D",
          label: "I am confident and could explain it to someone else.",
        },
      ],
    },
  ] as const;

assertUniqueActivityIds(lectureActivityCatalog);
export function getLectureActivityDefinition(
  activityId: string,
): DeclarativeActivityDefinition | null {
  return getActivityDefinitionById(lectureActivityCatalog, activityId);
}

export function getLectureCodeActivityDefinition(
  activityId: string,
): CodeActivityDefinition | null {
  const definition = getLectureActivityDefinition(activityId);

  if (!definition || definition.activityType !== "code") {
    return null;
  }

  return definition;
}

export function getActivityNavigationMetadata(): Array<{
  activityId: string;
  activityType: DeclarativeActivityDefinition["activityType"];
  title: string;
  subtitle: string;
  order: number;
}> {
  return lectureActivityCatalog.map((definition, index) => ({
    activityId: definition.activityId,
    activityType: definition.activityType,
    title: definition.title,
    subtitle: definition.slideLabel,
    order: (index + 1) * 10,
  }));
}
