import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // const session = await getServerSession(authOptions);
  // if (!session || !session.user?.userId) {
  //   return Response.json({ error: "Unauthorized" }, { status: 401 });
  // }
  const { id } = await params;
  const body = await req.json();
  const systemRole = body.systemRole;

  // Check that the ticket belongs to current user
  // const existingTicket = await prisma.tickets.findUnique({
  //   where: { ticket_id: id, 
  //     // userId: session.user.userId 
  //   }
  // });

  // if (!existingTicket) {
  //   return Response.json({ error: "Ticket not found or not yours" }, { status: 404 });
  // }

  let deletedBy = {};

  if (systemRole === "USER") {
    deletedBy = { deletedByUserAt: new Date() };     
  } else if (systemRole === "IT_ADMIN") {
    deletedBy = { deletedByAdminAt: new Date() };    
  } else {
    deletedBy = { deletedByStaffAt: new Date() };   
  }

  try {
    // Soft delete the tenant
    const deletedTicket = await prisma.tickets.update({
      where: { ticket_id: id },
      data: {
        ...deletedBy,
      },
    });

    return NextResponse.json({ success: true, deletedTicket });
  } catch (error) {
    console.error("SOFT DELETE ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Failed to delete user" },
      { status: 500 },
    );
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user?.userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  // Check that ticket belongs to current user
  // const existingTicket = await prisma.tickets.findUnique({
  //   where: { ticket_id: id, userId: session.user.userId }
  // });

  // if (!existingTicket) {
  //   return Response.json({ error: "Ticket not found or not yours" }, { status: 404 });
  // }

  try {
    const body = await req.json();

    // Update staff basic info
    const updated = await prisma.tickets.update({
      where: { ticket_id: id },
      data: {
        ticket_type: body.ticket_type,
        content: body.content,
        date_appointment: body.date_appointment,
        assignee: body.assignee,
        first_response_time: String(body.firstResponseTime),
        close_response_time: body.closeResponseTime !== null ? String(body.closeResponseTime) : null,
        status: body.status,
        resolveAt: body.resolveAt && body.resolveAt.trim() !== "" ? new Date(body.resolveAt) : null,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      updated,
    });
  } catch (error) {
    console.error("UPDATE ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Update failed" },
      { status: 500 },
    );
  }
}
