import type {
  PeerIdentityMode,
  PeerIdentityModeStateMessage,
} from "../../../src/shared/ws/peer.js";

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
      outputElement.textContent = "WebSocket is not connected.";
      return;
    }

    const selectedMode = modeSelectElement.value;

    if (selectedMode !== "anonymous" && selectedMode !== "pseudonym") {
      outputElement.textContent = "Invalid peer identity mode selected.";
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
    outputElement.textContent = `Sending peer identity mode update: ${selectedMode}`;
  });
}

export function renderPeerIdentityModeFromStateSync(
  targetElement: HTMLElement,
  mode: PeerIdentityMode,
) {
  targetElement.textContent = `Current Peer Identity Mode: ${mode}`;
}

export function renderPeerIdentityModeState(
  targetElement: HTMLElement,
  message: PeerIdentityModeStateMessage,
) {
  targetElement.textContent =
    `Current peer identity mode: ${message.payload.mode}\n` +
    `Updated at: ${new Date(message.payload.updatedAt).toLocaleTimeString()}`;
}
