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
    <div className={cn("space-y-2", className)}>
      <label htmlFor={fieldId} className="block text-sm font-bold text-[#172B4D]">
        {label}{" "}
        {required && (
          <span className="text-rose-600" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {childWithId}
      {hint && !error && (
        <p id={`${fieldId}-hint`} className="text-xs text-slate-600 leading-relaxed">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${fieldId}-error`} className="text-xs text-rose-700 font-semibold" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

export interface SelectFieldProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const SelectField = React.forwardRef<HTMLSelectElement, SelectFieldProps>(
  ({ className, label, hint, error, required, id, children, ...props }, ref) => {
    const autoId = React.useId();
    const fieldId = id || `select-${autoId}`;

    const selectEl = (
      <select
        id={fieldId}
        ref={ref}
        className={cn(
          "flex min-h-[48px] sm:min-h-[52px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base font-medium text-[#172B4D] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0066CC]/15 focus-visible:border-[#0066CC] disabled:cursor-not-allowed disabled:opacity-50 transition-all",
          className
        )}
        {...props}
      >
        {children}
      </select>
    );

    if (!label) return selectEl;
    return (
      <FormField label={label} htmlFor={fieldId} required={required} hint={hint} error={error}>
        {selectEl}
      </FormField>
    );
  }
);
SelectField.displayName = "SelectField";

export interface DateFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const DateField = React.forwardRef<HTMLInputElement, DateFieldProps>(
  ({ className, label, hint, error, required, id, ...props }, ref) => {
    const autoId = React.useId();
    const fieldId = id || `date-${autoId}`;

    const inputEl = (
      <input
        type="date"
        id={fieldId}
        ref={ref}
        className={cn(
          "flex min-h-[48px] sm:min-h-[52px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base font-medium text-[#172B4D] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0066CC]/15 focus-visible:border-[#0066CC] disabled:cursor-not-allowed disabled:opacity-50 transition-all",
          className
        )}
        {...props}
      />
    );

    if (!label) return inputEl;
    return (
      <FormField label={label} htmlFor={fieldId} required={required} hint={hint} error={error}>
        {inputEl}
      </FormField>
    );
  }
);
DateField.displayName = "DateField";

export interface TextAreaFieldProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const TextAreaField = React.forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(
  ({ className, label, hint, error, required, id, ...props }, ref) => {
    const autoId = React.useId();
    const fieldId = id || `textarea-${autoId}`;

    const taEl = (
      <textarea
        id={fieldId}
        ref={ref}
        className={cn(
          "flex min-h-[104px] w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-[#172B4D] placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0066CC]/15 focus-visible:border-[#0066CC] disabled:cursor-not-allowed disabled:opacity-50 transition-all",
          className
        )}
        {...props}
      />
    );

    if (!label) return taEl;
    return (
      <FormField label={label} htmlFor={fieldId} required={required} hint={hint} error={error}>
        {taEl}
      </FormField>
    );
  }
);
TextAreaField.displayName = "TextAreaField";

interface FormSectionProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const FormSection: React.FC<FormSectionProps> = ({
  title,
  description,
  icon,
  children,
  className,
}) => {
  return (
    <section className={cn("bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 shadow-2xs", className)}>
      {(title || description) && (
        <div className="border-b border-slate-100 pb-3.5 space-y-1">
          {title && (
            <h3 className="text-base sm:text-lg font-extrabold text-[#07152D] flex items-center gap-2">
              {icon}
              <span>{title}</span>
            </h3>
          )}
          {description && <p className="text-xs sm:text-sm text-slate-600">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
};
