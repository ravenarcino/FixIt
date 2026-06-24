import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {

  const { id } = await params;

  try {
    const body = await req.json();

    // Update staff basic info
    const updated = await prisma.limit.update({
      where: { limit_id: id },
      data: {
        FRT_Peak_Allowance: String(body.frtSeconds),
        CRT_Peak_Allowance: String(body.crtSeconds),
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
