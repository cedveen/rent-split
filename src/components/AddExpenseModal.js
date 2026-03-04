"use client";
import { useState, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { formatCurrency } from "@/lib/utils";
import { startProgress, stopProgress } from "@/lib/progress";

export default function AddExpenseModal({ isOpen, onClose, groupId, members, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [splitType, setSplitType] = useState("EQUAL");
  const [selectedParticipants, setSelectedParticipants] = useState([]);
  const [customSplits, setCustomSplits] = useState({});
  const [isRecurring, setIsRecurring] = useState(false);
  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm({
    defaultValues: { date: new Date().toISOString().split("T")[0] },
  });

  const totalAmount = watch("totalAmount");

  useEffect(() => {
    if (isOpen && members) {
      setSelectedParticipants(members.map((m) => m.user.id));
    }
    if (!isOpen) {
      reset({ date: new Date().toISOString().split("T")[0] });
      setSplitType("EQUAL");
      setCustomSplits({});
      setIsRecurring(false);
    }
  }, [isOpen, members, reset]);

  const toggleParticipant = (userId) => {
    setSelectedParticipants((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const onSubmit = async (data) => {
    if (selectedParticipants.length === 0) {
      toast.error("Select at least one participant");
      return;
    }

    // Validate custom splits
    if (splitType === "CUSTOM") {
      const total = selectedParticipants.reduce((sum, uid) => sum + (Number(customSplits[uid]) || 0), 0);
      if (Math.abs(total - Number(data.totalAmount)) > 0.01) {
        toast.error(`Custom split total (${formatCurrency(total)}) must match expense total (${formatCurrency(data.totalAmount)})`);
        return;
      }
    }
    if (splitType === "PERCENTAGE") {
      const total = selectedParticipants.reduce((sum, uid) => sum + (Number(customSplits[uid]) || 0), 0);
      if (Math.abs(total - 100) > 0.01) {
        toast.error(`Percentages must sum to 100% (got ${total}%)`);
        return;
      }
    }

    setLoading(true);
    startProgress();
    try {
      const payload = {
        groupId,
        title: data.title,
        description: data.description,
        totalAmount: Number(data.totalAmount),
        paidBy: data.paidBy,
        splitType,
        participants: selectedParticipants,
        splits: (splitType !== "EQUAL") ? customSplits : null,
        date: data.date,
        isRecurring,
        frequency: isRecurring ? data.frequency : null,
        startDate: isRecurring ? data.startDate : null,
        endDate: isRecurring ? data.endDate : null,
      };

      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      toast.success("Expense added successfully!");
      onSuccess?.();
      onClose();
    } catch (err) {
      stopProgress();
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const equalShare = selectedParticipants.length > 0 && totalAmount
    ? (Number(totalAmount) / selectedParticipants.length).toFixed(2)
    : 0;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Expense" size="lg">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <Input
              label="Expense Title *"
              placeholder="e.g., March Rent, Groceries"
              error={errors.title?.message}
              {...register("title", { required: "Title is required" })}
            />
          </div>
          <Input
            label="Total Amount (₹) *"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            error={errors.totalAmount?.message}
            {...register("totalAmount", {
              required: "Amount is required",
              min: { value: 0.01, message: "Amount must be positive" },
            })}
          />
          <div className="space-y-1">
            <label className="block text-sm font-medium text-slate-700">Paid By *</label>
            <select
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              {...register("paidBy", { required: true })}
            >
              {members?.map((m) => (
                <option key={m.user.id} value={m.user.id}>{m.user.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium text-slate-700">Description (optional)</label>
          <textarea
            rows={2}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
            {...register("description")}
          />
        </div>

        {/* Split Type */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">Split Type</label>
          <div className="flex gap-2">
            {["EQUAL", "CUSTOM", "PERCENTAGE"].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSplitType(type)}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-colors ${
                  splitType === type
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {type.charAt(0) + type.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Participants */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">Participants</label>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {members?.map((m) => (
              <div key={m.user.id} className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id={`p-${m.user.id}`}
                  checked={selectedParticipants.includes(m.user.id)}
                  onChange={() => toggleParticipant(m.user.id)}
                  className="w-4 h-4 accent-emerald-600"
                />
                <label htmlFor={`p-${m.user.id}`} className="flex-1 text-sm text-slate-700 cursor-pointer">
                  {m.user.name}
                </label>
                {splitType === "EQUAL" && selectedParticipants.includes(m.user.id) && (
                  <span className="text-xs text-slate-400">{formatCurrency(equalShare)}</span>
                )}
                {(splitType === "CUSTOM" || splitType === "PERCENTAGE") && selectedParticipants.includes(m.user.id) && (
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={splitType === "PERCENTAGE" ? "%" : "₹"}
                    value={customSplits[m.user.id] || ""}
                    onChange={(e) => setCustomSplits((prev) => ({ ...prev, [m.user.id]: e.target.value }))}
                    className="w-24 px-2 py-1 rounded border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <Input
          label="Date"
          type="date"
          {...register("date")}
        />

        {/* Recurring */}
        <div className="space-y-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="w-4 h-4 accent-emerald-600"
            />
            <span className="text-sm font-medium text-slate-700">Recurring expense</span>
          </label>

          {isRecurring && (
            <div className="grid grid-cols-3 gap-3 pl-6">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-500">Frequency</label>
                <select
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  {...register("frequency")}
                >
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-500">Start Date</label>
                <input type="date" className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" {...register("startDate")} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-500">End Date</label>
                <input type="date" className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" {...register("endDate")} />
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button type="submit" loading={loading} className="flex-1">Add Expense</Button>
        </div>
      </form>
    </Modal>
  );
}
