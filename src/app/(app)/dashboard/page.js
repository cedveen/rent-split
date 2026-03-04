"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { TrendingUp, TrendingDown, Wallet, Users, ArrowRight, Bell } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";
import { startProgress, stopProgress } from "@/lib/progress";

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    startProgress();
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => toast.error("Failed to load dashboard"))
      .finally(() => { setLoading(false); stopProgress(); });
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-slate-200 rounded w-1/3" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1,2,3].map(i => <div key={i} className="h-28 bg-slate-200 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  const netPositive = data?.netBalance >= 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome back, {user?.name?.split(" ")[0]} 👋
        </h1>
        <p className="text-slate-500 mt-1">Here&apos;s your expense summary</p>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-500">You Are Owed</span>
            <div className="w-9 h-9 bg-emerald-100 rounded-xl flex items-center justify-center">
              <TrendingUp size={18} className="text-emerald-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-emerald-600">{formatCurrency(data?.totalOwed || 0)}</p>
          <p className="text-xs text-slate-400 mt-1">Others owe you this</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-500">You Owe</span>
            <div className="w-9 h-9 bg-red-100 rounded-xl flex items-center justify-center">
              <TrendingDown size={18} className="text-red-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-red-600">{formatCurrency(data?.totalOwes || 0)}</p>
          <p className="text-xs text-slate-400 mt-1">You owe others this</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-500">Net Balance</span>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${netPositive ? "bg-emerald-100" : "bg-red-100"}`}>
              <Wallet size={18} className={netPositive ? "text-emerald-600" : "text-red-600"} />
            </div>
          </div>
          <p className={`text-2xl font-bold ${netPositive ? "text-emerald-600" : "text-red-600"}`}>
            {formatCurrency(Math.abs(data?.netBalance || 0))}
          </p>
          <p className="text-xs text-slate-400 mt-1">{netPositive ? "You are in profit" : "You are in debt"}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Group Summaries */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">My Groups</h2>
            <Link href="/groups" className="text-sm text-emerald-600 hover:underline flex items-center gap-1">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {data?.groupSummaries?.length === 0 ? (
            <Card className="p-8 text-center">
              <Users size={40} className="mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500 mb-4">No groups yet</p>
              <Link href="/groups/create" className="text-emerald-600 font-medium hover:underline">
                Create your first group
              </Link>
            </Card>
          ) : (
            data?.groupSummaries?.map((g) => (
              <Link key={g.groupId} href={`/groups/${g.groupId}`}>
                <Card className="p-4 hover:border-emerald-200 hover:shadow-md transition-all cursor-pointer">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                        <span className="text-emerald-700 font-bold text-sm">
                          {g.groupName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">{g.groupName}</p>
                        <p className="text-xs text-slate-500">{g.memberCount} members · {g.expenseCount} expenses</p>
                      </div>
                    </div>
                    <div className="text-right">
                      {g.netBalance !== 0 ? (
                        <>
                          <p className={`text-sm font-semibold ${g.netBalance > 0 ? "text-emerald-600" : "text-red-600"}`}>
                            {g.netBalance > 0 ? "+" : ""}{formatCurrency(Math.abs(g.netBalance))}
                          </p>
                          <p className="text-xs text-slate-400">{g.netBalance > 0 ? "you are owed" : "you owe"}</p>
                        </>
                      ) : (
                        <Badge variant="success">Settled</Badge>
                      )}
                    </div>
                  </div>
                </Card>
              </Link>
            ))
          )}
        </div>

        {/* Recent Transactions + Notifications */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">Recent Activity</h2>
          <Card className="divide-y divide-slate-100">
            {data?.recentTransactions?.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-sm">No transactions yet</div>
            ) : (
              data?.recentTransactions?.slice(0, 6).map((t) => (
                <div key={t.id} className="p-3 flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${t.type === "expense" ? "bg-blue-100" : "bg-emerald-100"}`}>
                    {t.type === "expense" ? (
                      <span className="text-blue-600 text-xs font-bold">₹</span>
                    ) : (
                      <span className="text-emerald-600 text-xs font-bold">✓</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {t.type === "expense" ? t.title : `Settlement`}
                    </p>
                    <p className="text-xs text-slate-500">{t.group?.groupName} · {formatDate(t.date)}</p>
                  </div>
                  <span className="text-sm font-medium text-slate-700 flex-shrink-0">
                    {formatCurrency(t.amount)}
                  </span>
                </div>
              ))
            )}
          </Card>

          {/* Notifications */}
          {data?.notifications?.length > 0 && (
            <>
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Bell size={18} />
                Notifications
                <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">{data.notifications.length}</span>
              </h2>
              <Card className="divide-y divide-slate-100">
                {data.notifications.slice(0, 5).map((n) => (
                  <div key={n.id} className="p-3">
                    <p className="text-sm text-slate-700">{n.message}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatDate(n.createdAt)}</p>
                  </div>
                ))}
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
