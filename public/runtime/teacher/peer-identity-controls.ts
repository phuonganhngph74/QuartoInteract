import type {
  PeerIdentityMode,
  PeerIdentityModeStateMessage,
} from "../../../src/shared/ws/peer.js";
import { formatMessage } from "../i18n/format-message.js";
import messages from "../messages/teacher-controls.json";

export interface PeerIdentityControlsDependencies {
  getSocket(): WebSocket | null;
  modeSelectElement: HTMLSelectElement;
  updateButtonElement: HTMLButtonElement;
  outputElement: HTMLElement;
}

export function registerPeerIdentityControls(
  dependencies: PeerIdentityControlsDependencies,
) {
  const { getSocket, modeSelectElement, updateButtonElement, outputElement } =
    dependencies;

  updateButtonElement.addEventListener("click", () => {
    const socket = getSocket();

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      outputElement.textContent = messages.peerIdentity.socketNotConnected;
      return;
    }

    const selectedMode = modeSelectElement.value;

    if (selectedMode !== "anonymous" && selectedMode !== "pseudonym") {
      outputElement.textContent = messages.peerIdentity.invalidMode;
      return;
    }

    socket.send(
      JSON.stringify({
        type: "peer_identity_mode_update",
        payload: {
          mode: selectedMode,
        },
      }),
    );
    outputElement.textContent = formatMessage(
      messages.peerIdentity.sendingUpdate,
      { mode: selectedMode },
    );
  });
}

export function renderPeerIdentityModeFromStateSync(
  targetElement: HTMLElement,
  mode: PeerIdentityMode,
) {
  targetElement.textContent = formatMessage(
    messages.peerIdentity.currentMode,
    { mode },
  );
}

export function renderPeerIdentityModeState(
  targetElement: HTMLElement,
  message: PeerIdentityModeStateMessage,
) {
  targetElement.textContent = formatMessage(
    messages.peerIdentity.currentModeDetailed,
    {
      mode: message.payload.mode,
      updatedAt: new Date(message.payload.updatedAt).toLocaleTimeString(),
    },
  );
}
