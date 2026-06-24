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

    const ticket = await prisma.tickets.create({
      data: {
        ticket_id: `TKT-${nanoid(10)}`,
        userId: session.user.userId, // Use current user
        status: body.status,
        ticket_type: body.ticket_type,
        content: body.content,
        date_appointment: body.date_appointment,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
    
    return NextResponse.json(
      {
        success: true,
        data: ticket,
      },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: `Failed to create ticket: ${error}`,
      },
      { status: 500 },
    );
  }
}

export async function GET(req: Request) {
  // Get current session
  const session = await getServerSession(authOptions);
  if (!session || !session.user?.userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);

  const page = Number(searchParams.get("page") || 1);
  const limit = Number(searchParams.get("limit") || 10);
  const systemRole = searchParams.get("systemRole");
  const currentUserRole = session.user.systemRole;
  const search = searchParams.get("search") || "";
  const status = searchParams.get("status") || "";

  let where: Prisma.TicketsWhereInput = {};

  // First, check what's deleted based on role
  if (systemRole === "USER") {
    where = { deletedByUserAt: null };     
  } else if (systemRole === "IT_ADMIN") {
    where = { deletedByAdminAt: null };    
  } else {
    where = { deletedByStaffAt: null };   
  }

  // For non-admins, filter tickets appropriately
  if (currentUserRole === "USER") {
    // Regular users see their own tickets
    where.userId = session.user.userId;
  } else if (currentUserRole === "IT_STAFF") {
    // IT Staff see tickets assigned to them
    where.assignee = session.user.userId;
  }

  if (search) {
    where.OR = [
      { ticket_id: { contains: search, mode: "insensitive" } },
      { user: { name: { contains: search, mode: "insensitive" } } },
    ];
  }

  if (status && status !== "all") {
    where.status = status as any;
  }

  const ticket = await prisma.tickets.findMany({
    where,
    include: {
      user: true,
      it_staff: true
    },
    skip: (page - 1) * limit,
    take: limit,
    orderBy: {
      createdAt: "desc",
    },
  });

  const total = await prisma.tickets.count({
    where,
  });

  return Response.json({
    data: ticket,
    total
  });
}
