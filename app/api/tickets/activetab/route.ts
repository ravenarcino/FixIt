import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { ticketStatus } from "@prisma/client";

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
  const status = searchParams.get("status") as ticketStatus | null;

  let deletedBy = {};

  if (systemRole === "USER") {
    deletedBy = { deletedByUserAt: null };     
  } else if (systemRole === "IT_ADMIN") {
    deletedBy = { deletedByAdminAt: null };    
  } else {
    deletedBy = { deletedByStaffAt: null };   
  }

   let where: any = {
    ...deletedBy,
    ...(status ? { status } : {}),
  };

  // Filter based on user role
  const currentUserRole = session.user.systemRole;
  if (currentUserRole === "USER") {
    where.userId = session.user.userId;
  } else if (currentUserRole === "IT_STAFF") {
    where.assignee = session.user.userId;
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
