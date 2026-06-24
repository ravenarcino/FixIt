import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session || !session.user?.userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Soft delete user (set deletedAt and deletedBy to current date/user)
    await prisma.users.update({
      where: { user_id: session.user.userId },
      data: { 
        deletedAt: new Date(), 
        deletedBy: session.user.userId 
      },
    });

    return Response.json({ success: true, message: "Account scheduled for deletion" });
  } catch (error) {
    console.error("Error deleting account:", error);
    return Response.json({ error: "Failed to delete account" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
//   const session = await auth();
//   if (!session || session.user?.systemRole !== "IT_ADMIN") {
//     return Response.json({ error: "Unauthorized" }, { status: 403 });
//   }
  const session = await getServerSession(authOptions);

  if (!session || !session.user?.userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();

    // Update staff basic info
    const user = await prisma.users.update({
      where: { user_id: session.user.userId },
      data: {
          name: body.name,
          email: body.email,
          department: body.department,
          role: body.role,
      },
    });

    return NextResponse.json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("UPDATE ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Update failed" },
      { status: 500 },
    );
  }
}
