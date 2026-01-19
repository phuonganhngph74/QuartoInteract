export type UserRole = "student" | "teacher";

export interface BaseMessage<TType extends string, TPayload> {
  type: TType;
  payload: TPayload;
}

