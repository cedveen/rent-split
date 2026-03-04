import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticate } from "@/lib/auth";
import { calculateBalances, simplifyDebts, getUserBalance } from "@/lib/balance";

// GET /api/groups/:id/balances - get balance summary for a group
export async function GET(request, { params }) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  const { id } = await params;

  try {
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: id, userId: auth.user.userId } },
    });
    if (!membership) {
      return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });
    }

    const [members, expenses, settlements] = await Promise.all([
      prisma.groupMember.findMany({
        where: { groupId: id },
        include: { user: { select: { id: true, name: true, email: true } } },
      }),
      prisma.expense.findMany({
        where: { groupId: id },
        include: { shares: true },
      }),
      prisma.settlement.findMany({ where: { groupId: id } }),
    ]);

    const memberIds = members.map((m) => m.userId);
    const memberMap = Object.fromEntries(members.map((m) => [m.userId, m.user]));

    const balances = calculateBalances(expenses, settlements, memberIds);
    const simplifiedDebts = simplifyDebts(balances, memberIds);

    const memberBalances = memberIds.map((uid) => ({
      user: memberMap[uid],
      ...getUserBalance(uid, balances),
    }));

    const debtsWithUsers = simplifiedDebts.map((d) => ({
      ...d,
      fromUser: memberMap[d.from],
      toUser: memberMap[d.to],
    }));

    return NextResponse.json({
      memberBalances,
      simplifiedDebts: debtsWithUsers,
      totalExpenses: expenses.length,
      totalSettlements: settlements.length,
    });
  } catch (error) {
    console.error("Get balances error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
