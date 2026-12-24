import { AlertTriangle, ArrowRight, Bell, BookOpen, CheckCircle2, LayoutDashboard, Package, ShieldCheck, Store, Users, XCircle } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

const money = (amount: number) => `${amount.toLocaleString("en-US")} UZS`;

export default function AdminDashboard() {
  const auth = useAuth({ redirectOnUnauthenticated: true, redirectPath: "/login" });
  const access = trpc.admin.me.useQuery(undefined, { enabled: auth.isAuthenticated, retry: false });
  const overview = trpc.admin.overview.useQuery(undefined, { enabled: access.data?.isAdmin === true, retry: false });

  if (!auth.isAuthenticated) return null;
  if (access.isLoading) return <main className="admin-loading"><div className="admin-loading-card"><ShieldCheck size={20} /><span>Checking admin access…</span></div></main>;
  if (access.error || !access.data?.isAdmin) {
    return <main className="admin-loading"><div className="admin-denied"><XCircle size={30} /><h1>Admin access required</h1><p>This area is protected. Your account has not been granted Booklane administrator access.</p><Link href="/profile" className="save-button">Return to profile</Link></div></main>;
  }
  if (overview.isLoading) return <main className="admin-loading"><div className="admin-loading-card"><LayoutDashboard size={20} /><span>Loading admin workspace…</span></div></main>;

  const data = overview.data;
  return (
    <main className="admin-shell">
      <header className="admin-topbar">
        <Link href="/admin" className="brand"><span className="brand-mark"><ShieldCheck size={18} /></span><span>booklane admin</span></Link>
        <div className="admin-topbar-actions"><Link href="/profile" className="admin-link">Profile</Link><Link href="/" className="admin-link">Marketplace</Link></div>
      </header>
      <div className="admin-content">
        <div className="admin-heading"><div><Link href="/profile" className="admin-back"><ArrowRight size={14} /> Owner workspace</Link><span className="kicker">Booklane control room</span><h1>Admin dashboard.</h1><p>Manage the marketplace safely from one protected workspace. Every admin API is checked on the server.</p></div><div className="admin-heading-icon"><LayoutDashboard size={25} /></div></div>
        <section className="admin-summary">
          <div><strong>{data?.users ?? 0}</strong><span>Registered users</span></div>
          <div><strong>{data?.orders ?? 0}</strong><span>Orders</span></div>
          <div><strong>{data?.notifications ?? 0}</strong><span>Notification logs</span></div>
          <div><strong>{money(data?.sandboxSales ?? 0)}</strong><span>Sandbox sales</span></div>
        </section>
        <div className="admin-dashboard-grid">
          <section className="admin-panel admin-welcome-panel"><div className="admin-panel-head"><div><span className="panel-kicker">Creator access</span><h2>Welcome, owner.</h2></div><CheckCircle2 className="admin-ok-icon" size={23} /></div><div className="admin-dashboard-body"><p>Your authenticated account is recognized as <strong>ADMIN</strong>. Ordinary BUYER accounts cannot open this workspace or call these admin procedures.</p><div className="admin-security-note"><ShieldCheck size={17} /><span>Access is enforced server-side; hiding a link in the browser is not used as security.</span></div></div></section>
          <section className="admin-panel"><div className="admin-panel-head"><div><span className="panel-kicker">Operations</span><h2>Quick actions.</h2></div></div><div className="admin-action-list"><Link href="/admin/notifications"><Bell size={18} /><span><strong>Notification logs</strong><small>Review masked Eskiz and Telegram delivery activity.</small></span><ArrowRight size={15} /></Link><div className="admin-action-disabled"><Package size={18} /><span><strong>Orders & fulfillment</strong><small>Order moderation surface is prepared for the next backend module.</small></span></div><div className="admin-action-disabled"><Users size={18} /><span><strong>User management</strong><small>Identity and role management will be enabled with its own audited API.</small></span></div></div></section>
        </div>
        <div className="admin-note"><Store size={15} /><span>Payment mode: {data?.paymentMode === "sandbox" ? "sandbox/test only" : "configured"}. No real payment is charged by this dashboard.</span></div>
      </div>
    </main>
  );
}
