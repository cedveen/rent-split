import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticate } from "@/lib/auth";

// GET /api/groups/:id
export async function GET(request, { params }) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  const { id } = await params;

  try {
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: id, userId: auth.user.userId } },
    });

    if (!membership) {
      return NextResponse.json({ error: "Group not found or access denied" }, { status: 404 });
    }

    const group = await prisma.group.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
          orderBy: { joinedAt: "asc" },
        },
      },
    });

    return NextResponse.json({ group, myRole: membership.role });
  } catch (error) {
    console.error("Get group error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PATCH /api/groups/:id - rename group (admin only)
export async function PATCH(request, { params }) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  const { id } = await params;

  try {
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: id, userId: auth.user.userId } },
    });

    if (!membership || membership.role !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can update group" }, { status: 403 });
    }

    const body = await request.json();
    const { groupName, description } = body;

    if (!groupName?.trim()) {
      return NextResponse.json({ error: "Group name is required" }, { status: 400 });
    }

    const group = await prisma.group.update({
      where: { id },
      data: {
        groupName: groupName.trim(),
        description: description?.trim() ?? null,
      },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
    });

    return NextResponse.json({ group });
  } catch (error) {
    console.error("Update group error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE /api/groups/:id (admin only)
export async function DELETE(request, { params }) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  const { id } = await params;

  try {
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: id, userId: auth.user.userId } },
    });

    if (!membership || membership.role !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can delete group" }, { status: 403 });
    }

    await prisma.group.delete({ where: { id } });

    return NextResponse.json({ message: "Group deleted successfully" });
  } catch (error) {
    console.error("Delete group error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
