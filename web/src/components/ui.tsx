import type { ComponentProps, ReactNode } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, type LinkProps } from 'react-router';
import { formatGrade, holdColor } from '../lib/climbing';
import { errorMessages } from '../lib/errors';

const BUTTON = {
  primary: 'bg-brand text-white hover:brightness-110',
  secondary: 'border border-line bg-surface text-ink hover:border-muted',
  danger: 'border border-danger text-danger bg-surface hover:brightness-95',
};
const BUTTON_BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 font-semibold whitespace-nowrap disabled:opacity-60';

type Variant = keyof typeof BUTTON;

export function Button({
  variant = 'primary',
  pending = false,
  className = '',
  children,
  ...props
}: ComponentProps<'button'> & { variant?: Variant; pending?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      disabled={pending || props.disabled}
      className={`${BUTTON_BASE} ${BUTTON[variant]} ${className}`}
    >
      {pending ? 'Working…' : children}
    </button>
  );
}

export function ButtonLink({ variant = 'primary', ...props }: LinkProps & { variant?: Variant }) {
  return <Link {...props} className={`${BUTTON_BASE} ${BUTTON[variant]}`} />;
}

const CONTROL =
  'w-full min-h-11 rounded-md border border-line bg-surface px-3 py-2 text-ink disabled:bg-page disabled:text-muted';

export const Input = (props: ComponentProps<'input'>) => <input {...props} className={CONTROL} />;
export const Select = (props: ComponentProps<'select'>) => <select {...props} className={CONTROL} />;
export const TextArea = (props: ComponentProps<'textarea'>) => (
  <textarea rows={3} {...props} className={CONTROL} />
);

/** The label wraps the control, which ties them together without ids. */
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-medium">{label}</span>
      {children}
      {hint && <span className="text-muted mt-1 block text-sm">{hint}</span>}
    </label>
  );
}

export const Checkbox = ({ label, ...props }: ComponentProps<'input'> & { label: string }) => (
  <label className="flex min-h-11 items-center gap-3">
    <input {...props} type="checkbox" className="accent-brand size-5" />
    {label}
  </label>
);

export function ErrorNotice({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <div role="alert" className="border-danger text-danger rounded-md border px-3 py-2">
      {errorMessages(error).map((message) => (
        <p key={message}>{message}</p>
      ))}
    </div>
  );
}

export const Spinner = ({ label = 'Loading' }: { label?: string }) => (
  <p role="status" className="text-muted p-8 text-center">
    {label}…
  </p>
);

export function Page({ title, actions, children }: { title: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">{title}</h1>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </main>
  );
}

export const Card = ({ className = '', ...props }: ComponentProps<'section'>) => (
  <section {...props} className={`border-line bg-surface min-w-0 rounded-lg border p-4 sm:p-5 ${className}`} />
);

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="border-line text-muted grid justify-items-center gap-4 rounded-lg border border-dashed p-8 text-center">
    {children}
  </div>
);

interface QueryLike<T> {
  data: T | undefined;
  error: unknown;
  isPlaceholderData?: boolean;
  refetch: () => unknown;
}

/** One loading, error and "showing the previous result" behaviour for every request. */
export function QueryView<T>({ query, children }: { query: QueryLike<T>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined)
    return (
      <div className={query.isPlaceholderData ? 'opacity-60 transition-opacity' : undefined}>
        {children(query.data)}
      </div>
    );
  if (query.error)
    return (
      <div className="grid justify-items-start gap-3">
        <ErrorNotice error={query.error} />
        <Button variant="secondary" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  return <Spinner />;
}

/** Mount it to open it. The native element handles focus, Escape and the backdrop. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    opener.current ??= document.activeElement;
    if (!ref.current?.open) ref.current?.showModal();
    // Removing an open dialog from the page would otherwise drop keyboard focus.
    return () => {
      if (opener.current instanceof HTMLElement) opener.current.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="bg-surface text-ink w-[calc(100%-2rem)] max-w-lg rounded-lg p-5 sm:p-6"
    >
      <h2 id={titleId} className="mb-4 text-2xl">
        {title}
      </h2>
      {children}
    </dialog>
  );
}

export function FormActions({ submit, pending, onCancel }: { submit: string; pending: boolean; onCancel: () => void }) {
  return (
    <div className="mt-2 flex justify-end gap-2">
      <Button variant="secondary" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" pending={pending}>
        {submit}
      </Button>
    </div>
  );
}

/** For anything that cannot be undone. */
export function ConfirmButton({
  label,
  title,
  body,
  action,
}: {
  label: string;
  title: string;
  body: string;
  action: { mutate: () => void; isPending: boolean; error: unknown; isSuccess: boolean; reset: () => void };
}) {
  const [open, setOpen] = useState(false);
  const show = () => {
    action.reset();
    setOpen(true);
  };
  return (
    <>
      <Button variant="danger" onClick={show}>
        {label}
      </Button>
      {open && !action.isSuccess && (
        <Dialog title={title} onClose={() => setOpen(false)}>
          <p className="mb-4">{body}</p>
          <ErrorNotice error={action.error} />
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" pending={action.isPending} onClick={action.mutate}>
              {label}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}

export function Pager({
  page,
  pageSize,
  total,
  onChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages === 1) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-center gap-4">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span className="tabular-nums">
        {page} of {pages}
      </span>
      <Button variant="secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </nav>
  );
}

/** Looks like the taped label beside a start hold: the hold colour, then the grade. */
export function GradeTag({ grade, color }: { grade: number; color?: string | null }) {
  return (
    <span
      className="border-line font-display bg-surface inline-flex h-9 shrink-0 items-center overflow-hidden rounded border text-xl font-bold"
      title={color ? `${color} holds` : undefined}
    >
      {color && <span className="border-line h-full w-3 border-r" style={{ background: holdColor(color) }} />}
      <span className="min-w-10 px-2 text-center">{formatGrade(grade)}</span>
      {color && <span className="sr-only">, {color} holds</span>}
    </span>
  );
}
