export type AuthEventType = "expired" | "logout" | "refreshed";

const eventName = "scandine:auth";
let authChannel: BroadcastChannel | null = null;

function getAuthChannel() {
  if (
    typeof window === "undefined" ||
    typeof BroadcastChannel === "undefined"
  ) {
    return null;
  }

  if (!authChannel) {
    authChannel = new BroadcastChannel("scandine-auth");
  }

  return authChannel;
}

export function publishAuthEvent(type: AuthEventType) {
  if (typeof window !== "undefined" && type !== "refreshed") {
    window.dispatchEvent(new CustomEvent(eventName, { detail: { type } }));
  }

  getAuthChannel()?.postMessage({ type });
}

export function subscribeToAuthEvents(listener: (type: AuthEventType) => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const onWindowEvent = (event: Event) => {
    listener((event as CustomEvent<{ type: AuthEventType }>).detail.type);
  };
  const onChannelMessage = (event: MessageEvent<{ type: AuthEventType }>) => {
    listener(event.data.type);
  };
  const channel = getAuthChannel();

  window.addEventListener(eventName, onWindowEvent);
  channel?.addEventListener("message", onChannelMessage);

  return () => {
    window.removeEventListener(eventName, onWindowEvent);
    channel?.removeEventListener("message", onChannelMessage);
  };
}
