import { errorMessages } from '@allez/core';
import type { ComponentProps, ReactNode } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, type LinkProps } from 'react-router';

const BUTTON = {
  primary: 'tape text-on-accent px-6 not-disabled:hover:text-on-press',
  secondary: 'border-2 border-ink bg-surface px-4 text-ink not-disabled:hover:bg-ink not-disabled:hover:text-surface',
  danger:
    'border-2 border-danger bg-surface px-4 text-danger not-disabled:hover:bg-danger not-disabled:hover:text-surface',
  /** For actions repeated on every row of a list. */
  quiet: 'px-2 underline decoration-2 underline-offset-4 not-disabled:hover:bg-ink not-disabled:hover:text-surface',
};
const BUTTON_BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 py-2 font-bold whitespace-nowrap disabled:opacity-60';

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

/** The width and side margins shared by the header, bands and pages. */
export const COLUMN = 'mx-auto w-full max-w-6xl px-4 sm:px-6';

const CONTROL =
  'w-full min-h-11 border-2 border-muted bg-surface px-3 py-2 text-ink disabled:border-line disabled:bg-page disabled:text-muted';

export const Input = (props: ComponentProps<'input'>) => <input {...props} className={CONTROL} />;
export const Select = (props: ComponentProps<'select'>) => <select {...props} className={CONTROL} />;
export const TextArea = (props: ComponentProps<'textarea'>) => <textarea rows={3} {...props} className={CONTROL} />;

/** The label wraps the control, which ties them together without ids. */
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-bold">{label}</span>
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
    <div role="alert" className="border-danger text-danger bg-surface border-2 px-3 py-2">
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

/** "lead" is a line of facts under the title. */
export function Page({
  title,
  lead,
  actions,
  children,
}: {
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main>
      <div className="band print:hidden">
        <div className={`${COLUMN} flex flex-wrap items-end justify-between gap-x-8 gap-y-4 py-8`}>
          <div className="min-w-0">
            <h1 className="text-3xl break-words sm:text-4xl">{title}</h1>
            {lead && <p className="text-muted mt-2 text-lg">{lead}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      </div>
      <div className={`${COLUMN} py-8`}>{children}</div>
    </main>
  );
}

export const Card = ({ className = '', ...props }: ComponentProps<'section'>) => (
  <section {...props} className={`bg-surface min-w-0 p-4 sm:p-6 ${className}`} />
);

/** Rows that open something, together on one sheet. */
export const LinkRows = ({ children }: { children: ReactNode }) => (
  <ul className="bg-surface divide-line divide-y-2">{children}</ul>
);

export const LinkRow = (props: LinkProps) => (
  <li>
    <Link
      {...props}
      className="hover:bg-accent hover:text-on-accent flex items-center gap-4 p-4 -outline-offset-4 hover:[--muted:var(--on-accent)] sm:px-6"
    />
  </li>
);

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="bg-surface grid justify-items-start gap-4 p-6 text-lg sm:p-8">{children}</div>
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
    return <div className={query.isPlaceholderData ? 'opacity-60' : undefined}>{children(query.data)}</div>;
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

/** For a request that decides the whole page. Its error needs the page's margins, which the content brings itself. */
export const PageQuery = <T,>(props: { query: QueryLike<T>; children: (data: T) => ReactNode }) =>
  props.query.data === undefined && props.query.error ? (
    <main className={`${COLUMN} py-8`}>
      <QueryView {...props} />
    </main>
  ) : (
    <QueryView {...props} />
  );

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
      className="bg-surface text-ink w-[calc(100%-2rem)] max-w-lg p-6"
    >
      <h2 id={titleId} className="mb-4 text-xl">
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
  quiet = false,
}: {
  label: string;
  title: string;
  body: string;
  quiet?: boolean;
  action: { mutate: () => void; isPending: boolean; error: unknown; isSuccess: boolean; reset: () => void };
}) {
  const [open, setOpen] = useState(false);
  const show = () => {
    action.reset();
    setOpen(true);
  };
  return (
    <>
      <Button variant={quiet ? 'quiet' : 'danger'} className={quiet ? 'text-danger' : ''} onClick={show}>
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
