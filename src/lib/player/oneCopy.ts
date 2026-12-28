/**
 * Ensures only one open Home Screen copy of the app plays sound at a time on
 * iPhone / iPad (iOS can open a second copy when tapping the lock screen).
 */

export const PLAYER_CHANNEL = "huda-player";

export interface OneCopyMessage {
  type: "playing";
  id: string;
}

export interface OneCopyHandle {
  announcePlaying: () => void;
  close: () => void;
}

export interface ChannelLike {
  postMessage: (message: OneCopyMessage) => void;
  addEventListener: (type: "message", listener: (event: MessageEvent<unknown>) => void) => void;
  removeEventListener: (type: "message", listener: (event: MessageEvent<unknown>) => void) => void;
  close: () => void;
}

function defaultChannel(name: string): ChannelLike | null {
  if (typeof BroadcastChannel === "undefined") return null;
  try {
    return new BroadcastChannel(name);
  } catch {
    return null;
  }
}

export function createOneCopyCoordinator(
  id: string,
  onOtherPlaying: () => void,
  makeChannel: (name: string) => ChannelLike | null = defaultChannel,
): OneCopyHandle {
  const channel = makeChannel(PLAYER_CHANNEL);
  if (!channel) {
    return {
      announcePlaying: () => {},
      close: () => {},
    };
  }

  const onMessage = (event: MessageEvent<unknown>) => {
    const data = event?.data as Partial<OneCopyMessage> | null;
    if (!data || data.type !== "playing" || typeof data.id !== "string") return;
    if (data.id === id) return;
    onOtherPlaying();
  };

  channel.addEventListener("message", onMessage);

  return {
    announcePlaying: () => {
      try {
        channel.postMessage({ type: "playing", id });
      } catch {
        /* channel closed or unavailable */
      }
    },
    close: () => {
      channel.removeEventListener("message", onMessage);
      try {
        channel.close();
      } catch {
        /* already closed */
      }
    },
  };
}
