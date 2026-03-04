import { cn } from "@/lib/utils";
import { forwardRef } from "react";

const Input = forwardRef(({ label, error, className, ...props }, ref) => {
  return (
    <div className="space-y-1">
      {label && <label className="block text-sm font-medium text-slate-700">{label}</label>}
      <input
        ref={ref}
        {...props}
        className={cn(
          "w-full px-3 py-2 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent",
          error ? "border-red-300 bg-red-50" : "border-slate-300 bg-white hover:border-slate-400",
          className
        )}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
});

Input.displayName = "Input";
export default Input;
