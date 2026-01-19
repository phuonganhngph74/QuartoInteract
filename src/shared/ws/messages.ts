import type { ConnectMessage, ConnectAckMessage, ConnectErrorMessage, StateSyncMessage } from "./connect.js";
import type { QuizAnswerMessage, QuizSubmissionAckMessage, QuizAggregateMessage } from "./quiz.js";

export type ClientMessage =
  | ConnectMessage
  | QuizAnswerMessage;

export type ServerMessage =
  | ConnectAckMessage
  | ConnectErrorMessage
  | StateSyncMessage
  | QuizSubmissionAckMessage
  | QuizAggregateMessage;