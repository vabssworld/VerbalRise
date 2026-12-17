import { eq, or } from "drizzle-orm";
import { bootstrapDatabase } from "@/db/bootstrap";
import { eventChatRooms } from "@/db/schema";
import { mapErrorToResponse, requireApiSession } from "@/lib/auth/guards";
import { getChatRoomState } from "@/lib/chat/service";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const { eventId } = await context.params;
    const db = await bootstrapDatabase();
    const [room] = await db
      .select({ id: eventChatRooms.id })
      .from(eventChatRooms)
      .where(
        or(
          eq(eventChatRooms.id, eventId),
          eq(eventChatRooms.eventId, eventId)
        )
      )
      .limit(1);

    if (!room) {
      return new Response("Chat room not found", { status: 404 });
    }

    // Verify membership authorization before opening SSE stream
    const initialState = await getChatRoomState(auth.session, room.id);
    let lastTimestamp =
      initialState.messages.length > 0
        ? new Date(
            initialState.messages[initialState.messages.length - 1].createdAt
          ).toISOString()
        : new Date().toISOString();

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        controller.enqueue(
          encoder.encode(`event: init\ndata: ${JSON.stringify(initialState)}\n\n`)
        );

        let active = true;
        req.signal.addEventListener("abort", () => {
          active = false;
          try {
            controller.close();
          } catch {
            // Stream already closed
          }
        });

        // Bounded realtime stream loop (reconnected cleanly by browser EventSource)
        for (let tick = 0; tick < 20 && active; tick++) {
          await new Promise((r) => setTimeout(r, 2500));
          if (!active) break;

          try {
            const delta = await getChatRoomState(auth.session, room.id, lastTimestamp);
            if (delta.messages.length > 0) {
              lastTimestamp = new Date(
                delta.messages[delta.messages.length - 1].createdAt
              ).toISOString();
              controller.enqueue(
                encoder.encode(
                  `event: messages\ndata: ${JSON.stringify({
                    messages: delta.messages,
                    participants: delta.participants,
                  })}\n\n`
                )
              );
            } else {
              controller.enqueue(encoder.encode(": keepalive\n\n"));
            }
          } catch {
            active = false;
            controller.close();
            break;
          }
        }

        if (active) {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
