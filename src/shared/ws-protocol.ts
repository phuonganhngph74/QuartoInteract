export type UserRole = "student" | "teacher";

export interface ConnectPayload {
  role: UserRole;
  password?: string;
}

export interface ConnectMessage {
  type: "connect";
  payload: ConnectPayload;
}

export interface ConnectAckMessage {
  type: "connect_ack";
  payload: {
    connectionId: string;
    role: UserRole;
    authenticatedAt: number;
  };
}

export interface ConnectErrorMessage {
  type: "connect_error";
  payload: {
    message: string;
  };
}

export interface StateSyncMessage {
  type: "state_sync";
  payload: {
    activities: [];
    serverTime: number;
  };
}

export type ClientMessage = ConnectMessage;

export type ServerMessage =
  | ConnectAckMessage
  | ConnectErrorMessage
  | StateSyncMessage;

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
