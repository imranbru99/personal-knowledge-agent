import Link from "next/link";

export const PAGE_SIZE = 12;

export function pageHref(
  pathname: string,
  current: Record<string, string | undefined>,
  page: number,
) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(current)) {
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function QueryBanner({ error, notice }: { error?: string; notice?: string }) {
  return (
    <div className="grid gap-3">
      {error ? (
        <p className="banner banner-error" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="banner banner-ok" role="status">
          {notice}
        </p>
      ) : null}
    </div>
  );
}

export function PageIntro({
  eyebrow,
  title,
  lede,
  actions,
}: {
  eyebrow?: string;
  title: string;
  lede?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1 className="mt-1 text-4xl tracking-tight">{title}</h1>
        {lede ? <p className="mt-3 text-muted">{lede}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

export function Field({
  label,
  name,
  type = "text",
  defaultValue = "",
  required = false,
  hint,
  autoComplete,
  idPrefix = "field",
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
  required?: boolean;
  hint?: string;
  autoComplete?: string;
  idPrefix?: string;
}) {
  const id = `${idPrefix}-${name}`;
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        autoComplete={autoComplete}
        className="field"
      />
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function TextArea({
  label,
  name,
  defaultValue = "",
  required = false,
  hint,
  rows = 8,
  idPrefix = "field",
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  hint?: string;
  rows?: number;
  idPrefix?: string;
}) {
  const id = `${idPrefix}-${name}`;
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <textarea
        id={id}
        name={name}
        defaultValue={defaultValue}
        required={required}
        rows={rows}
        className="area"
      />
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function SelectField({
  label,
  name,
  options,
  defaultValue = "",
  required = false,
  hint,
  idPrefix = "field",
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  required?: boolean;
  hint?: string;
  idPrefix?: string;
}) {
  const id = `${idPrefix}-${name}`;
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <select id={id} name={name} defaultValue={defaultValue} required={required} className="select">
        {options.map((option) => (
          <option key={option.value || "empty"} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function Checkbox({
  label,
  name,
  defaultChecked = false,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" name={name} value="on" defaultChecked={defaultChecked} className="mt-1" />
      <span>{label}</span>
    </label>
  );
}

export function Empty({ title, body, href, action }: { title: string; body: string; href?: string; action?: string }) {
  return (
    <div className="card">
      <h2 className="text-2xl">{title}</h2>
      <p className="mt-2 text-muted">{body}</p>
      {href && action ? (
        <Link className="btn btn-primary mt-4" href={href}>
          {action}
        </Link>
      ) : null}
    </div>
  );
}

export function Pager({
  page,
  total,
  pathname,
  params,
}: {
  page: number;
  total: number;
  pathname: string;
  params: Record<string, string | undefined>;
}) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (total <= PAGE_SIZE) return null;
  return (
    <nav className="mt-4 flex items-center justify-between gap-3" aria-label="Pagination">
      {page > 1 ? (
        <Link className="btn btn-ghost btn-small" href={pageHref(pathname, params, page - 1)}>
          Previous
        </Link>
      ) : (
        <span />
      )}
      <p className="text-sm text-muted">
        Page {page} of {pages}
      </p>
      {page < pages ? (
        <Link className="btn btn-ghost btn-small" href={pageHref(pathname, params, page + 1)}>
          Next
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

export function Forbidden({ permission }: { permission: string }) {
  return (
    <div className="card">
      <h1 className="text-3xl">Not available for your role</h1>
      <p className="mt-2 text-muted">This screen needs the {permission} permission.</p>
      <Link className="btn btn-ghost mt-4" href="/admin">
        Back to admin
      </Link>
    </div>
  );
}

export function Importance({ value }: { value: number }) {
  return (
    <span aria-label={`Importance ${value} of 5`}>
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} aria-hidden="true">
          {index < value ? "●" : "○"}
        </span>
      ))}
    </span>
  );
}
