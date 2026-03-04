import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticate } from "@/lib/auth";

// GET /api/groups - list groups for current user
export async function GET(request) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  try {
    const memberships = await prisma.groupMember.findMany({
      where: { userId: auth.user.userId },
      include: {
        group: {
          include: {
            creator: { select: { id: true, name: true, email: true } },
            members: {
              include: { user: { select: { id: true, name: true, email: true } } },
            },
            _count: { select: { expenses: true } },
          },
        },
      },
    });

    const groups = memberships.map((m) => ({
      ...m.group,
      myRole: m.role,
    }));

    return NextResponse.json({ groups });
  } catch (error) {
    console.error("Get groups error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/groups - create a new group
export async function POST(request) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const { groupName, description } = body;

    if (!groupName || !groupName.trim()) {
      return NextResponse.json({ error: "Group name is required" }, { status: 400 });
    }

    const group = await prisma.group.create({
      data: {
        groupName: groupName.trim(),
        description: description?.trim() || null,
        createdBy: auth.user.userId,
        members: {
          create: {
            userId: auth.user.userId,
            role: "ADMIN",
          },
        },
      },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
    });

    // Notify creator
    await prisma.notification.create({
      data: {
        userId: auth.user.userId,
        message: `You created the group "${group.groupName}"`,
        type: "GROUP_CREATED",
      },
    });

    return NextResponse.json({ group }, { status: 201 });
  } catch (error) {
    console.error("Create group error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
