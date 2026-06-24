import { prisma } from "@/lib/prisma";

export async function GET() {
  const rows = await prisma.messages.findMany({
    distinct: ["ticketId"],
    orderBy: { createdAt: "desc" },
    select: {
      ticketId: true,
      userId: true,
      createdAt: true,
    },
  });

  return Response.json({
    tickets: rows.map((r) => ({
      ticketId: r.ticketId,
      lastMessageAt: r.createdAt,
      lastSenderId: r.userId,
    })),
  });
}