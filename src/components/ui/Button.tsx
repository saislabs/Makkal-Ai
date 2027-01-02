import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-normal sm:whitespace-nowrap text-center rounded-xl text-sm sm:text-[15px] font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0066CC]/20 disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#0066CC] text-white hover:bg-[#0052A3] shadow-sm active:translate-y-px",
        secondary:
          "bg-[#07152D] text-white hover:bg-[#0F2A56] shadow-sm active:translate-y-px",
        destructive:
          "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 active:translate-y-px",
        outline:
          "border border-[#0066CC]/70 bg-white hover:bg-[#EAF3FF]/60 text-[#0066CC]",
        ghost:
          "hover:bg-slate-100 text-slate-700",
        accent:
          "bg-[#FFB800] text-[#07152D] font-extrabold hover:bg-amber-400 shadow-sm",
        success:
          "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm",
        subtle:
          "bg-[#EAF3FF] text-[#0066CC] hover:bg-blue-100 font-bold",
      },
      size: {
        default: "min-h-[48px] px-5 py-2.5",
        sm: "min-h-[38px] rounded-lg px-3.5 text-xs",
        lg: "min-h-[52px] rounded-xl px-6 text-base font-bold",
        icon: "h-11 w-11 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
