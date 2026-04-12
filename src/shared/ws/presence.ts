export interface SessionPresenceStatePayload {
  studentCount: number;
  teacherCount: number;
  updatedAt: number;
}

export interface SessionPresenceStateMessage {
  type: "session_presence_state";
  payload: SessionPresenceStatePayload;
}
