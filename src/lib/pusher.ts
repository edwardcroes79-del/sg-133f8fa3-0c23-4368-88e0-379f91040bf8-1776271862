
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
    try {
      // Configure Pusher with fallback options for restricted environments
      pusherClient = new PusherClient(
        process.env.NEXT_PUBLIC_PUSHER_KEY || "",
        {
          cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "us2",
          forceTLS: true,
          // Enable fallback transports for environments where WebSocket is blocked
          enabledTransports: ["ws", "wss"],
          disabledTransports: [],
          // Increase timeouts for slower connections
          activityTimeout: 120000,
          pongTimeout: 30000,
          // Suppress non-critical errors in development/sandbox
          disableStats: true,
          // Add error handler to prevent console spam
          authEndpoint: undefined,
        }
      );

      // Handle connection errors gracefully
      pusherClient.connection.bind("error", (err: any) => {
        // Only log in development, suppress in production preview
        if (process.env.NODE_ENV === "development") {
          console.warn("Pusher connection error (expected in sandbox):", err.error?.data?.code);
        }
      });

      // Handle failed connections
      pusherClient.connection.bind("failed", () => {
        if (process.env.NODE_ENV === "development") {
          console.log("Pusher connection failed - falling back to polling");
        }
      });

      // Handle unavailable state
      pusherClient.connection.bind("unavailable", () => {
        if (process.env.NODE_ENV === "development") {
          console.log("Pusher unavailable - using local polling");
        }
      });

    } catch (error) {
      // Silently fail and rely on polling fallback
      if (process.env.NODE_ENV === "development") {
        console.warn("Pusher initialization failed - using polling mode only");
      }
      return null;
    }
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
