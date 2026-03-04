import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticate } from "@/lib/auth";

// GET /api/notifications
export async function GET(request) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: auth.user.userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({ notifications });
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PATCH /api/notifications - mark all as read
export async function PATCH(request) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  try {
    await prisma.notification.updateMany({
      where: { userId: auth.user.userId, isRead: false },
      data: { isRead: true },
    });

    return NextResponse.json({ message: "All notifications marked as read" });
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
