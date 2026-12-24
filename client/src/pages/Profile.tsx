import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  BookOpen,
  Check,
  Chrome,
  CircleUserRound,
  Clock3,
  CreditCard,
  Globe2,
  Home as HomeIcon,
  KeyRound,
  Library,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { LanguageSwitcher, isValidUzPhone, normalizeUzPhone, regionOptions, useI18n } from "@/i18n";

type Tab = "personal" | "orders" | "addresses" | "saved" | "avatar" | "security";

type AddressForm = {
  label: string;
  region: string;
  city: string;
  street: string;
  building: string;
  postalCode: string;
  isDefault: boolean;
};

const blankAddress: AddressForm = {
  label: "Home",
  region: "tashkent-city",
  city: "Tashkent city",
  street: "",
  building: "",
  postalCode: "",
  isDefault: false,
};

const tabs: Array<{ id: Tab; label: string; icon: typeof UserRound }> = [
  { id: "personal", label: "Personal info", icon: UserRound },
  { id: "orders", label: "Orders & tracking", icon: Package },
  { id: "addresses", label: "Saved addresses", icon: MapPin },
  { id: "saved", label: "Wishlist & reviews", icon: BookOpen },
  { id: "avatar", label: "3D Library avatar", icon: Library },
  { id: "security", label: "Security & logout", icon: ShieldCheck },
];

const formatMoney = (amount: number, currency = "UZS") => `${amount.toLocaleString("en-US")} ${currency}`;

export default function Profile() {
  const { t } = useI18n();
  const auth = useAuth({ redirectOnUnauthenticated: true, redirectPath: "/login" });
  const profile = trpc.profile.get.useQuery(undefined, { enabled: auth.isAuthenticated, retry: false });
  const creatorAccess = trpc.admin.me.useQuery(undefined, { enabled: auth.isAuthenticated && profile.data?.user.accountRole === "ADMIN", retry: false });
  const utils = trpc.useUtils();
  const [activeTab, setActiveTab] = useState<Tab>("personal");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [address, setAddress] = useState<AddressForm>(blankAddress);
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [avatarForm, setAvatarForm] = useState({ displayName: "", skinTone: "warm", hairColor: "brown", outfitColor: "sage" });

  useEffect(() => {
    if (!profile.data) return;
    setName(profile.data.user.name ?? "");
    setPhone(normalizeUzPhone(profile.data.user.phone ?? ""));
    setAvatarUrl(profile.data.user.avatarUrl ?? "");
    setAvatarForm({
      displayName: profile.data.avatar?.displayName ?? profile.data.user.avatarDisplayName ?? profile.data.user.name ?? "Reader",
      skinTone: profile.data.avatar?.skinTone ?? "warm",
      hairColor: profile.data.avatar?.hairColor ?? "brown",
      outfitColor: profile.data.avatar?.outfitColor ?? "sage",
    });
  }, [profile.data]);

  const refreshProfile = async () => {
    await utils.profile.get.invalidate();
  };

  const personalMutation = trpc.profile.updatePersonalInfo.useMutation({
    onSuccess: async () => { await refreshProfile(); toast.success("Personal information saved"); },
    onError: error => toast.error(error.message),
  });
  const addAddressMutation = trpc.profile.addAddress.useMutation({
    onSuccess: async () => { setAddress(blankAddress); setEditingAddressId(null); await refreshProfile(); toast.success("Address saved"); },
    onError: error => toast.error(error.message),
  });
  const updateAddressMutation = trpc.profile.updateAddress.useMutation({
    onSuccess: async () => { setAddress(blankAddress); setEditingAddressId(null); await refreshProfile(); toast.success("Address updated"); },
    onError: error => toast.error(error.message),
  });
  const deleteAddressMutation = trpc.profile.deleteAddress.useMutation({
    onSuccess: refreshProfile,
    onError: error => toast.error(error.message),
  });
  const defaultAddressMutation = trpc.profile.setDefaultAddress.useMutation({ onSuccess: refreshProfile, onError: error => toast.error(error.message) });
  const avatarMutation = trpc.profile.saveAvatar.useMutation({
    onSuccess: async () => { await refreshProfile(); toast.success("Your library avatar is saved"); },
    onError: error => toast.error(error.message),
  });
  const unlinkMutation = trpc.profile.unlinkGoogle.useMutation({
    onSuccess: async () => { await refreshProfile(); toast.success("Google account disconnected"); },
    onError: error => toast.error(error.message),
  });

  const googleConnected = useMemo(
    () => Boolean(profile.data?.accounts.some(account => account.provider === "google") || profile.data?.user.loginMethod === "google"),
    [profile.data],
  );

  if (!auth.isAuthenticated) return null;
  if (profile.error) {
    return <main className="profile-loading"><div className="profile-loading-card"><ShieldCheck size={22} /><div><strong>We couldn’t open your profile.</strong><span>{profile.error.message}</span></div></div></main>;
  }
  if (profile.isLoading || !profile.data) {
    return <main className="profile-loading"><div className="profile-loading-card"><span className="brand-mark"><BookOpen size={20} /></span><div><strong>Opening your bookshelf…</strong><span>Loading your saved Booklane data.</span></div></div></main>;
  }

  const { user, addresses, orders, wishlist, reviews } = profile.data;
  const role = user.accountRole || (user.role === "admin" ? "ADMIN" : "BUYER");

  const submitPersonal = (event: React.FormEvent) => {
    event.preventDefault();
    if (phone && !isValidUzPhone(phone)) { setPhoneError(t("invalidPhone")); return; }
    setPhoneError("");
    personalMutation.mutate({ name, phone, avatarUrl });
  };
  const submitAddress = (event: React.FormEvent) => {
    event.preventDefault();
    if (editingAddressId) updateAddressMutation.mutate({ id: editingAddressId, address });
    else addAddressMutation.mutate(address);
  };
  const editAddress = (item: typeof addresses[number]) => {
    setEditingAddressId(item.id);
    setAddress({ label: item.label, region: item.region, city: item.city, street: item.street, building: item.building, postalCode: item.postalCode ?? "", isDefault: item.isDefault });
  };
  const startGoogleLink = () => {
    if (typeof window === "undefined") return;
    if (window.self !== window.top) { toast.info("Open the Preview in a new browser tab to connect Google securely."); return; }
    window.location.href = "/api/oauth/start?provider=google&mode=link&next=%2Fprofile";
  };

  return (
    <main className="profile-shell">
      <header className="profile-topbar">
        <Link href="/" className="brand"><span className="brand-mark"><BookOpen size={19} /></span><span>booklane</span></Link>
        <div className="profile-topbar-right"><LanguageSwitcher /><span className="profile-role"><BadgeCheck size={14} /> {role}</span>{creatorAccess.data?.isAdmin && <Link href="/admin" className="profile-admin-link">Admin dashboard</Link>}<Link href="/" className="profile-home-link">{t("marketplace")}</Link></div>
      </header>
      <div className="profile-layout">
        <aside className="profile-sidebar">
          <div className="profile-user-card">
            <div className="profile-avatar" style={user.avatarUrl ? { backgroundImage: `url(${user.avatarUrl})` } : undefined}>{!user.avatarUrl && <CircleUserRound size={28} />}</div>
            <div><strong>{user.name || "Booklane reader"}</strong><span>{user.email || "Email not available"}</span></div>
          </div>
          <nav className="profile-tabs" aria-label="Profile sections">
            {tabs.map(tab => { const Icon = tab.icon; return <button key={tab.id} className={activeTab === tab.id ? "active" : ""} onClick={() => setActiveTab(tab.id)}><Icon size={17} /><span>{tab.label}</span></button>; })}
          </nav>
          <div className="profile-sidebar-note"><Library size={17} /><span>Your profile powers a more personal Booklane and 3D Library experience.</span></div>
        </aside>

        <section className="profile-content">
          <div className="profile-heading"><div><span className="kicker">Your Booklane</span><h1>{tabs.find(tab => tab.id === activeTab)?.label}</h1></div><span className="profile-signed-in"><span className="status-dot" /> Signed in</span></div>

          {activeTab === "personal" && <section className="profile-panel-grid">
            <form className="profile-panel personal-panel" onSubmit={submitPersonal}>
              <div className="panel-heading"><div><span className="panel-kicker">Account details</span><h2>Make it yours.</h2></div><button className="save-button" disabled={personalMutation.isPending}><Save size={15} /> Save changes</button></div>
              <div className="profile-form-grid">
                <label>Full name<input value={name} onChange={event => setName(event.target.value)} required /></label>
                <label>Email <span className="verified-label"><Check size={12} /> Platform identity</span><input value={user.email ?? ""} readOnly /></label>
                <label>{t("phone")}<input value={phone} onChange={event => { setPhoneError(""); setPhone(normalizeUzPhone(event.target.value)); }} placeholder="+998 90 123 45 67" inputMode="tel" maxLength={17} aria-invalid={Boolean(phoneError)} />{phoneError && <small className="field-error">{phoneError}</small>}</label>
                <label>Phone verification<span className="field-status"><Clock3 size={14} /> Verification required</span></label>
                <label className="full-field">Profile photo URL<input value={avatarUrl} onChange={event => setAvatarUrl(event.target.value)} placeholder="https://…" /></label>
              </div>
              <div className="profile-callout"><ShieldCheck size={17} /><div><strong>Profile sync</strong><span>Your name, email and available provider photo are synchronized from the authenticated identity. Changes here update your Booklane profile only.</span></div></div>
            </form>
            <div className="profile-panel connected-panel"><div className="panel-heading"><div><span className="panel-kicker">Sign-in methods</span><h2>Connected accounts.</h2></div></div><div className="connected-account"><div className="provider-icon"><Chrome size={19} /></div><div><strong>Google</strong><span>{googleConnected ? "Connected to this profile" : "Not connected"}</span></div>{googleConnected ? <button className="quiet-danger" onClick={() => unlinkMutation.mutate()} disabled={unlinkMutation.isPending}><X size={14} /> Unlink</button> : <button className="outline-small" onClick={startGoogleLink}><Plus size={14} /> Connect</button>}</div><div className="connected-account"><div className="provider-icon manus-provider"><ShieldCheck size={18} /></div><div><strong>Manus</strong><span>{user.loginMethod === "manus" ? "Primary platform identity" : "Available through Booklane"}</span></div><span className="connected-lock"><Check size={14} /> Active</span></div></div>
          </section>}

          {activeTab === "orders" && <section className="profile-panel"><div className="panel-heading"><div><span className="panel-kicker">Purchase history</span><h2>Orders in motion.</h2></div><span className="panel-count">{orders.length} total</span></div>{orders.length === 0 ? <EmptyState icon={<Package size={24} />} title="No orders yet" body="Your completed Booklane orders and delivery timelines will appear here." /> : <div className="order-list">{orders.map(order => <article className="profile-order-card" key={order.id}><div className="order-card-head"><div><span className="order-number">{order.orderNumber}</span><h3>{formatMoney(order.totalAmount, order.currency)}</h3></div><span className={`order-status status-${order.status.toLowerCase()}`}>{order.status.replaceAll("_", " ")}</span></div><div className="order-meta"><span><CreditCard size={14} /> {order.paymentStatus}</span><span><MapPin size={14} /> {order.region}</span><span>{order.createdAt.toLocaleDateString()}</span></div><div className="order-timeline-profile">{order.events.map((event, index) => <div className="order-event" key={event.id}><span className={index === order.events.length - 1 ? "event-dot current" : "event-dot"} /><div><strong>{event.label}</strong><small>{event.note || event.status.replaceAll("_", " ")}</small><time>{event.occurredAt.toLocaleDateString()}</time></div></div>)}</div></article>)}</div>}</section>}

          {activeTab === "addresses" && <section className="profile-panel-grid address-grid"><form className="profile-panel" onSubmit={submitAddress}><div className="panel-heading"><div><span className="panel-kicker">Delivery details</span><h2>{editingAddressId ? "Edit address." : "Add an address."}</h2></div>{editingAddressId && <button type="button" className="icon-text-button" onClick={() => { setEditingAddressId(null); setAddress(blankAddress); }}><X size={14} /> Cancel</button>}</div><div className="profile-form-grid address-form-grid"><label>Address label<input value={address.label} onChange={event => setAddress({ ...address, label: event.target.value })} required /></label><label>Region / Oblast<select value={address.region} onChange={event => setAddress({ ...address, region: event.target.value })} required>{regionOptions.map(region => <option key={region.key} value={region.key}>{region.en}</option>)}</select></label><label>City / District<input value={address.city} onChange={event => setAddress({ ...address, city: event.target.value })} required /></label><label>Street<input value={address.street} onChange={event => setAddress({ ...address, street: event.target.value })} required /></label><label>Building / Apartment<input value={address.building} onChange={event => setAddress({ ...address, building: event.target.value })} required /></label><label>Postal code<input value={address.postalCode} onChange={event => setAddress({ ...address, postalCode: event.target.value })} /></label><label className="checkbox-line"><input type="checkbox" checked={address.isDefault} onChange={event => setAddress({ ...address, isDefault: event.target.checked })} /> Set as default delivery address</label></div><button className="save-button address-save" disabled={addAddressMutation.isPending || updateAddressMutation.isPending}><Save size={15} /> {editingAddressId ? "Update address" : "Save address"}</button></form><div className="profile-panel"><div className="panel-heading"><div><span className="panel-kicker">Your places</span><h2>Saved addresses.</h2></div><span className="panel-count">{addresses.length}</span></div>{addresses.length === 0 ? <EmptyState icon={<HomeIcon size={24} />} title="No saved addresses" body="Save a delivery address for a faster checkout next time." /> : <div className="address-list">{addresses.map(item => <article className={`address-card ${item.isDefault ? "default" : ""}`} key={item.id}><div className="address-card-top"><span className="address-label"><HomeIcon size={14} /> {item.label}</span>{item.isDefault && <span className="default-pill">Default</span>}</div><strong>{item.street}, {item.building}</strong><span>{item.city}, {item.region}{item.postalCode ? ` · ${item.postalCode}` : ""}</span><div className="address-actions"><button onClick={() => editAddress(item)}><Pencil size={13} /> Edit</button>{!item.isDefault && <button onClick={() => defaultAddressMutation.mutate({ id: item.id })}><Check size={13} /> Make default</button>}<button className="delete-action" onClick={() => deleteAddressMutation.mutate({ id: item.id })}><Trash2 size={13} /> Delete</button></div></article>)}</div>}</div></section>}

          {activeTab === "saved" && <section className="profile-panel-grid saved-grid"><div className="profile-panel"><div className="panel-heading"><div><span className="panel-kicker">Your reading list</span><h2>Wishlist.</h2></div><span className="panel-count">{wishlist.length}</span></div>{wishlist.length === 0 ? <EmptyState icon={<BookOpen size={24} />} title="Your wishlist is quiet" body="Tap the heart on a book to save it here." /> : <div className="saved-book-list">{wishlist.map(item => <article key={item.id}><div className="saved-book-cover">{item.coverUrl ? <img src={item.coverUrl} alt="" /> : <BookOpen size={20} />}</div><div><strong>{item.bookTitle}</strong><span>{item.author}</span></div>{item.priceAmount !== null && <b>{formatMoney(item.priceAmount, item.currency)}</b>}</article>)}</div>}</div><div className="profile-panel"><div className="panel-heading"><div><span className="panel-kicker">Your voice</span><h2>Reviews.</h2></div><span className="panel-count">{reviews.length}</span></div>{reviews.length === 0 ? <EmptyState icon={<BookOpen size={24} />} title="No reviews yet" body="Your book ratings and written reviews will appear here after you share them." /> : <div className="review-list">{reviews.map(item => <article key={item.id}><div><strong>{item.bookTitle}</strong><span className="review-stars">{"★".repeat(item.rating)}{"☆".repeat(5 - item.rating)}</span></div><p>{item.body || "Rated without a note."}</p><time>{item.createdAt.toLocaleDateString()}</time></article>)}</div>}</div></section>}

          {activeTab === "avatar" && <section className="profile-panel avatar-panel"><div className="panel-heading"><div><span className="panel-kicker">Inside the living library</span><h2>Build your reader avatar.</h2></div><span className="profile-avatar-chip"><Library size={14} /> 3D Library</span></div><div className="avatar-builder"><div className="avatar-preview-card"><div className={`avatar-preview avatar-${avatarForm.skinTone}`}><span className={`avatar-preview-hair hair-${avatarForm.hairColor}`} /><span className="avatar-preview-head" /><span className={`avatar-preview-body outfit-${avatarForm.outfitColor}`} /></div><div className="avatar-tag"><span>{avatarForm.displayName || "Reader"}</span><small>Booklane Library</small></div></div><div className="avatar-controls"><label>Display name tag<input value={avatarForm.displayName} onChange={event => setAvatarForm({ ...avatarForm, displayName: event.target.value })} /></label><label>Skin tone<select value={avatarForm.skinTone} onChange={event => setAvatarForm({ ...avatarForm, skinTone: event.target.value })}><option value="warm">Warm</option><option value="light">Light</option><option value="deep">Deep</option></select></label><label>Hair color<select value={avatarForm.hairColor} onChange={event => setAvatarForm({ ...avatarForm, hairColor: event.target.value })}><option value="brown">Brown</option><option value="black">Black</option><option value="gold">Gold</option></select></label><label>Outfit color<select value={avatarForm.outfitColor} onChange={event => setAvatarForm({ ...avatarForm, outfitColor: event.target.value })}><option value="sage">Sage</option><option value="coral">Coral</option><option value="deep">Deep green</option></select></label><button className="save-button" disabled={avatarMutation.isPending} onClick={() => avatarMutation.mutate(avatarForm)}><Save size={15} /> Save avatar</button></div></div><div className="profile-callout avatar-note"><Globe2 size={17} /><div><strong>One avatar, every room</strong><span>This saved configuration is the identity tag the future 3D Library client can use when you enter a regional room.</span></div></div></section>}

          {activeTab === "security" && <section className="profile-panel-grid security-grid"><div className="profile-panel"><div className="panel-heading"><div><span className="panel-kicker">Account protection</span><h2>Keep access clear.</h2></div></div><div className="security-row"><div className="security-icon"><KeyRound size={18} /></div><div><strong>Password</strong><span>Booklane currently uses platform OAuth sessions; no local password is stored here.</span></div><button className="outline-small" disabled>Managed by provider</button></div><div className="security-row"><div className="security-icon"><ShieldCheck size={18} /></div><div><strong>Active session</strong><span>This browser session is protected by a secure HttpOnly cookie.</span></div><span className="connected-lock"><Check size={14} /> Current</span></div><div className="security-row"><div className="security-icon"><Chrome size={18} /></div><div><strong>Google connection</strong><span>{googleConnected ? "Google is available as a connected identity." : "Google is not connected to this profile."}</span></div></div></div><div className="profile-panel logout-panel"><LogOut size={27} /><h2>Ready to leave?</h2><p>Sign out of this Booklane browser session. Your saved data stays in your account.</p><button className="logout-button" onClick={() => auth.logout().then(() => { window.location.href = "/"; })}><LogOut size={15} /> Sign out</button></div></section>}
        </section>
      </div>
    </main>
  );
}

function EmptyState({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return <div className="profile-empty"><div className="empty-icon">{icon}</div><strong>{title}</strong><span>{body}</span></div>;
}
