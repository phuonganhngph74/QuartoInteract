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
    peerOutputElement.innerHTML =
      '<div class="qi-code-collaboration-empty">No peer solutions available yet.</div>';
    return;
  }

  const renderedBlocks = message.payload.solutions.map((solution) => {
    return (
      `<article class="qi-code-collaboration-card">` +
      `<div class="qi-code-collaboration-card-header">` +
      `<span class="qi-code-collaboration-badge">Peer</span>` +
      `<strong>${escapeHtml(solution.label)}</strong>` +
      `<span>${new Date(solution.submittedAt).toLocaleTimeString()}</span>` +
      `</div>` +
      `<code>${escapeHtml(solution.codePreview)}</code>` +
      `</article>`
    );
  });
  peerOutputElement.innerHTML = renderedBlocks.join("");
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

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
