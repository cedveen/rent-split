import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticate } from "@/lib/auth";

// POST /api/expenses - create new expense
export async function POST(request) {
  const auth = authenticate(request);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const {
      groupId,
      title,
      description,
      totalAmount,
      paidBy,
      splitType,
      participants,
      splits,
      date,
      isRecurring,
      frequency,
      startDate,
      endDate,
    } = body;

    // Validate required fields
    if (!groupId || !title || !totalAmount || !paidBy || !splitType) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (Number(totalAmount) <= 0) {
      return NextResponse.json({ error: "Amount must be greater than 0" }, { status: 400 });
    }

    if (!participants || participants.length === 0) {
      return NextResponse.json({ error: "At least one participant is required" }, { status: 400 });
    }

    // Verify membership
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: auth.user.userId } },
    });
    if (!membership) {
      return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });
    }

    // Calculate shares
    const total = Number(totalAmount);
    let shareMap = {}; // userId -> amount

    if (splitType === "EQUAL") {
      const share = Math.round((total / participants.length) * 100) / 100;
      const remainder = Math.round((total - share * participants.length) * 100) / 100;
      participants.forEach((uid, i) => {
        shareMap[uid] = i === 0 ? share + remainder : share;
      });
    } else if (splitType === "CUSTOM") {
      if (!splits || Object.keys(splits).length === 0) {
        return NextResponse.json({ error: "Custom splits are required" }, { status: 400 });
      }
      const splitTotal = Object.values(splits).reduce((sum, v) => sum + Number(v), 0);
      if (Math.abs(splitTotal - total) > 0.01) {
        return NextResponse.json(
          { error: `Custom split total (${splitTotal}) doesn't match expense total (${total})` },
          { status: 400 }
        );
      }
      for (const uid of participants) {
        if (!splits[uid] || Number(splits[uid]) < 0) {
          return NextResponse.json({ error: `Invalid split for participant ${uid}` }, { status: 400 });
        }
        shareMap[uid] = Number(splits[uid]);
      }
    } else if (splitType === "PERCENTAGE") {
      if (!splits) {
        return NextResponse.json({ error: "Percentage splits are required" }, { status: 400 });
      }
      const totalPct = Object.values(splits).reduce((sum, v) => sum + Number(v), 0);
      if (Math.abs(totalPct - 100) > 0.01) {
        return NextResponse.json(
          { error: `Percentages must sum to 100 (got ${totalPct})` },
          { status: 400 }
        );
      }
      for (const uid of participants) {
        if (!splits[uid] || Number(splits[uid]) < 0) {
          return NextResponse.json({ error: `Invalid percentage for participant ${uid}` }, { status: 400 });
        }
        shareMap[uid] = Math.round((total * Number(splits[uid])) / 100 * 100) / 100;
      }
    } else {
      return NextResponse.json({ error: "Invalid split type" }, { status: 400 });
    }

    const expense = await prisma.expense.create({
      data: {
        groupId,
        title: title.trim(),
        description: description?.trim() || null,
        totalAmount: total,
        paidBy,
        splitType,
        date: date ? new Date(date) : new Date(),
        isRecurring: isRecurring || false,
        frequency: isRecurring ? frequency : null,
        startDate: isRecurring && startDate ? new Date(startDate) : null,
        endDate: isRecurring && endDate ? new Date(endDate) : null,
        shares: {
          create: Object.entries(shareMap).map(([userId, shareAmount]) => ({
            userId,
            shareAmount,
          })),
        },
      },
      include: {
        payer: { select: { id: true, name: true, email: true } },
        shares: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
    });

    // Notify all participants (except payer)
    const notifPromises = participants
      .filter((uid) => uid !== auth.user.userId)
      .map((uid) =>
        prisma.notification.create({
          data: {
            userId: uid,
            message: `New expense "${title}" of ₹${total} added in your group`,
            type: "EXPENSE_ADDED",
          },
        })
      );
    await Promise.all(notifPromises);

    return NextResponse.json({ expense }, { status: 201 });
  } catch (error) {
    console.error("Create expense error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
