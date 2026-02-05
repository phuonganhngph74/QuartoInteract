import {
  findPollBindings,
  PollElementBinding,
  readSelectedPollAnswer,
  updatePollStatus,
} from "./poll-dom.js";

export interface PollControllerDependencies {
  getSocket(): WebSocket | null;
}

export function registerPollControler(
  dependencies: PollControllerDependencies,
) {
  const pollBindings = findPollBindings();

  for (const pollBinding of pollBindings) {
    registerSinglePollBinding(pollBinding, dependencies);
  }
}

function registerSinglePollBinding(
  pollBinding: PollElementBinding,
  dependencies: PollControllerDependencies,
) {
  pollBinding.submitButtonElement.addEventListener("click", () => {
    const socket = dependencies.getSocket();

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      updatePollStatus(pollBinding, "WebSocket connection is not established.");
      return;
    }

    const selectedAnswer = readSelectedPollAnswer(pollBinding.rootElement);

    if (!selectedAnswer) {
      updatePollStatus(
        pollBinding,
        "Please select an answer before submitting.",
      );
      return;
    }

    socket.send(
      JSON.stringify({
        type: "poll_answer",
        payload: {
          activityId: pollBinding.activityId,
          answer: selectedAnswer,
        },
      }),
    );
    updatePollStatus(pollBinding, "Submitting answer...");
  });
}
