import * as React from "react";
import { cn } from "@/lib/utils";

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  error,
  required,
  hint,
  children,
  className,
}) => {
  const autoId = React.useId();
  const fieldId = htmlFor || `field-${autoId}`;

  const childWithId =
    React.isValidElement<{ id?: string; "aria-describedby"?: string }>(children) &&
    typeof children.type === "string"
      ? React.cloneElement(children, {
          id: children.props.id || fieldId,
          ...(error || hint
            ? {
                "aria-describedby":
                  children.props["aria-describedby"] ||
                  (error ? `${fieldId}-error` : `${fieldId}-hint`),
              }
            : {}),
        })
      : children;

  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={fieldId} className="block text-xs font-bold text-slate-700">
        {label}{" "}
        {required && (
          <span className="text-rose-600" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {childWithId}
      {hint && !error && (
        <p id={`${fieldId}-hint`} className="text-[11px] text-slate-600">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${fieldId}-error`} className="text-[11px] text-rose-700 font-semibold" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};
