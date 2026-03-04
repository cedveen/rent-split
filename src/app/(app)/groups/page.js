"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { formatCurrency } from "@/lib/utils";
import { Users, Plus, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import { startProgress, stopProgress } from "@/lib/progress";

export default function GroupsPage() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    startProgress();
    fetch("/api/groups")
      .then((r) => r.json())
      .then((d) => setGroups(d.groups || []))
      .catch(() => toast.error("Failed to load groups"))
      .finally(() => { setLoading(false); stopProgress(); });
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 bg-slate-200 rounded w-1/4" />
        {[1,2,3].map(i => <div key={i} className="h-20 bg-slate-200 rounded-2xl" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Groups</h1>
          <p className="text-slate-500 mt-1">{groups.length} group{groups.length !== 1 ? "s" : ""}</p>
        </div>
        <Link href="/groups/create">
          <Button>
            <Plus size={16} />
            New Group
          </Button>
        </Link>
      </div>

      {groups.length === 0 ? (
        <Card className="p-12 text-center">
          <Users size={48} className="mx-auto text-slate-300 mb-4" />
          <h3 className="text-lg font-semibold text-slate-700 mb-2">No groups yet</h3>
          <p className="text-slate-500 mb-6">Create a group to start tracking shared expenses</p>
          <Link href="/groups/create">
            <Button>Create your first group</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map((g) => (
            <Link key={g.id} href={`/groups/${g.id}`}>
              <Card className="p-5 hover:border-emerald-200 hover:shadow-md transition-all cursor-pointer h-full">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center">
                    <span className="text-white font-bold text-lg">{g.groupName.charAt(0).toUpperCase()}</span>
                  </div>
                  <Badge variant={g.myRole === "ADMIN" ? "success" : "default"}>
                    {g.myRole === "ADMIN" ? "Admin" : "Member"}
                  </Badge>
                </div>
                <h3 className="font-semibold text-slate-900 mb-1">{g.groupName}</h3>
                {g.description && <p className="text-xs text-slate-500 mb-3 line-clamp-2">{g.description}</p>}
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Users size={12} />
                    {g.members?.length} member{g.members?.length !== 1 ? "s" : ""}
                  </span>
                  <span>{g._count?.expenses || 0} expenses</span>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-400">View details</span>
                  <ArrowRight size={14} className="text-emerald-600" />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
