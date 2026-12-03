import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-white hover:bg-primary-light shadow-sm active:translate-y-px",
        secondary:
          "bg-secondary text-white hover:bg-secondary-dark shadow-sm active:translate-y-px",
        destructive:
          "bg-rose-600 text-white hover:bg-rose-700 shadow-sm active:translate-y-px",
        outline:
          "border border-slate-300 bg-white hover:bg-slate-50 text-slate-800",
        ghost:
          "hover:bg-slate-100 text-slate-700",
        accent:
          "bg-accent text-slate-900 font-semibold hover:bg-accent-light shadow-sm",
        success:
          "bg-success text-white hover:bg-success-dark shadow-sm",
        subtle:
          "bg-blue-50 text-primary hover:bg-blue-100 font-semibold",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-12 rounded-xl px-6 text-base font-semibold",
        icon: "h-10 w-10 p-0",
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
