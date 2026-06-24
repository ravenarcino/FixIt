import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { nanoid } from "nanoid";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { userSystemRole } from "@prisma/client";

export async function POST(req: Request) {
  // Get current session
  const session = await getServerSession(authOptions);
  if (!session || !session.user?.userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();

    const message = await prisma.messages.create({
      data: {
        messageId: `MSG-${nanoid(10)}`,
        userId: session.user.userId, // Use current user
        ticketId: body.ticket_id,
        message: body.message,
      },
    });
    
    return NextResponse.json(
      {
        success: true,
        data: message,
      },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: `Failed to create message: ${error}`,
      },
      { status: 500 },
    );
  }
}

export async function GET(req: Request) {
  // const session = await auth();
  // if (!session || session.user?.systemRole !== "IT_ADMIN") {
  //   return Response.json({ error: "Unauthorized" }, { status: 403 });
  // }

  // const session = await getServerSession(authOptions);

  // if (!session || !session.user?.userId) {
  //   return Response.json({ error: "Unauthorized" }, { status: 401 });
  // }

  const { searchParams } = new URL(req.url);

  const page = Number(searchParams.get("page") || 1);
  // const limit = Number(searchParams.get("limit") || 10);
  const ticket_id = searchParams.get("ticket_id");
  // const systemRole = searchParams.get("systemRole");

  if (!ticket_id) {
    return Response.json({ data: [], total: 0 });
  }

  const where = {
    ticketId: ticket_id,
    // userId: session.user.userId,
  };

  const message = await prisma.messages.findMany({
    where,
    // skip: (page - 1) * limit,
    // take: limit,
    orderBy: {
      createdAt: "asc",
    },
    include: { user: true },
  });

  const total = await prisma.messages.count({
    where,
  });

  return Response.json({
    data: message,
    total
  });
}

