import type { PeerSolutionsMessage } from "../../../src/shared/ws/peer.js";

export function renderPeerSolutions(message: PeerSolutionsMessage) {
  const peerPanelElement = document.querySelector<HTMLElement>(
    `.qi-code-editor[data-activity-id="${message.payload.activityId}"] [data-peer-solutions]`,
  );
  const peerOutputElement = document.querySelector<HTMLElement>(
    `.qi-code-editor[data-activity-id="${message.payload.activityId}"] [data-peer-solutions-output]`,
  );

  if (!peerPanelElement || !peerOutputElement) {
    return;
  }

  peerPanelElement.hidden = false;

  if (message.payload.solutions.length === 0) {
    peerOutputElement.textContent = "No peer solutions available yet.";
    return;
  }

  const renderedBlocks = message.payload.solutions.map((solution) => {
    return (
      `
    ${solution.label}\n` +
      `Submitted at ${new Date(solution.submittedAt).toLocaleTimeString()}\n` +
      `${solution.codePreview}`
    );
  });
  peerOutputElement.textContent = renderedBlocks.join("\n\n---\n\n");
}

export function hidePeerSolutions(activityId: string) {
  const peerPanelElement = document.querySelector<HTMLElement>(
    `.qi-code-editor[data-activity-id="${activityId}"] [data-peer-solutions]`,
  );
  const peerOutputElement = document.querySelector<HTMLElement>(
    `.qi-code-editor[data-activity-id="${activityId}"] [data-peer-solutions-output]`,
  );

  if (!peerPanelElement || !peerOutputElement) {
    return;
  }

  peerPanelElement.hidden = true;
  peerOutputElement.textContent = "No peer submissions are available yet.";
}
