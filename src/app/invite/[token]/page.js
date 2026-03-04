"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Button from "@/components/ui/Button";
import { SplitSquareVertical, CheckCircle2, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

export default function InvitePage() {
  const { token } = useParams();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [status, setStatus] = useState("idle"); // idle | success | error
  const [message, setMessage] = useState("");
  const [joining, setJoining] = useState(false);

  // Auto-join if already logged in
  const joinGroup = async () => {
    if (!user) {
      router.push(`/login?redirect=/invite/${token}`);
      return;
    }
    setJoining(true);
    try {
      const res = await fetch(`/api/groups/invite/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStatus("success");
      setMessage(`You've joined "${data.group?.groupName}"!`);
      setTimeout(() => router.push(`/groups/${data.group?.id}`), 2000);
    } catch (err) {
      setStatus("error");
      setMessage(err.message);
    } finally {
      setJoining(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-sm w-full text-center">
        <div className="w-14 h-14 bg-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <SplitSquareVertical size={28} className="text-white" />
        </div>

        {status === "idle" && (
          <>
            <h1 className="text-xl font-bold text-slate-900 mb-2">You&apos;ve been invited!</h1>
            <p className="text-slate-500 text-sm mb-6">Someone invited you to join their RentSplit group.</p>
            {user ? (
              <Button onClick={joinGroup} loading={joining} className="w-full">
                Join Group
              </Button>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-400">You need an account to join</p>
                <Link href={`/register?redirect=/invite/${token}`}>
                  <Button className="w-full">Create Account & Join</Button>
                </Link>
                <Link href={`/login?redirect=/invite/${token}`}>
                  <Button variant="outline" className="w-full">Sign In & Join</Button>
                </Link>
              </div>
            )}
          </>
        )}

        {status === "success" && (
          <>
            <CheckCircle2 size={48} className="mx-auto text-emerald-500 mb-3" />
            <h2 className="text-lg font-bold text-slate-900 mb-2">Joined Successfully!</h2>
            <p className="text-slate-500 text-sm">{message}</p>
            <p className="text-xs text-slate-400 mt-2">Redirecting...</p>
          </>
        )}

        {status === "error" && (
          <>
            <XCircle size={48} className="mx-auto text-red-400 mb-3" />
            <h2 className="text-lg font-bold text-slate-900 mb-2">Invite Error</h2>
            <p className="text-slate-500 text-sm mb-4">{message}</p>
            <Link href="/dashboard">
              <Button variant="outline" className="w-full">Go to Dashboard</Button>
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
