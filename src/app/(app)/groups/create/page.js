"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { startProgress, stopProgress } from "@/lib/progress";

export default function CreateGroupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    startProgress();
    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      toast.success("Group created successfully!");
      router.push(`/groups/${result.group.id}`);
    } catch (err) {
      stopProgress();
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto animate-fade-in">
      <Link href="/groups" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-6">
        <ArrowLeft size={16} />
        Back to groups
      </Link>
      <Card className="p-6">
        <h1 className="text-xl font-bold text-slate-900 mb-6">Create New Group</h1>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Group Name *"
            placeholder="e.g., Flat 404 Expenses"
            error={errors.groupName?.message}
            {...register("groupName", { required: "Group name is required" })}
          />
          <div className="space-y-1">
            <label className="block text-sm font-medium text-slate-700">Description (optional)</label>
            <textarea
              placeholder="A brief description of this group"
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
              {...register("description")}
            />
          </div>
          <Button type="submit" loading={loading} className="w-full" size="lg">
            Create Group
          </Button>
        </form>
      </Card>
    </div>
  );
}
