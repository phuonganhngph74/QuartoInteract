export type UserRole = "student" | "teacher";
export type ActivityType = "quiz" | "poll" | "code";

export interface BaseMessage<TType extends string, TPayload> {
  type: TType;
  payload: TPayload;
}
