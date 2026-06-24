import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { nanoid } from "nanoid";
// import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { userSystemRole } from "@prisma/client";

export async function POST(req: Request) {
  // Get current session
//   const session = await getServerSession(authOptions);
//   if (!session || !session.user?.userId) {
//     return Response.json({ error: "Unauthorized" }, { status: 401 });
//   }

  try {
    const body = await req.json();

    const response_limit = await prisma.limit.create({
      data: {
        limit_id: `LMT-${nanoid(10)}`,
        FRT_Peak_Allowance: String(body.frtSeconds),
        CRT_Peak_Allowance: String(body.crtSeconds),
      },
    });
    
    return NextResponse.json(
      {
        success: true,
        data: response_limit,
      },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: `Failed to create limit: ${error}`,
      },
      { status: 500 },
    );
  }
}

export async function GET(req: Request) {

  const response_limit = await prisma.limit.findMany({
    orderBy: {
      createdAt: "asc",
    },
  });

  return Response.json({
    data: response_limit,
  });
}

