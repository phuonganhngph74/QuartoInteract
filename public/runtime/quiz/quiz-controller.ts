import { findQuizBindings, QuizElementBinding, readSelectedQuizAnswer, updateQuizStatus } from "./quiz-dom.js";

export interface QuizControllerDependencies {
  getSocket(): WebSocket | null;
}

export function registerQuizController(dependencies: QuizControllerDependencies) {
  const quizBindings = findQuizBindings();

  for (const quizBinding of quizBindings) {
    registerSingleQuizBinding(quizBinding, dependencies);
  }
}

function registerSingleQuizBinding(
  quizBinding: QuizElementBinding,
  dependencies: QuizControllerDependencies) {
    quizBinding.submitButtonElement.addEventListener("click", () => {
      const socket = dependencies.getSocket();

      if (!socket || socket.readyState !== WebSocket.OPEN) {
        updateQuizStatus(quizBinding, "WebSocket connection is not available.");
        return;
      }

      const selectedAnswer = readSelectedQuizAnswer(quizBinding.rootElement);

      if (!selectedAnswer) {
        updateQuizStatus(quizBinding, "Please select an answer before submitting.");
        return;
      }

      socket.send(JSON.stringify({
        type: 'quiz_answer',
        payload: {
          activityId: quizBinding.activityId,
          answer: selectedAnswer,
        }
      }))
      updateQuizStatus(quizBinding, "Answer submitted. Waiting for results...");
    })
  }