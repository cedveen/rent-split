import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticate } from "@/lib/auth";
import { calculateBalances } from "@/lib/balance";

// POST /api/groups/:id/members - invite member via email
export async function POST(request, { params }) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  const { id } = await params;

  try {
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: id, userId: auth.user.userId } },
    });

    if (!membership || membership.role !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can invite members" }, { status: 403 });
    }

    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const invitee = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      select: { id: true, name: true, email: true },
    });

    if (!invitee) {
      return NextResponse.json({ error: "No user found with that email" }, { status: 404 });
    }

    const existing = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: id, userId: invitee.id } },
    });

    if (existing) {
      return NextResponse.json({ error: "User is already in this group" }, { status: 409 });
    }

    const newMember = await prisma.groupMember.create({
      data: { groupId: id, userId: invitee.id, role: "MEMBER" },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    const group = await prisma.group.findUnique({ where: { id }, select: { groupName: true } });

    await prisma.notification.create({
      data: {
        userId: invitee.id,
        message: `You have been added to the group "${group.groupName}"`,
        type: "GROUP_JOINED",
      },
    });

    return NextResponse.json({ member: newMember }, { status: 201 });
  } catch (error) {
    console.error("Add member error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE /api/groups/:id/members - remove a member (admin only)
export async function DELETE(request, { params }) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  const { id } = await params;

  try {
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: id, userId: auth.user.userId } },
    });

    if (!membership || membership.role !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can remove members" }, { status: 403 });
    }

    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    // Check pending balance
    const allMembers = await prisma.groupMember.findMany({ where: { groupId: id } });
    const memberIds = allMembers.map((m) => m.userId);
    const expenses = await prisma.expense.findMany({
      where: { groupId: id },
      include: { shares: true },
    });
    const settlements = await prisma.settlement.findMany({ where: { groupId: id } });
    const balances = calculateBalances(expenses, settlements, memberIds);

    const pendingBalance = balances[userId] || 0;

    if (Math.abs(pendingBalance) > 0.01) {
      return NextResponse.json(
        { error: "Cannot remove member with pending unpaid balance" },
        { status: 400 }
      );
    }

    await prisma.groupMember.delete({
      where: { groupId_userId: { groupId: id, userId } },
    });

    return NextResponse.json({ message: "Member removed successfully" });
  } catch (error) {
    console.error("Remove member error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
