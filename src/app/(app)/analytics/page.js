"use client";
import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import { formatCurrency } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";
import toast from "react-hot-toast";
import { BarChart3 } from "lucide-react";
import { startProgress, stopProgress } from "@/lib/progress";

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

export default function AnalyticsPage() {
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState("");
  const [expenses, setExpenses] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [balances, setBalances] = useState(null);
  const [loading, setLoading] = useState(false);
  const [month, setMonth] = useState("");

  useEffect(() => {
    startProgress();
    fetch("/api/groups")
      .then((r) => r.json())
      .then((d) => {
        setGroups(d.groups || []);
        if (d.groups?.length > 0) setSelectedGroup(d.groups[0].id);
      })
      .catch(() => toast.error("Failed to load groups"))
      .finally(() => stopProgress());
  }, []);

  useEffect(() => {
    if (!selectedGroup) return;
    setLoading(true);
    startProgress();
    const monthParam = month ? `&month=${month}` : "";
    Promise.all([
      fetch(`/api/expenses/${selectedGroup}?${monthParam}`).then((r) => r.json()),
      fetch(`/api/settle?groupId=${selectedGroup}${monthParam}`).then((r) => r.json()),
      fetch(`/api/groups/${selectedGroup}/balances`).then((r) => r.json()),
    ])
      .then(([exp, set, bal]) => {
        setExpenses(exp.expenses || []);
        setSettlements(set.settlements || []);
        setBalances(bal);
      })
      .catch(() => toast.error("Failed to load analytics"))
      .finally(() => { setLoading(false); stopProgress(); });
  }, [selectedGroup, month]);

  // Monthly expense trend
  const monthlyTrend = expenses.reduce((acc, exp) => {
    const month = new Date(exp.date).toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
    acc[month] = (acc[month] || 0) + Number(exp.totalAmount);
    return acc;
  }, {});
  const trendData = Object.entries(monthlyTrend).map(([month, amount]) => ({ month, amount }));

  // Expense by category (just using title keywords for now)
  const memberSpending = expenses.reduce((acc, exp) => {
    const name = exp.payer?.name || "Unknown";
    acc[name] = (acc[name] || 0) + Number(exp.totalAmount);
    return acc;
  }, {});
  const memberSpendData = Object.entries(memberSpending).map(([name, amount]) => ({ name, amount }));

  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.totalAmount), 0);
  const totalSettlements = settlements.reduce((sum, s) => sum + Number(s.amount), 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 size={24} className="text-emerald-600" />
            Analytics
          </h1>
          <p className="text-slate-500 mt-1">Track your spending patterns</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <select
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id}>{g.groupName}</option>
            ))}
          </select>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 text-center">
          <p className="text-xs text-slate-500 mb-1">Total Expenses</p>
          <p className="text-xl font-bold text-slate-900">{expenses.length}</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-xs text-slate-500 mb-1">Total Amount</p>
          <p className="text-xl font-bold text-slate-900">{formatCurrency(totalExpenses)}</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-xs text-slate-500 mb-1">Settlements</p>
          <p className="text-xl font-bold text-slate-900">{settlements.length}</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-xs text-slate-500 mb-1">Amount Settled</p>
          <p className="text-xl font-bold text-emerald-600">{formatCurrency(totalSettlements)}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trend */}
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Monthly Expense Trend</h3>
          {loading ? (
            <div className="h-48 bg-slate-100 rounded animate-pulse" />
          ) : trendData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No data</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `₹${v}`} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Bar dataKey="amount" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* Spending by Member */}
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Spending by Member</h3>
          {loading ? (
            <div className="h-48 bg-slate-100 rounded animate-pulse" />
          ) : memberSpendData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No data</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={memberSpendData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="amount"
                  nameKey="name"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {memberSpendData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v)} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* Balance Table */}
      {balances?.memberBalances?.length > 0 && (
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Member Balance Summary</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left py-2 font-medium text-slate-500">Member</th>
                  <th className="text-right py-2 font-medium text-slate-500">Is Owed</th>
                  <th className="text-right py-2 font-medium text-slate-500">Owes</th>
                  <th className="text-right py-2 font-medium text-slate-500">Net Balance</th>
                </tr>
              </thead>
              <tbody>
                {balances.memberBalances.map((mb) => (
                  <tr key={mb.user.id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="py-3 font-medium text-slate-900">{mb.user.name}</td>
                    <td className="py-3 text-right text-emerald-600">{formatCurrency(mb.totalOwed)}</td>
                    <td className="py-3 text-right text-red-600">{formatCurrency(mb.totalOwes)}</td>
                    <td className={`py-3 text-right font-semibold ${mb.netBalance >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                      {mb.netBalance >= 0 ? "+" : ""}{formatCurrency(mb.netBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
