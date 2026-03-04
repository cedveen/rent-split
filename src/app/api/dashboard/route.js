import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticate } from "@/lib/auth";
import { calculateBalances, getUserBalance } from "@/lib/balance";

// GET /api/dashboard - get dashboard summary for current user
export async function GET(request) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  try {
    const userId = auth.user.userId;

    // Get all groups the user belongs to
    const memberships = await prisma.groupMember.findMany({
      where: { userId },
      include: {
        group: {
          include: {
            members: { select: { userId: true } },
          },
        },
      },
    });

    let totalOwed = 0;
    let totalOwes = 0;
    const groupSummaries = [];

    for (const m of memberships) {
      const group = m.group;
      const memberIds = group.members.map((gm) => gm.userId);

      const [expenses, settlements] = await Promise.all([
        prisma.expense.findMany({
          where: { groupId: group.id },
          include: { shares: true },
        }),
        prisma.settlement.findMany({ where: { groupId: group.id } }),
      ]);

      const balances = calculateBalances(expenses, settlements, memberIds);
      const userBalance = getUserBalance(userId, balances);

      totalOwed += userBalance.totalOwed;
      totalOwes += userBalance.totalOwes;

      groupSummaries.push({
        groupId: group.id,
        groupName: group.groupName,
        role: m.role,
        memberCount: memberIds.length,
        expenseCount: expenses.length,
        ...userBalance,
      });
    }

    // Recent transactions (expenses + settlements)
    const recentExpenses = await prisma.expense.findMany({
      where: {
        groupId: { in: memberships.map((m) => m.groupId) },
      },
      include: {
        payer: { select: { id: true, name: true } },
        group: { select: { id: true, groupName: true } },
        shares: {
          where: { userId },
          select: { shareAmount: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    const recentSettlements = await prisma.settlement.findMany({
      where: {
        groupId: { in: memberships.map((m) => m.groupId) },
        OR: [{ paidBy: userId }, { paidTo: userId }],
      },
      include: {
        payer: { select: { id: true, name: true } },
        receiver: { select: { id: true, name: true } },
        group: { select: { id: true, groupName: true } },
      },
      orderBy: { date: "desc" },
      take: 5,
    });

    // Merge and sort recent transactions
    const recentTransactions = [
      ...recentExpenses.map((e) => ({
        type: "expense",
        id: e.id,
        title: e.title,
        amount: Number(e.totalAmount),
        myShare: e.shares[0] ? Number(e.shares[0].shareAmount) : 0,
        payer: e.payer,
        group: e.group,
        date: e.date,
        isMyExpense: e.paidBy === userId,
      })),
      ...recentSettlements.map((s) => ({
        type: "settlement",
        id: s.id,
        amount: Number(s.amount),
        payer: s.payer,
        receiver: s.receiver,
        group: s.group,
        date: s.date,
        isMyPayment: s.paidBy === userId,
      })),
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 10);

    // Notifications
    const notifications = await prisma.notification.findMany({
      where: { userId, isRead: false },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    return NextResponse.json({
      totalOwed: Math.round(totalOwed * 100) / 100,
      totalOwes: Math.round(totalOwes * 100) / 100,
      netBalance: Math.round((totalOwed - totalOwes) * 100) / 100,
      groupSummaries,
      recentTransactions,
      notifications,
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
