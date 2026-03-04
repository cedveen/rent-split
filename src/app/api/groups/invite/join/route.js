import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticate } from "@/lib/auth";

export async function POST(request) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  try {
    const { token } = await request.json();
    if (!token) return NextResponse.json({ error: "Token required" }, { status: 400 });

    const invite = await prisma.inviteLink.findUnique({
      where: { token },
      include: { group: { select: { id: true, groupName: true } } },
    });

    if (!invite || invite.used || invite.expiresAt < new Date()) {
      return NextResponse.json({ error: "Invalid or expired invite link" }, { status: 400 });
    }

    const existing = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: invite.groupId, userId: auth.user.userId } },
    });

    if (existing) {
      return NextResponse.json({ message: "Already a member", group: invite.group });
    }

    await prisma.groupMember.create({
      data: { groupId: invite.groupId, userId: auth.user.userId, role: "MEMBER" },
    });

    await prisma.inviteLink.update({ where: { token }, data: { used: true } });

    return NextResponse.json({ message: "Joined group successfully", group: invite.group });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
