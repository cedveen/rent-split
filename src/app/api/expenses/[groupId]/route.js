import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticate } from "@/lib/auth";

// GET /api/expenses/:groupId - list expenses for a group
export async function GET(request, { params }) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  const { groupId } = await params;
  const { searchParams } = new URL(request.url);
  const month = searchParams.get("month"); // format: YYYY-MM
  const memberId = searchParams.get("memberId");

  try {
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: auth.user.userId } },
    });
    if (!membership) {
      return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });
    }

    const where = { groupId };

    if (month) {
      const [year, mon] = month.split("-").map(Number);
      where.date = {
        gte: new Date(year, mon - 1, 1),
        lt: new Date(year, mon, 1),
      };
    }

    if (memberId) {
      where.OR = [
        { paidBy: memberId },
        { shares: { some: { userId: memberId } } },
      ];
    }

    const expenses = await prisma.expense.findMany({
      where,
      include: {
        payer: { select: { id: true, name: true, email: true } },
        shares: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
      orderBy: { date: "desc" },
    });

    return NextResponse.json({ expenses });
  } catch (error) {
    console.error("Get expenses error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE /api/expenses/:groupId?expenseId=xxx - delete expense (admin only)
export async function DELETE(request, { params }) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  const { groupId } = await params;
  const { searchParams } = new URL(request.url);
  const expenseId = searchParams.get("expenseId");

  if (!expenseId) {
    return NextResponse.json({ error: "expenseId is required" }, { status: 400 });
  }

  try {
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: auth.user.userId } },
    });
    if (!membership || membership.role !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can delete expenses" }, { status: 403 });
    }

    const expense = await prisma.expense.findFirst({
      where: { id: expenseId, groupId },
    });
    if (!expense) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }

    await prisma.expense.delete({ where: { id: expenseId } });

    return NextResponse.json({ message: "Expense deleted successfully" });
  } catch (error) {
    console.error("Delete expense error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
