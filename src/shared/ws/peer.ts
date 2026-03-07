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