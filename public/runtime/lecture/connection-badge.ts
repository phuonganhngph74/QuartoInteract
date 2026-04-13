import lectureMessages from "../messages/lecture-runtime.json";

export function attachConnectionBadge(initialLabel: string): void {
  if (document.getElementById("qi-student-connection-badge")) {
    return;
  }

  const badgeElement = document.createElement("div");
  badgeElement.id = "qi-student-connection-badge";
  badgeElement.className = "qi-connection-badge qi-connection-badge-pending";
  badgeElement.textContent = initialLabel;

  document.body.appendChild(badgeElement);
}

export function updateConnectionBadge(
  message: string,
  variant: "pending" | "connected" | "error",
): void {
  const badgeElement = document.getElementById("qi-student-connection-badge");
  if (!badgeElement) {
    console.warn(lectureMessages.log.badgeMissing);
    return;
  }

  badgeElement.textContent = message;
  badgeElement.className = `qi-connection-badge qi-connection-badge-${variant}`;
}
