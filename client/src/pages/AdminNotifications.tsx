import { AlertTriangle, ArrowLeft, Bell, CheckCircle2, Clock3, ExternalLink, Filter, ShieldCheck, XCircle } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

type ProviderFilter = "all" | "eskiz" | "telegram";
type StatusFilter = "all" | "PENDING" | "SENT" | "FAILED" | "SKIPPED";

const statusMeta: Record<string, { label: string; className: string; icon: typeof CheckCircle2 }> = {
  SENT: { label: "Sent", className: "admin-status-sent", icon: CheckCircle2 },
  FAILED: { label: "Failed", className: "admin-status-failed", icon: XCircle },
  SKIPPED: { label: "Skipped", className: "admin-status-skipped", icon: AlertTriangle },
  PENDING: { label: "Pending", className: "admin-status-pending", icon: Clock3 },
};

export default function AdminNotifications() {
  const auth = useAuth({ redirectOnUnauthenticated: true, redirectPath: "/login" });
  const [provider, setProvider] = useState<ProviderFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const access = trpc.admin.me.useQuery(undefined, { enabled: auth.isAuthenticated, retry: false });
  const logs = trpc.admin.notifications.list.useQuery({ provider, status, limit: 200 }, { enabled: access.data?.isAdmin === true, retry: false });

  if (!auth.isAuthenticated) return null;
  if (access.isLoading) return <main className="admin-loading"><div className="admin-loading-card"><ShieldCheck size={20} /><span>Checking admin access…</span></div></main>;
  if (access.error || !access.data?.isAdmin) return <main className="admin-loading"><div className="admin-denied"><XCircle size={30} /><h1>Admin access required</h1><p>This protected operations page is available only to Booklane administrators.</p><Link href="/profile" className="save-button">Return to profile</Link></div></main>;
  if (logs.isLoading) return <main className="admin-loading"><div className="admin-loading-card"><Bell size={20} /><span>Loading notification logs…</span></div></main>;

  return (
    <main className="admin-shell">
      <header className="admin-topbar">
        <Link href="/" className="brand"><span className="brand-mark"><ShieldCheck size={18} /></span><span>booklane admin</span></Link>
        <div className="admin-topbar-actions"><Link href="/profile" className="admin-link">Profile</Link><Link href="/" className="admin-link">Marketplace</Link></div>
      </header>
      <div className="admin-content">
        <div className="admin-heading"><div><Link href="/admin" className="admin-back"><ArrowLeft size={14} /> Admin dashboard</Link><span className="kicker">Operations</span><h1>Notification logs.</h1><p>Monitor Eskiz SMS and Telegram delivery attempts without exposing secrets.</p></div><div className="admin-heading-icon"><Bell size={25} /></div></div>
        <section className="admin-summary"><div><strong>{logs.data?.length ?? 0}</strong><span>Visible records</span></div><div><strong>{logs.data?.filter(log => log.status === "SENT").length ?? 0}</strong><span>Sent</span></div><div><strong>{logs.data?.filter(log => log.status === "FAILED").length ?? 0}</strong><span>Failed</span></div><div><strong>{logs.data?.filter(log => log.status === "SKIPPED").length ?? 0}</strong><span>Skipped</span></div></section>
        <section className="admin-panel">
          <div className="admin-panel-head"><div><span className="panel-kicker">Delivery history</span><h2>Provider activity.</h2></div><div className="admin-filters"><Filter size={14} /><select aria-label="Filter by provider" value={provider} onChange={event => setProvider(event.target.value as ProviderFilter)}><option value="all">All providers</option><option value="eskiz">Eskiz SMS</option><option value="telegram">Telegram</option></select><select aria-label="Filter by status" value={status} onChange={event => setStatus(event.target.value as StatusFilter)}><option value="all">All statuses</option><option value="SENT">Sent</option><option value="FAILED">Failed</option><option value="SKIPPED">Skipped</option><option value="PENDING">Pending</option></select></div></div>
          {logs.error ? <div className="admin-error"><XCircle size={20} /><div><strong>Could not load notification logs.</strong><span>{logs.error.message}</span></div></div> : logs.data?.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Order</th><th>Provider</th><th>Status</th><th>Recipient</th><th>Attempts</th><th>HTTP</th><th>Created</th><th>Details</th></tr></thead><tbody>{logs.data.map(log => { const meta = statusMeta[log.status] ?? statusMeta.PENDING; const Icon = meta.icon; return <tr key={log.id}><td><strong>#{log.orderId}</strong><small>Log #{log.id}</small></td><td><span className={`admin-provider admin-provider-${log.provider}`}>{log.provider === "eskiz" ? "Eskiz SMS" : "Telegram"}</span></td><td><span className={`admin-status ${meta.className}`}><Icon size={13} /> {meta.label}</span></td><td>{log.recipientMasked || "Admin channel"}</td><td>{log.attempts}</td><td>{log.httpStatus ?? "—"}</td><td>{new Date(log.createdAt).toLocaleString()}</td><td>{log.errorMessage ? <span className="admin-error-detail" title={log.errorMessage}><AlertTriangle size={13} /> {log.errorCode || "Provider error"}</span> : log.providerMessageId ? <span className="admin-success-detail"><CheckCircle2 size={13} /> {log.providerMessageId}</span> : <span className="admin-muted">—</span>}</td></tr>; })}</tbody></table></div> : <div className="admin-empty"><Bell size={25} /><strong>No notification logs yet</strong><span>Logs will appear here after the next order notification attempt.</span></div>}
        </section>
        <div className="admin-note"><ExternalLink size={15} /><span>Secrets and full recipient values are intentionally excluded from this page.</span></div>
      </div>
    </main>
  );
}
