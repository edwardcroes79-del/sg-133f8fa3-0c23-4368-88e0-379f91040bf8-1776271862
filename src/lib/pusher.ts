
import Pusher from "pusher";
import PusherClient from "pusher-js";

// Server-side Pusher instance (for triggering events)
let pusherServer: Pusher | null = null;

export function getPusherServer() {
  if (!pusherServer) {
    pusherServer = new Pusher({
      appId: process.env.PUSHER_APP_ID || "",
      key: process.env.NEXT_PUBLIC_PUSHER_KEY || "",
      secret: process.env.PUSHER_SECRET || "",
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "us2",
      useTLS: true,
    });
  }
  return pusherServer;
}

// Client-side Pusher instance (for receiving events)
let pusherClient: PusherClient | null = null;

export function getPusherClient() {
  if (!pusherClient && typeof window !== "undefined") {
    pusherClient = new PusherClient(
      process.env.NEXT_PUBLIC_PUSHER_KEY || "",
      {
        cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "us2",
      }
    );
  }
  return pusherClient;
}

// Channel and event names
export const PUSHER_CHANNEL = "restaurant-requests";
export const PUSHER_EVENTS = {
  NEW_REQUEST: "new-request",
  REQUEST_UPDATED: "request-updated",
  REQUEST_RESOLVED: "request-resolved",
};
