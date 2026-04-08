import { BaseMessage, UserRole } from "./base.js";

export interface ConnectPayload {
  role: UserRole;
  password?: string;
}

export type ConnectMessage = BaseMessage<"connect", ConnectPayload>;

export type ConnectAckMessage = BaseMessage<
  "connect_ack",
  {
    connectionId: string;
    role: UserRole;
    authenticatedAt: number;
  }
>;

export type ConnectErrorMessage = BaseMessage<
  "connect_error",
  {
    message: string;
  }
>;

export type StateSyncMessage = BaseMessage<
  "state_sync",
  {
    activities: [];
    serverTime: number;
  }
>;

export function isConnectMessage(value: unknown): value is ConnectMessage {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<ConnectMessage>;
  if (candidate.type !== "connect") {
    return false;
  }

  if (typeof candidate.payload !== "object" || candidate.payload === null) {
    return false;
  }

  const payload = candidate.payload as Partial<ConnectPayload>;

  if (payload.role !== "student" && payload.role !== "teacher") {
    return false;
  }

  if (payload.password !== undefined && typeof payload.password !== "string") {
    return false;
  }

  return true;
}
