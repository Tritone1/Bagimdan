import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const farmers = await prisma.user.findMany({
      where: { role: "FARMER" },
      include: { farm: { select: { id: true, name: true, location: true, isApproved: true, createdAt: true } } },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(farmers);
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
