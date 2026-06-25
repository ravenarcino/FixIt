import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user?.userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  // const { dateToday } = await params;

  try {
    const body = await req.json();
    const dateToday = body.dateToday;

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setUTCDate(today.getUTCDate() + 1);

    const start = new Date(dateToday);
    start.setUTCHours(0, 0, 0, 0);  // 2026-02-02 00:00:00.000

    const end = new Date(dateToday);
    end.setUTCHours(23, 59, 59, 999);  // 2026-02-02 23:59:59.999

    // Update ticket status 
    const openedTickets = await prisma.tickets.updateMany({
      where: {  
        date_appointment: {
          //greater than or equal to (>=)
          gte: start,
          //less than or equal to (<=)
          lte: end,
        }, 
        resolveAt: null,
      },
      data: {
        status: "OPEN",
        updatedAt: new Date(),
      },
    });

    const unresolvedTickets = await prisma.tickets.updateMany({
      where: {
        resolveAt: null,
        // first_response_time: null,
        // close_response_time: null,
        date_appointment: {
          //less than (<)
          lt: today,
        }, 
      },
      data: {
        status: "UNRESOLVE",
        updatedAt: new Date(),
      },
    }); 

    const waitingTickets = await prisma.tickets.updateMany({
      where: {
        date_appointment: {
          //greater than (>)
          gte: tomorrow,
        }, 
        resolveAt: null,
      },
      data: {
        status: "WAITING",
        updatedAt: new Date(),
      },
    }); 

    return NextResponse.json({
      success: true,
      openedTickets,
      unresolvedTickets,
      waitingTickets,
    });
  } catch (error) {
    console.error("UPDATE ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Update failed" },
      { status: 500 },
    );
  }
}
