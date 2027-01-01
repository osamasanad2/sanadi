import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icon";

export function Button({
  children,
  href,
  onClick,
  kind = "primary",
  icon,
  className = "",
  type = "button"
}: {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  kind?: "primary" | "secondary" | "ghost" | "danger";
  icon?: IconName;
  className?: string;
  type?: "button" | "submit";
}) {
  const classes = `button button-${kind} ${className}`;
  const content = <>{icon && <Icon name={icon} size={16} />}{children}</>;
  if (href) return <Link className={classes} href={href}>{content}</Link>;
  return <button className={classes} onClick={onClick} type={type}>{content}</button>;
}

export function PageHeading({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {actions && <div className="page-heading-actions">{actions}</div>}
    </div>
  );
}

export function StatusPill({ label, tone = "neutral", dot = true }: { label: string; tone?: "success" | "warning" | "danger" | "info" | "neutral"; dot?: boolean }) {
  return <span className={`status-pill status-${tone}`}>{dot && <span className="status-dot" />}{label}</span>;
}

export function Avatar({ name, color = "blue", small = false }: { name: string; color?: "blue" | "teal" | "gold" | "violet"; small?: boolean }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part.charAt(0)).join("");
  return <span className={`avatar avatar-${color} ${small ? "avatar-small" : ""}`} aria-label={name}>{initials}</span>;
}

export function DemoNotice({ children }: { children: ReactNode }) {
  return <div className="demo-notice"><Icon name="info" size={16} /><span>{children}</span></div>;
}

export function TableFrame({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`table-frame ${className}`}><table>{children}</table></div>;
}

export function EmptyState({ title, description, action, icon = "search" }: { title: string; description: string; action?: ReactNode; icon?: IconName }) {
  return (
    <div className="empty-state" role="status">
      <span className="empty-icon"><Icon name={icon} size={22} /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function ErrorState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="empty-state error-state" role="alert">
      <span className="empty-icon error-icon"><Icon name="alert" size={22} /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div className="loading-state" role="status" aria-busy="true" aria-label={label}>
      <span className="loading-spinner" aria-hidden="true" />
      <span>{label}</span>
      <span className="loading-skeleton" aria-hidden="true"><i /><i /><i /></span>
    </div>
  );
}
