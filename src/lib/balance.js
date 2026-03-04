/**
 * Calculate net balance for each member.
 *
 * Returns { userId: netBalance } where:
 *   positive = user is owed money (paid more than their share)
 *   negative = user owes money (paid less than their share)
 *
 * For each expense:
 *   Credit the payer the full amount, then debit every participant their share.
 *   Example: Pankaj pays ₹5000, split equally (₹2500 each):
 *     balance[Pankaj] += 5000 - 2500 = +2500  (is owed ₹2500)
 *     balance[Ram]    +=    0 - 2500 = -2500  (owes ₹2500)
 */
export function calculateBalances(expenses, settlements, members) {
  const balance = {};
  for (const m of members) balance[m] = 0;

  for (const expense of expenses) {
    const total = Number(expense.totalAmount);
    // Credit the payer
    balance[expense.paidBy] = (balance[expense.paidBy] || 0) + total;
    // Debit every participant their share
    for (const share of expense.shares) {
      balance[share.userId] = (balance[share.userId] || 0) - Number(share.shareAmount);
    }
  }

  for (const settlement of settlements) {
    const amount = Number(settlement.amount);
    // paidBy gave money → their net goes up (debt cleared)
    balance[settlement.paidBy] = (balance[settlement.paidBy] || 0) + amount;
    // paidTo received money → their net goes down (credit cleared)
    balance[settlement.paidTo] = (balance[settlement.paidTo] || 0) - amount;
  }

  return balance;
}

/**
 * Simplify debts using greedy algorithm.
 * @param {Object} balances - flat { userId: netBalance } from calculateBalances
 * @param {string[]} members - array of userIds
 * Returns array of { from, to, amount } — who should pay whom.
 */
export function simplifyDebts(balances, members) {
  const creditors = []; // balance > 0: owed money
  const debtors = [];   // balance < 0: owe money

  for (const userId of members) {
    const bal = balances[userId] || 0;
    if (bal > 0.01) creditors.push({ userId, amount: bal });
    else if (bal < -0.01) debtors.push({ userId, amount: -bal });
  }

  const transactions = [];
  let i = 0, j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const amount = Math.min(debtor.amount, creditor.amount);

    if (amount > 0.01) {
      transactions.push({
        from: debtor.userId,
        to: creditor.userId,
        amount: Math.round(amount * 100) / 100,
      });
    }

    debtor.amount -= amount;
    creditor.amount -= amount;

    if (debtor.amount < 0.01) i++;
    if (creditor.amount < 0.01) j++;
  }

  return transactions;
}

/**
 * Get balance summary for a specific user.
 * @param {string} userId
 * @param {Object} balances - flat { userId: netBalance } from calculateBalances
 */
export function getUserBalance(userId, balances) {
  const net = balances[userId] || 0;
  return {
    totalOwed: net > 0 ? Math.round(net * 100) / 100 : 0,
    totalOwes: net < 0 ? Math.round(-net * 100) / 100 : 0,
    netBalance: Math.round(net * 100) / 100,
  };
}
