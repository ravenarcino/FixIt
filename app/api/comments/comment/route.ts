import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { nanoid } from "nanoid";
import { auth } from "@/lib/auth";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function POST(req: Request) {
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

    const comment = await prisma.comments.create({
      data: {
        comment_id: `CMNT-${nanoid(10)}`,
        staffId: session.user.userId,
        title: body.title,
        comment: body.comment,
      },
    });
    
    return NextResponse.json(
      {
        success: true,
        data: comment,
      },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: `Failed to create user: ${error}`,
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

  const session = await getServerSession(authOptions);

  if (!session || !session.user?.userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);

  const page = Number(searchParams.get("page") || 1);
  const limit = Number(searchParams.get("limit") || 10);
  // const systemRole = searchParams.get("systemRole");

  const where = {
    deletedAt: null,
    staffId: session.user.userId,
  };

  const comment = await prisma.comments.findMany({
    where,
    skip: (page - 1) * limit,
    take: limit,
    orderBy: {
      createdAt: "desc",
    },
  });

  const total = await prisma.comments.count({
    where,
  });

  return Response.json({
    data: comment,
    total
  });
}
