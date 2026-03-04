import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticate } from "@/lib/auth";

// POST /api/settle - record a settlement
export async function POST(request) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const { groupId, paidTo, amount, date, note } = body;

    if (!groupId || !paidTo || !amount) {
      return NextResponse.json({ error: "groupId, paidTo and amount are required" }, { status: 400 });
    }

    if (Number(amount) <= 0) {
      return NextResponse.json({ error: "Amount must be greater than 0" }, { status: 400 });
    }

    if (paidTo === auth.user.userId) {
      return NextResponse.json({ error: "Cannot settle with yourself" }, { status: 400 });
    }

    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: auth.user.userId } },
    });
    if (!membership) {
      return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });
    }

    const payeeMembership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: paidTo } },
    });
    if (!payeeMembership) {
      return NextResponse.json({ error: "Recipient is not a member of this group" }, { status: 400 });
    }

    const settlement = await prisma.settlement.create({
      data: {
        groupId,
        paidBy: auth.user.userId,
        paidTo,
        amount: Number(amount),
        date: date ? new Date(date) : new Date(),
        note: note?.trim() || null,
      },
      include: {
        payer: { select: { id: true, name: true, email: true } },
        receiver: { select: { id: true, name: true, email: true } },
      },
    });

    await prisma.notification.create({
      data: {
        userId: paidTo,
        message: `${settlement.payer.name} settled ₹${amount} with you`,
        type: "PAYMENT_SETTLED",
      },
    });

    return NextResponse.json({ settlement }, { status: 201 });
  } catch (error) {
    console.error("Settle error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// GET /api/settle?groupId=xxx - list settlements for a group
export async function GET(request) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const groupId = searchParams.get("groupId");
  const month = searchParams.get("month");

  if (!groupId) {
    return NextResponse.json({ error: "groupId is required" }, { status: 400 });
  }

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

    const settlements = await prisma.settlement.findMany({
      where,
      include: {
        payer: { select: { id: true, name: true, email: true } },
        receiver: { select: { id: true, name: true, email: true } },
      },
      orderBy: { date: "desc" },
    });

    return NextResponse.json({ settlements });
  } catch (error) {
    console.error("Get settlements error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
