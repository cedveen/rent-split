import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import prisma from "@/lib/prisma";
import { authenticate } from "@/lib/auth";

// POST /api/groups/:id/invite - generate invite link
export async function POST(request, { params }) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  const { id } = await params;

  try {
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: id, userId: auth.user.userId } },
    });

    if (!membership || membership.role !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can generate invite links" }, { status: 403 });
    }

    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const invite = await prisma.inviteLink.create({
      data: {
        groupId: id,
        token,
        createdBy: auth.user.userId,
        expiresAt,
      },
    });

    const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/invite/${token}`;

    return NextResponse.json({ token, inviteUrl, expiresAt: invite.expiresAt }, { status: 201 });
  } catch (error) {
    console.error("Generate invite error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// GET /api/groups/:id/invite?token=xxx - join via invite link
export async function GET(request, { params }) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Token is required" }, { status: 400 });
  }

  try {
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
      return NextResponse.json({ error: "Already a member of this group" }, { status: 409 });
    }

    await prisma.groupMember.create({
      data: { groupId: invite.groupId, userId: auth.user.userId, role: "MEMBER" },
    });

    await prisma.inviteLink.update({ where: { token }, data: { used: true } });

    return NextResponse.json({ message: "Joined group successfully", group: invite.group });
  } catch (error) {
    console.error("Join invite error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
