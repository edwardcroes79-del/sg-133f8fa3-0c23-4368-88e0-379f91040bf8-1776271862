
import type { NextApiRequest, NextApiResponse } from "next";
import { getPusherServer, PUSHER_CHANNEL, PUSHER_EVENTS } from "@/lib/pusher";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { event, data } = req.body;

    if (!event || !data) {
      return res.status(400).json({ error: "Missing event or data" });
    }

    const pusher = getPusherServer();

    await pusher.trigger(PUSHER_CHANNEL, event, data);

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Pusher trigger error:", error);
    return res.status(500).json({ error: "Failed to trigger event" });
  }
}
