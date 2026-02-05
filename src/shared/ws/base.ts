export interface BaseMessage<TType extends string, TPayload> {
  type: TType;
  payload: TPayload;
}
