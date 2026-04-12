import { CodeSubmissionStore } from "../code-editor/code-submission-store.js";
import { CodeSubmissionService } from "../code-editor/code-submission-service.js";
import { PeerIdentityManager } from "../peer/peer-identity-manager.js";
import { PollService } from "../poll/poll-service.js";
import { PollStore } from "../poll/poll-store.js";
import { QuizService } from "../quiz/quiz-service.js";
import { QuizStore } from "../quiz/quiz-store.js";
import { ActivityRegistry } from "../state/activity-registry.js";
import { SessionStateManager } from "../state/session-state-manager.js";

export interface LessonSession {
  lessonId: string;
  quizStore: QuizStore;
  pollStore: PollStore;
  codeSubmissionStore: CodeSubmissionStore;
  quizService: QuizService;
  pollService: PollService;
  codeSubmissionService: CodeSubmissionService;
  sessionStateManager: SessionStateManager;
  peerIdentityManager: PeerIdentityManager;
}

const lessonSessions = new Map<string, LessonSession>();

export function getOrCreateLessonSession(lessonId: string): LessonSession {
  const existingSession = lessonSessions.get(lessonId);

  if (existingSession) {
    return existingSession;
  }

  const quizStore = new QuizStore();
  const pollStore = new PollStore();
  const codeSubmissionStore = new CodeSubmissionStore();
  const nextSession: LessonSession = {
    lessonId,
    quizStore,
    pollStore,
    codeSubmissionStore,
    quizService: new QuizService(quizStore),
    pollService: new PollService(pollStore),
    codeSubmissionService: new CodeSubmissionService(codeSubmissionStore),
    sessionStateManager: new SessionStateManager(
      new ActivityRegistry(),
      quizStore,
      pollStore,
      codeSubmissionStore,
    ),
    peerIdentityManager: new PeerIdentityManager(),
  };

  lessonSessions.set(lessonId, nextSession);
  return nextSession;
}
