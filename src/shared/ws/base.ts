export type UserRole = "student" | "teacher" | "teacher_slide";
export type ActivityType = "quiz" | "poll" | "code";

export interface BaseMessage<TType extends string, TPayload> {
  type: TType;
  payload: TPayload;
}
