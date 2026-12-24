import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, Box, CheckCircle2, ChevronDown, Compass, Heart, Library, MapPin, Menu, Package, Search, ShieldCheck, ShoppingBag, Sparkles, Star, UserRound, X } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { LanguageSwitcher, isValidUzPhone, normalizeUzPhone, regionLabel, regionOptions, useI18n } from "@/i18n";
import { useCart } from "@/cart";
import { books, formatPrice } from "@/data/books";
import { trpc } from "@/lib/trpc";

const categories = [
  { label: "fiction", count: "1,240", image: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=700&q=85" },
  { label: "nonfiction", count: "860", image: "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=700&q=85" },
  { label: "academic", count: "2,130", image: "https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=700&q=85" },
  { label: "children", count: "640", image: "https://images.unsplash.com/photo-1606092195730-5d7b9af1efc5?auto=format&fit=crop&w=700&q=85" },
];

export default function Home() {
  const { t, language } = useI18n();
  const { items, count, subtotal, add, remove, decrease, clear } = useCart();
  const [search, setSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [region, setRegion] = useState("tashkent-city");
  const [liked, setLiked] = useState<string[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"books" | "library">("books");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"payme" | "click" | "uzumpay">("payme");
  const [checkoutPhone, setCheckoutPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [checkoutName, setCheckoutName] = useState("");
  const [checkoutAddress, setCheckoutAddress] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [orderId, setOrderId] = useState<number | null>(null);
  const deliveryFee = items.length ? 18000 : 0;
  const total = subtotal + deliveryFee;
  const createTestOrder = trpc.orders.createTest.useMutation({
    onSuccess: order => { setOrderNumber(order.orderNumber); setOrderId(order.id); setOrderPlaced(true); },
    onError: error => { if (error.data?.code === "UNAUTHORIZED") window.location.href = "/login?returnTo=%2F"; else toast.error(error.message); },
  });
  const cancelTestOrder = trpc.orders.cancelTest.useMutation({
    onSuccess: () => { clear(); setOrderId(null); setOrderPlaced(false); setCheckoutOpen(false); toast.success(t("orderCancelled")); },
    onError: error => toast.error(error.message),
  });
  useEffect(() => {
    const sectionIds = ["discover", "bestsellers", "categories", "library"];
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".desktop-nav a, .mobile-menu a"));
    const updateActiveLink = () => {
      const offset = window.scrollY + 130;
      let current = sectionIds[0];
      for (const id of sectionIds) {
        const section = document.getElementById(id);
        if (section && section.offsetTop <= offset) current = id;
      }
      links.forEach(link => link.classList.toggle("active", link.getAttribute("href") === `#${current}`));
    };
    const onClick = (event: Event) => {
      const link = event.currentTarget as HTMLAnchorElement;
      const href = link.getAttribute("href");
      if (!href?.startsWith("#")) return;
      const target = document.getElementById(href.slice(1));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.replaceState(null, "", href);
      links.forEach(item => item.classList.toggle("active", item === link || item.getAttribute("href") === href));
      setMenuOpen(false);
    };
    links.forEach(link => link.addEventListener("click", onClick));
    updateActiveLink();
    window.addEventListener("scroll", updateActiveLink, { passive: true });
    return () => {
      links.forEach(link => link.removeEventListener("click", onClick));
      window.removeEventListener("scroll", updateActiveLink);
    };
  }, [menuOpen]);
  const filteredBooks = useMemo(() => {
    const query = (searchQuery || search).trim().toLowerCase();
    return !query ? books : books.filter(book => `${book.title} ${book.author}`.toLowerCase().includes(query));
  }, [search, searchQuery]);
  const addToCart = (book: typeof books[number]) => { add(book); toast.success(`${book.title} — ${t("addedToBag")}`); };
  const openCheckout = () => { if (!count) { toast.info(t("emptyBag")); return; } setOrderPlaced(false); setOrderNumber(""); setOrderId(null); setPhoneError(""); setCheckoutOpen(true); };
  const toggleLike = (slug: string) => setLiked(current => current.includes(slug) ? current.filter(item => item !== slug) : [...current, slug]);

  return <div className="booklane-app">
    <div className="topline"><div className="container topline-inner"><span><Sparkles size={14} /> {t("topline")}</span><span className="topline-right"><MapPin size={14} /> {t("deliveryTo")} <strong>{regionLabel(region, language)}</strong> <ChevronDown size={13} /></span></div></div>
    <header className="site-header"><div className="container header-inner"><Link className="brand" href="/" aria-label="Booklane home"><span className="brand-mark"><BookOpen size={19} /></span><span>booklane</span></Link><nav className="desktop-nav" aria-label={t("mainNavigation")}><a className="active" href="#discover">{t("discover")}</a><a href="#bestsellers">{t("bestsellers")}</a><a href="#categories">{t("categories")}</a><a href="#library">{t("library")} <span className="new-pill">{t("new")}</span></a></nav><div className="header-actions"><button className="icon-btn" aria-label={t("search")} onClick={() => document.getElementById("book-search")?.focus()}><Search size={19} /></button><Link className="icon-btn desktop-only" href="/profile" aria-label={t("account")}><UserRound size={19} /></Link><LanguageSwitcher /><button className="bag-btn" aria-label={t("bag")} onClick={openCheckout}><ShoppingBag size={18} /><span>{count}</span></button><button className="menu-btn" aria-label={t("openMenu")} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button></div></div>{menuOpen && <div className="mobile-menu"><a href="#discover" onClick={() => setMenuOpen(false)}>{t("discover")}</a><a href="#bestsellers" onClick={() => setMenuOpen(false)}>{t("bestsellers")}</a><a href="#categories" onClick={() => setMenuOpen(false)}>{t("categories")}</a><a href="#library" onClick={() => setMenuOpen(false)}>{t("library")}</a></div>}</header>
    <main id="top">
      <section className="hero container" id="discover"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> {t("heroEyebrow")}</div><h1>{t("heroHeadingFirst")}<br /><em>{t("heroHeadingSecond")}</em></h1><p>{t("heroText")}</p><form className="hero-search" onSubmit={event => { event.preventDefault(); const query = search.trim(); setSearchQuery(query); document.getElementById("bestsellers")?.scrollIntoView({ behavior: "smooth", block: "start" }); toast.success(query ? `${t("showingResults")} “${query}”` : t("search")); }}><Search size={20} /><input id="book-search" value={search} onChange={event => { setSearch(event.target.value); setSearchQuery(""); }} placeholder={t("searchPlaceholder")} /><button type="submit">{t("search")}</button></form><div className="hero-meta"><span><ShieldCheck size={15} /> {t("verifiedSellers")}</span><span><Package size={15} /> {t("regionalDelivery")}</span><span><Box size={15} /> {t("bookOnly")}</span></div></div><div className="hero-art" aria-label={t("libraryArtwork")}><div className="sun-disc" /><div className="arch arch-one" /><div className="arch arch-two" /><div className="book-stack stack-one"><div>THE<br />CREATIVE<br />ACT</div></div><div className="book-stack stack-two"><div>THE<br />MIDNIGHT<br />LIBRARY</div></div><div className="book-stack stack-three"><div>O'TKAN<br />KUNLAR</div></div><div className="plant"><span /><i /><b /><b /><b /></div><div className="art-label">{t("curatedReads")}</div></div></section>
      <section className="trust-strip"><div className="container trust-inner"><span>{t("marketplace")}</span><div><ShieldCheck size={18} /> {t("verifiedSellers")}</div><div><Library size={18} /> {t("bookOnly")}</div><div><MapPin size={18} /> {t("regionalDelivery")}</div></div></section>
      <section className="section container" id="bestsellers"><div className="section-heading"><div><span className="kicker">{t("handpicked")}</span><h2>{t("booksWorthFirst")}<br /><em>{t("booksWorthSecond")}</em></h2></div><a className="text-link" href="#all-books">{t("viewAll")} <ArrowRight size={17} /></a></div><div className="tab-row"><button className={activeTab === "books" ? "selected" : ""} onClick={() => setActiveTab("books")}>{t("popular")}</button><button className={activeTab === "library" ? "selected" : ""} onClick={() => setActiveTab("library")}>{t("fresh")}</button></div><div className="book-grid">{filteredBooks.length ? filteredBooks.map(book => <article className="book-card" key={book.slug}><Link href={`/books/${book.slug}`} className="cover-wrap" style={{ backgroundColor: book.tone }}><img src={book.cover} alt={book.title} /><span className="book-tag">{book.tag}</span></Link><div className="book-info"><div className="book-title-row"><div><Link href={`/books/${book.slug}`}><h3>{book.title}</h3></Link><p>{book.author}</p></div><span className="rating"><Star size={13} fill="currentColor" /> {book.rating}</span></div><div className="price-row"><div><strong>{formatPrice(book.price)} <small>UZS</small></strong><del>{formatPrice(book.oldPrice)}</del></div><div className="book-card-actions"><button className={`heart-btn ${liked.includes(book.slug) ? "liked" : ""}`} onClick={() => toggleLike(book.slug)} aria-label={`${t("save")} ${book.title}`}><Heart size={17} fill={liked.includes(book.slug) ? "currentColor" : "none"} /></button><button className="add-btn" onClick={() => addToCart(book)}>{t("add")} <span>+</span></button></div></div></div></article>) : <div className="search-empty"><Search size={18} /><strong>{t("noSearchResults")}</strong><span>{t("tryAnotherSearch")}</span></div>}</div></section>
      <section className="library-banner container" id="library"><div className="library-copy"><div className="kicker light">{t("libraryKicker")}</div><h2>{t("libraryHeadingFirst")}<br /><em>{t("libraryHeadingSecond")}</em></h2><p>{t("libraryText")}</p><button className="light-btn" onClick={() => toast.success(t("librarySoon"))}>{t("enterLibrary")} <ArrowRight size={17} /></button><div className="library-stats"><span><strong>12k+</strong> {t("booksShelved")}</span><span><strong>14</strong> {t("regionalRooms")}</span></div></div><div className="library-scene"><div className="scene-glow" /><div className="scene-arch" /><div className="scene-floor" /><div className="shelf shelf-left"><i /><i /><i /><i /><i /></div><div className="shelf shelf-right"><i /><i /><i /><i /><i /></div><div className="scene-table" /><div className="avatar"><span className="avatar-head" /><span className="avatar-body" /></div><div className="scene-pin"><Compass size={14} /> Shelf A-12 <b>•</b> IT & Business</div></div></section>
      <section className="section container category-section" id="categories"><div className="section-heading"><div><span className="kicker">{t("findYourCorner")}</span><h2>{t("browseBy")} <em>{t("mood")}</em></h2></div><button className="round-arrow" aria-label={t("nextCategories")}><ArrowRight size={18} /></button></div><div className="category-grid">{categories.map(category => <a className="category-card" href="#bestsellers" key={category.label}><img src={category.image} alt="" /><div className="category-overlay" /><div className="category-copy"><h3>{t(category.label)}</h3><span>{category.count} {t("books")} <ArrowRight size={14} /></span></div></a>)}</div></section>
      <section className="seller-cta"><div className="container seller-inner"><div className="seller-icon"><Box size={25} /></div><div><span className="kicker">{t("sellerKicker")}</span><h2>{t("sellerHeadingFirst")} <em>{t("sellerHeadingSecond")}</em></h2><p>{t("sellerText")}</p></div><button className="outline-btn" onClick={() => toast.info(t("sellerSoon"))}>{t("becomeSeller")} <ArrowRight size={17} /></button></div></section>
    </main>
    <footer><div className="container footer-inner"><div><Link className="brand footer-brand" href="/"><span className="brand-mark"><BookOpen size={18} /></span><span>booklane</span></Link><p>{t("heroTitle")}</p></div><div className="footer-links"><div><strong>{t("marketplace")}</strong><a href="#bestsellers">{t("bestsellers")}</a><a href="#categories">{t("categories")}</a><a href="#library">{t("library")}</a></div><div><strong>Booklane</strong><a href="#seller">{t("becomeSeller")}</a><a href="#help">{t("helpCenter")}</a><a href="#about">{t("aboutUs")}</a></div><div><strong>{t("regionalDelivery")}</strong><a href="#regions">{t("uzbekistan")}</a><a href="/profile">{t("orders")}</a><a href="#returns">{t("returns")}</a></div></div></div><div className="container footer-bottom"><span>© 2026 Booklane</span><span>{t("madeForReaders")}</span><label><MapPin size={13} /> {regionLabel(region, language)} <select aria-label={t("region")} value={region} onChange={event => setRegion(event.target.value)}>{regionOptions.map(r => <option key={r.key} value={r.key}>{r[language]}</option>)}</select></label></div></footer>
    {checkoutOpen && <div className="checkout-backdrop" role="dialog" aria-modal="true" aria-label={t("checkout")}><div className="checkout-sheet"><div className="checkout-header"><div><span className="kicker">{t("checkoutKicker")}</span><h2>{orderPlaced ? t("orderSuccess") : t("completeOrder")}</h2></div><button className="checkout-close" onClick={() => setCheckoutOpen(false)} aria-label={t("cancel")}><X size={20} /></button></div>{orderPlaced ? <div className="order-success"><div className="success-mark"><CheckCircle2 size={28} /></div><p>{t("testOrderReceived")} <strong>#{orderNumber}</strong> {t("through")} <strong>{paymentMethod === "payme" ? "Payme" : paymentMethod === "click" ? "Click" : "UzumPay"}</strong>. {t("noRealCharge")}</p><div className="order-timeline"><span className="done">{t("testPayment")}</span><span className="done">{t("orderPlaced")}</span><span>{t("orders")}</span></div><div className="order-actions"><button className="checkout-secondary" onClick={() => { clear(); setCheckoutOpen(false); }}>{t("backShopping")}</button>{orderId && <button className="checkout-cancel" onClick={() => cancelTestOrder.mutate({ orderId })} disabled={cancelTestOrder.isPending}>{cancelTestOrder.isPending ? t("cancelling") : t("cancelOrder")}</button>}</div></div> : <form onSubmit={event => { event.preventDefault(); if (!items.length) return; if (!isValidUzPhone(checkoutPhone)) { setPhoneError(t("invalidPhone")); return; } setPhoneError(""); createTestOrder.mutate({ region: regionLabel(region, "en"), totalAmount: total, paymentMethod, phone: checkoutPhone }); }}><div className="checkout-grid"><div className="checkout-fields"><label>{t("fullName")}<input required value={checkoutName} onChange={event => setCheckoutName(event.target.value)} placeholder={t("fullName")} /></label><label>{t("phone")}<input required type="tel" inputMode="tel" maxLength={17} value={checkoutPhone} onChange={event => { setPhoneError(""); setCheckoutPhone(normalizeUzPhone(event.target.value)); }} placeholder="+998 90 123 45 67" aria-invalid={Boolean(phoneError)} />{phoneError && <small className="field-error">{phoneError}</small>}</label><label>{t("region")}<select value={region} onChange={event => setRegion(event.target.value)}>{regionOptions.map(r => <option key={r.key} value={r.key}>{r[language]}</option>)}</select></label><label>{t("address")}<input required value={checkoutAddress} onChange={event => setCheckoutAddress(event.target.value)} placeholder={t("address")} /></label><div className="delivery-options"><span className="field-label">{t("deliveryMethod")}</span><label className="delivery-option"><input type="radio" name="delivery" defaultChecked /> <span><strong>{t("courier")}</strong><small>{t("tomorrow")} · 18,000 UZS</small></span></label><label className="delivery-option"><input type="radio" name="delivery" /> <span><strong>{t("pickup")}</strong><small>{t("inTwoDays")} · {t("free")}</small></span></label></div><div className="payment-methods"><span className="field-label">{t("payment")}</span><div className="payment-method-row">{([["payme", "Payme"], ["click", "Click"], ["uzumpay", "UzumPay"]] as const).map(([value, label]) => <button type="button" key={value} className={`payment-method ${paymentMethod === value ? "selected" : ""}`} onClick={() => setPaymentMethod(value)}>{label}<small>{t("sandbox")}</small></button>)}</div></div><div className="payment-note"><ShieldCheck size={16} /><span>{t("testNote")}</span></div></div><aside className="checkout-summary"><span className="summary-label">{t("bag")}</span><div className="cart-summary-items">{items.map(item => <div className="summary-book" key={item.book.slug}><img src={item.book.cover} alt={item.book.title} /><div><strong>{item.book.title}</strong><small>{item.book.author} · {item.quantity} {t("copies")}</small><div className="quantity-controls"><button type="button" onClick={() => decrease(item.book.slug)} aria-label={t("decrease")}>−</button><span>{item.quantity}</span><button type="button" onClick={() => add(item.book)} aria-label={t("increase")}>+</button><button type="button" className="remove-item" onClick={() => remove(item.book.slug)}>{t("remove")}</button></div></div><b>{formatPrice(item.book.price * item.quantity)}</b></div>)}</div><div className="summary-line"><span>{t("subtotal")}</span><span>{formatPrice(subtotal)} UZS</span></div><div className="summary-line"><span>{t("regionalDelivery")}</span><span>{formatPrice(deliveryFee)} UZS</span></div><div className="summary-total"><span>{t("total")}</span><strong>{formatPrice(total)} <small>UZS</small></strong></div><button className="checkout-primary" type="submit" disabled={createTestOrder.isPending || !items.length}>{createTestOrder.isPending ? t("saving") : t("placeOrder")} <ArrowRight size={16} /></button><button type="button" className="checkout-secondary checkout-cancel-button" onClick={() => setCheckoutOpen(false)}>{t("cancelShopping")}</button></aside></div></form>}</div></div>}
  </div>;
}
