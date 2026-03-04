"use client";
import { useState } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { useForm } from "react-hook-form";
import { useAuth } from "@/context/AuthContext";
import toast from "react-hot-toast";
import { startProgress, stopProgress } from "@/lib/progress";

export default function SettlementModal({ isOpen, onClose, groupId, members, suggestedTo, suggestedAmount, onSuccess }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: {
      paidTo: suggestedTo || "",
      amount: suggestedAmount || "",
      date: new Date().toISOString().split("T")[0],
    },
  });

  const otherMembers = members?.filter((m) => m.user.id !== user?.id) || [];

  const onSubmit = async (data) => {
    setLoading(true);
    startProgress();
    try {
      const res = await fetch("/api/settle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId,
          paidTo: data.paidTo,
          amount: Number(data.amount),
          date: data.date,
          note: data.note,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      toast.success("Payment recorded successfully!");
      reset();
      onSuccess?.();
      onClose();
    } catch (err) {
      stopProgress();
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Settle Up">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1">
          <label className="block text-sm font-medium text-slate-700">Paid To *</label>
          <select
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            {...register("paidTo", { required: "Recipient is required" })}
          >
            <option value="">Select person</option>
            {otherMembers.map((m) => (
              <option key={m.user.id} value={m.user.id}>{m.user.name}</option>
            ))}
          </select>
          {errors.paidTo && <p className="text-xs text-red-600">{errors.paidTo.message}</p>}
        </div>

        <Input
          label="Amount (₹) *"
          type="number"
          step="0.01"
          min="0.01"
          placeholder="0.00"
          error={errors.amount?.message}
          {...register("amount", {
            required: "Amount is required",
            min: { value: 0.01, message: "Amount must be positive" },
          })}
        />

        <Input label="Date" type="date" {...register("date")} />

        <div className="space-y-1">
          <label className="block text-sm font-medium text-slate-700">Note (optional)</label>
          <textarea
            rows={2}
            placeholder="Payment note..."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
            {...register("note")}
          />
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button type="submit" loading={loading} className="flex-1">Record Payment</Button>
        </div>
      </form>
    </Modal>
  );
}
