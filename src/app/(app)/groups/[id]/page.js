"use client";
import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import AddExpenseModal from "@/components/AddExpenseModal";
import SettlementModal from "@/components/SettlementModal";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Plus, Users, ArrowLeft, Trash2, UserMinus, UserPlus,
  Settings, RefreshCw, ReceiptText, CheckCircle2, Copy
} from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import { startProgress, stopProgress } from "@/lib/progress";

export default function GroupDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const router = useRouter();

  const [group, setGroup] = useState(null);
  const [myRole, setMyRole] = useState("MEMBER");
  const [expenses, setExpenses] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [balances, setBalances] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("expenses");

  const [expenseModal, setExpenseModal] = useState(false);
  const [settleModal, setSettleModal] = useState(false);
  const [settleDefaults, setSettleDefaults] = useState({});
  const [addMemberModal, setAddMemberModal] = useState(false);
  const [addMemberEmail, setAddMemberEmail] = useState("");
  const [addMemberLoading, setAddMemberLoading] = useState(false);
  const [inviteModal, setInviteModal] = useState(false);
  const [inviteLink, setInviteLink] = useState("");

  const fetchData = useCallback(async () => {
    startProgress();
    try {
      const [groupRes, expensesRes, settlementsRes, balancesRes] = await Promise.all([
        fetch(`/api/groups/${id}`),
        fetch(`/api/expenses/${id}`),
        fetch(`/api/settle?groupId=${id}`),
        fetch(`/api/groups/${id}/balances`),
      ]);

      if (!groupRes.ok) { router.push("/groups"); return; }

      const [groupData, expensesData, settlementsData, balancesData] = await Promise.all([
        groupRes.json(), expensesRes.json(), settlementsRes.json(), balancesRes.json(),
      ]);

      setGroup(groupData.group);
      setMyRole(groupData.myRole);
      setExpenses(expensesData.expenses || []);
      setSettlements(settlementsData.settlements || []);
      setBalances(balancesData);
    } catch {
      toast.error("Failed to load group data");
    } finally {
      setLoading(false);
      stopProgress();
    }
  }, [id, router]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleDeleteExpense = async (expenseId) => {
    if (!confirm("Delete this expense?")) return;
    startProgress();
    try {
      const res = await fetch(`/api/expenses/${id}?expenseId=${expenseId}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Expense deleted");
      fetchData();
    } catch (err) { stopProgress(); toast.error(err.message); }
  };

  const handleRemoveMember = async (userId) => {
    if (!confirm("Remove this member?")) return;
    startProgress();
    try {
      const res = await fetch(`/api/groups/${id}/members`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Member removed");
      fetchData();
    } catch (err) { stopProgress(); toast.error(err.message); }
  };

  const handleAddMember = async () => {
    if (!addMemberEmail) return;
    setAddMemberLoading(true);
    startProgress();
    try {
      const res = await fetch(`/api/groups/${id}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: addMemberEmail }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Member added successfully!");
      setAddMemberEmail("");
      setAddMemberModal(false);
      fetchData();
    } catch (err) { stopProgress(); toast.error(err.message); }
    finally { setAddMemberLoading(false); }
  };

  const handleGenerateInvite = async () => {
    startProgress();
    try {
      const res = await fetch(`/api/groups/${id}/invite`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setInviteLink(data.inviteUrl);
      setInviteModal(true);
    } catch (err) { toast.error(err.message); }
    finally { stopProgress(); }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-10 bg-slate-200 rounded w-1/3" />
        <div className="h-32 bg-slate-200 rounded-2xl" />
        <div className="h-64 bg-slate-200 rounded-2xl" />
      </div>
    );
  }

  if (!group) return null;

  const myBalance = balances?.memberBalances?.find((b) => b.user.id === user?.id);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Link href="/groups" className="p-2 rounded-lg hover:bg-slate-200 transition-colors">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{group.groupName}</h1>
            {group.description && <p className="text-slate-500 text-sm mt-0.5">{group.description}</p>}
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {myRole === "ADMIN" && (
            <>
              <Button variant="outline" size="sm" onClick={() => setAddMemberModal(true)}>
                <UserPlus size={14} /> Add Member
              </Button>
              <Button variant="outline" size="sm" onClick={handleGenerateInvite}>
                <Copy size={14} /> Invite Link
              </Button>
            </>
          )}
          <Button variant="outline" size="sm" onClick={() => { setSettleDefaults({}); setSettleModal(true); }}>
            <CheckCircle2 size={14} /> Settle Up
          </Button>
          <Button size="sm" onClick={() => setExpenseModal(true)}>
            <Plus size={14} /> Add Expense
          </Button>
        </div>
      </div>

      {/* Balance Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500 mb-1">You are owed</p>
          <p className="text-xl font-bold text-emerald-600">{formatCurrency(myBalance?.totalOwed || 0)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 mb-1">You owe</p>
          <p className="text-xl font-bold text-red-600">{formatCurrency(myBalance?.totalOwes || 0)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 mb-1">Net Balance</p>
          <p className={`text-xl font-bold ${(myBalance?.netBalance || 0) >= 0 ? "text-emerald-600" : "text-red-600"}`}>
            {formatCurrency(Math.abs(myBalance?.netBalance || 0))}
          </p>
        </Card>
      </div>

      {/* Simplified Debts */}
      {balances?.simplifiedDebts?.length > 0 && (
        <Card className="p-4">
          <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
            <RefreshCw size={14} /> Suggested Settlements
          </h3>
          <div className="space-y-2">
            {balances.simplifiedDebts.map((d, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium text-red-600">{d.fromUser?.name}</span>
                  <span className="text-slate-400">owes</span>
                  <span className="font-medium text-emerald-600">{d.toUser?.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">{formatCurrency(d.amount)}</span>
                  {d.fromUser?.id === user?.id && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSettleDefaults({ paidTo: d.toUser.id, amount: d.amount });
                        setSettleModal(true);
                      }}
                    >
                      Pay
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {["expenses", "settlements", "members"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
              activeTab === tab ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Expenses Tab */}
      {activeTab === "expenses" && (
        <div className="space-y-3">
          {expenses.length === 0 ? (
            <Card className="p-10 text-center">
              <ReceiptText size={40} className="mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500 mb-4">No expenses yet</p>
              <Button onClick={() => setExpenseModal(true)}>Add First Expense</Button>
            </Card>
          ) : (
            expenses.map((exp) => {
              const myShare = exp.shares?.find((s) => s.user.id === user?.id);
              return (
                <Card key={exp.id} className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                        <span className="text-blue-600 text-sm font-bold">₹</span>
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">{exp.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Paid by <span className="font-medium">{exp.payer.name}</span> · {formatDate(exp.date)}
                        </p>
                        {exp.description && <p className="text-xs text-slate-400 mt-1">{exp.description}</p>}
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="info">{exp.splitType.toLowerCase()}</Badge>
                          {exp.isRecurring && <Badge variant="warning">recurring</Badge>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="text-right">
                        <p className="font-semibold text-slate-900">{formatCurrency(Number(exp.totalAmount))}</p>
                        {myShare && (
                          <p className="text-xs text-slate-500 mt-0.5">
                            Your share: <span className={exp.paidBy === user?.id ? "text-emerald-600" : "text-red-600"}>
                              {formatCurrency(Number(myShare.shareAmount))}
                            </span>
                          </p>
                        )}
                      </div>
                      {myRole === "ADMIN" && (
                        <button
                          onClick={() => handleDeleteExpense(exp.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Settlements Tab */}
      {activeTab === "settlements" && (
        <div className="space-y-3">
          {settlements.length === 0 ? (
            <Card className="p-10 text-center">
              <CheckCircle2 size={40} className="mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500 mb-4">No settlements yet</p>
              <Button variant="outline" onClick={() => setSettleModal(true)}>Record a payment</Button>
            </Card>
          ) : (
            settlements.map((s) => (
              <Card key={s.id} className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                      <CheckCircle2 size={18} className="text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        <span className="text-slate-700">{s.payer.name}</span>
                        <span className="text-slate-400 mx-1.5">paid</span>
                        <span className="text-slate-700">{s.receiver.name}</span>
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">{formatDate(s.date)}</p>
                      {s.note && <p className="text-xs text-slate-400">{s.note}</p>}
                    </div>
                  </div>
                  <p className="font-semibold text-emerald-600">{formatCurrency(Number(s.amount))}</p>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Members Tab */}
      {activeTab === "members" && (
        <div className="space-y-3">
          {group.members?.map((m) => {
            const memberBalance = balances?.memberBalances?.find((b) => b.user.id === m.user.id);
            return (
              <Card key={m.userId} className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                      <span className="text-emerald-700 font-bold text-sm">
                        {m.user.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">{m.user.name}</p>
                      <p className="text-xs text-slate-500">{m.user.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={m.role === "ADMIN" ? "success" : "default"}>{m.role}</Badge>
                    {memberBalance && (
                      <div className="text-right text-xs">
                        <p className={memberBalance.netBalance >= 0 ? "text-emerald-600 font-medium" : "text-red-600 font-medium"}>
                          {memberBalance.netBalance >= 0 ? "+" : ""}{formatCurrency(memberBalance.netBalance)}
                        </p>
                      </div>
                    )}
                    {myRole === "ADMIN" && m.user.id !== user?.id && (
                      <button
                        onClick={() => handleRemoveMember(m.user.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <UserMinus size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <AddExpenseModal
        isOpen={expenseModal}
        onClose={() => setExpenseModal(false)}
        groupId={id}
        members={group.members}
        onSuccess={fetchData}
      />
      <SettlementModal
        isOpen={settleModal}
        onClose={() => setSettleModal(false)}
        groupId={id}
        members={group.members}
        suggestedTo={settleDefaults.paidTo}
        suggestedAmount={settleDefaults.amount}
        onSuccess={fetchData}
      />

      {/* Add Member Modal */}
      <Modal isOpen={addMemberModal} onClose={() => setAddMemberModal(false)} title="Add Member">
        <div className="space-y-4">
          <Input
            label="Member's Email"
            type="email"
            placeholder="friend@email.com"
            value={addMemberEmail}
            onChange={(e) => setAddMemberEmail(e.target.value)}
          />
          <p className="text-xs text-slate-400">The user must already have a RentSplit account.</p>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setAddMemberModal(false)} className="flex-1">Cancel</Button>
            <Button loading={addMemberLoading} onClick={handleAddMember} className="flex-1">Add Member</Button>
          </div>
        </div>
      </Modal>

      {/* Invite Link Modal */}
      <Modal isOpen={inviteModal} onClose={() => setInviteModal(false)} title="Invite Link">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">Share this link to invite someone to your group (valid for 7 days):</p>
          <div className="flex gap-2">
            <input
              readOnly
              value={inviteLink}
              className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700"
            />
            <Button
              variant="outline"
              onClick={() => { navigator.clipboard.writeText(inviteLink); toast.success("Link copied!"); }}
            >
              <Copy size={14} />
            </Button>
          </div>
          <Button onClick={() => setInviteModal(false)} className="w-full">Done</Button>
        </div>
      </Modal>
    </div>
  );
}
