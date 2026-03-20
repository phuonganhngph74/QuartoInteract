export type PeerIdentityMode = "anonymous" | "pseudonym";

export interface PeerSolutionPreview {
  label: string;
  submittedAt: number;
  codePreview: string;
}

export interface PeerSolutionsPayload {
  activityId: string;
  solutions: PeerSolutionPreview[];
  generatedAt: number;
}

export interface PeerSolutionsMessage {
  type: "peer_solutions";
  payload: PeerSolutionsPayload;
}

export interface PeerIdentityModeUpdatePayload {
  mode: PeerIdentityMode;
}

export interface PeerIdentityModeUpdateMessage {
  type: "peer_identity_mode_update";
  payload: PeerIdentityModeUpdatePayload;
}

export interface PeerIdentityModeStatePayload {
  mode: PeerIdentityMode;
  updatedAt: number;
}

export interface PeerIdentityModeStateMessage {
  type: "peer_identity_mode_state";
  payload: PeerIdentityModeStatePayload;
}

export function isPeerIdentityModeUpdateMessage(
  value: unknown,
): value is PeerIdentityModeUpdateMessage {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<PeerIdentityModeUpdateMessage>;

  if (candidate.type !== "peer_identity_mode_update") {
    return false;
  }

  if (typeof candidate.payload !== "object" || candidate.payload === null) {
    return false;
  }

  const payload = candidate.payload as Partial<PeerIdentityModeUpdatePayload>;

  return payload.mode === "anonymous" || payload.mode === "pseudonym";
}
