import Link from "next/link";
import type { ComponentProps } from "react";

const buttonBase =
  "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-sm px-5 text-lg font-semibold disabled:cursor-wait disabled:opacity-60";
const buttonStyles = {
  primary: `${buttonBase} bg-safety text-ink hover:bg-safety-dark`,
  plain: `${buttonBase} border-2 border-ink bg-paper hover:bg-floor`,
};
type Variant = keyof typeof buttonStyles;

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={`${buttonStyles[variant]} ${className}`} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${buttonStyles[variant]} ${className}`} {...props} />;
}

export function PageTitle({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="font-condensed text-4xl leading-none font-semibold text-balance">{children}</h1>
  );
}

/** Announced by screen readers as soon as it appears. */
export function FormMessage({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-sm border-2 border-danger bg-paper p-3 font-medium text-danger"
    >
      {children}
    </p>
  );
}

export function SuccessMessage({ children }: { children?: React.ReactNode }) {
  return (
    <p role="status" className="font-medium text-[#1b6b3a]">
      {children}
    </p>
  );
}

const controlStyle =
  "mt-1 block min-h-12 w-full rounded-sm border border-muted bg-paper px-3 py-2 text-lg aria-invalid:border-2 aria-invalid:border-danger";

type FieldProps = { label: string; name: string; hint?: string; errors?: string[] };

/** Label, hint, control and error, linked so assistive technology reads them together. */
function Field({
  label,
  name,
  hint,
  errors,
  children,
}: FieldProps & { children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="font-semibold">
        {label}
      </label>
      {hint && (
        <p id={`${name}-hint`} className="text-muted">
          {hint}
        </p>
      )}
      {children}
      {errors?.map((error) => (
        <p key={error} id={`${name}-error`} className="mt-1 font-medium text-danger">
          {error}
        </p>
      ))}
    </div>
  );
}

function controlProps({ name, hint, errors }: FieldProps) {
  const describedBy = [errors?.length && `${name}-error`, hint && `${name}-hint`]
    .filter(Boolean)
    .join(" ");
  return {
    id: name,
    name,
    "aria-invalid": errors?.length ? true : undefined,
    "aria-describedby": describedBy || undefined,
    className: controlStyle,
  };
}

export function TextField({
  label,
  name,
  hint,
  errors,
  ...props
}: FieldProps & ComponentProps<"input">) {
  const field = { label, name, hint, errors };
  return (
    <Field {...field}>
      <input {...props} {...controlProps(field)} />
    </Field>
  );
}

export function TextArea({
  label,
  name,
  hint,
  errors,
  ...props
}: FieldProps & ComponentProps<"textarea">) {
  const field = { label, name, hint, errors };
  return (
    <Field {...field}>
      <textarea {...props} {...controlProps(field)} />
    </Field>
  );
}

export function SelectField({
  label,
  name,
  hint,
  errors,
  ...props
}: FieldProps & ComponentProps<"select">) {
  const field = { label, name, hint, errors };
  return (
    <Field {...field}>
      <select {...props} {...controlProps(field)} />
    </Field>
  );
}
