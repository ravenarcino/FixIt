import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { userSystemRole } from "@prisma/client";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const rolesOnly = searchParams.get("rolesOnly");
  const systemRole = searchParams.get("systemRole") as userSystemRole;
  
  if (!systemRole) {
    return Response.json({ error: "systemRole is required" }, { status: 400 });
  }
  
  if (rolesOnly === "true") {
    const roles = await prisma.users.findMany({
      select: { role: true },
      where: { deletedAt: null, systemRole: systemRole },
    });

    const unique = [...new Set(roles.map(r => r.role.toLowerCase()))];
    return Response.json({ data: unique });
  }
}