import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Box,
  ChevronDown,
  Compass,
  Heart,
  Library,
  MapPin,
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

const categories = [
  { label: "Fiction", count: "1,240 books", image: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=700&q=85" },
  { label: "Non-fiction", count: "860 books", image: "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=700&q=85" },
  { label: "Academic", count: "2,130 books", image: "https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=700&q=85" },
  { label: "Children", count: "640 books", image: "https://images.unsplash.com/photo-1606092195730-5d7b9af1efc5?auto=format&fit=crop&w=700&q=85" },
];

const books = [
  { title: "The Midnight Library", author: "Matt Haig", price: "89,000", oldPrice: "110,000", tag: "Bestseller", rating: "4.9", cover: "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=600&q=90", tone: "#c8d7d2" },
  { title: "O'tkan kunlar", author: "Abdulla Qodiriy", price: "42,000", oldPrice: "55,000", tag: "Uzbek classic", rating: "4.8", cover: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=600&q=90", tone: "#d9c9b4" },
  { title: "Atomic Habits", author: "James Clear", price: "119,000", oldPrice: "140,000", tag: "Popular", rating: "4.9", cover: "https://images.unsplash.com/photo-1589998059171-988d887df646?auto=format&fit=crop&w=600&q=90", tone: "#ded6c7" },
  { title: "The Creative Act", author: "Rick Rubin", price: "145,000", oldPrice: "170,000", tag: "New arrival", rating: "4.7", cover: "https://images.unsplash.com/photo-1511108690759-009324a90311?auto=format&fit=crop&w=600&q=90", tone: "#d0d6df" },
];

const regions = ["Tashkent city", "Samarkand", "Bukhara", "Fergana"];

export default function Home() {
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("Tashkent city");
  const [cart, setCart] = useState(0);
  const [liked, setLiked] = useState<number[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"books" | "library">("books");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"payme" | "click" | "uzumpay">("payme");

  const filteredBooks = useMemo(() => {
    if (!search.trim()) return books;
    return books.filter((book) => `${book.title} ${book.author}`.toLowerCase().includes(search.toLowerCase()));
  }, [search]);

  const addToCart = (title: string) => {
    setCart((value) => value + 1);
    toast.success(`${title} added to your bag`);
  };

  const toggleLike = (index: number) => {
    setLiked((current) => current.includes(index) ? current.filter((item) => item !== index) : [...current, index]);
  };

  return (
    <div className="booklane-app">
      <div className="topline">
        <div className="container topline-inner">
          <span><Sparkles size={14} /> Books, delivered with a little more magic.</span>
          <span className="topline-right"><MapPin size={14} /> Delivery to <strong>{region}</strong> <ChevronDown size={13} /></span>
        </div>
      </div>

      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="#top" aria-label="Booklane home"><span className="brand-mark"><BookOpen size={19} /></span><span>booklane</span></a>
          <nav className="desktop-nav" aria-label="Main navigation">
            <a className="active" href="#discover">Discover</a>
            <a href="#bestsellers">Bestsellers</a>
            <a href="#categories">Categories</a>
            <a href="#library">3D Library <span className="new-pill">New</span></a>
          </nav>
          <div className="header-actions">
            <button className="icon-btn" aria-label="Search" onClick={() => document.getElementById("book-search")?.focus()}><Search size={19} /></button>
            <button className="icon-btn desktop-only" aria-label="Wishlist"><Heart size={19} /></button>
            <button className="icon-btn desktop-only" aria-label="Account"><UserRound size={19} /></button>
            <button className="bag-btn" aria-label="Shopping bag" onClick={() => cart ? setCheckoutOpen(true) : toast.info("Your bag is empty")}><ShoppingBag size={18} /><span>{cart}</span></button>
            <button className="menu-btn" aria-label="Open menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
          </div>
        </div>
        {menuOpen && <div className="mobile-menu"><a href="#discover" onClick={() => setMenuOpen(false)}>Discover</a><a href="#bestsellers" onClick={() => setMenuOpen(false)}>Bestsellers</a><a href="#categories" onClick={() => setMenuOpen(false)}>Categories</a><a href="#library" onClick={() => setMenuOpen(false)}>3D Library</a></div>}
      </header>

      <main id="top">
        <section className="hero container" id="discover">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> Your next chapter starts here</div>
            <h1>A better place<br /><em>for books.</em></h1>
            <p>Find your next favorite read from independent sellers and trusted bookstores across Uzbekistan.</p>
            <div className="hero-search">
              <Search size={20} />
              <input id="book-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title, author, or ISBN" />
              <button onClick={() => toast.success(search ? `Showing results for “${search}”` : "Try searching for a title or author")}>Search</button>
            </div>
            <div className="hero-meta"><span><ShieldCheck size={15} /> Verified sellers</span><span><Package size={15} /> Regional delivery</span><span><Box size={15} /> Book-only marketplace</span></div>
          </div>
          <div className="hero-art" aria-label="A stack of books in a sunlit library">
            <div className="sun-disc" /><div className="arch arch-one" /><div className="arch arch-two" />
            <div className="book-stack stack-one"><div>THE<br />CREATIVE<br />ACT</div></div>
            <div className="book-stack stack-two"><div>THE<br />MIDNIGHT<br />LIBRARY</div></div>
            <div className="book-stack stack-three"><div>O'TKAN<br />KUNLAR</div></div>
            <div className="plant"><span /><i /><b /><b /><b /></div>
            <div className="art-label">Curated reads / 2026</div>
          </div>
        </section>

        <section className="trust-strip"><div className="container trust-inner"><span>What makes Booklane different</span><div><ShieldCheck size={18} /> Every seller verified</div><div><Library size={18} /> Books only, always</div><div><MapPin size={18} /> Delivered across Uzbekistan</div></div></section>

        <section className="section container" id="bestsellers">
          <div className="section-heading"><div><span className="kicker">Handpicked for you</span><h2>Books worth making<br /><em>space for.</em></h2></div><a className="text-link" href="#all-books">View all books <ArrowRight size={17} /></a></div>
          <div className="tab-row"><button className={activeTab === "books" ? "selected" : ""} onClick={() => setActiveTab("books")}>Popular this week</button><button className={activeTab === "library" ? "selected" : ""} onClick={() => setActiveTab("library")}>Fresh on the shelf</button></div>
          <div className="book-grid">{filteredBooks.map((book, index) => <article className="book-card" key={book.title}><div className="cover-wrap" style={{ backgroundColor: book.tone }}><img src={book.cover} alt={book.title} /><span className="book-tag">{book.tag}</span><button className={`heart-btn ${liked.includes(index) ? "liked" : ""}`} onClick={() => toggleLike(index)} aria-label={`Save ${book.title}`}><Heart size={17} fill={liked.includes(index) ? "currentColor" : "none"} /></button></div><div className="book-info"><div className="book-title-row"><div><h3>{book.title}</h3><p>{book.author}</p></div><span className="rating"><Star size={13} fill="currentColor" /> {book.rating}</span></div><div className="price-row"><div><strong>{book.price} <small>UZS</small></strong><del>{book.oldPrice}</del></div><button className="add-btn" onClick={() => addToCart(book.title)}>Add <span>+</span></button></div></div></article>)}</div>
        </section>

        <section className="library-banner container" id="library">
          <div className="library-copy"><div className="kicker light">Step inside the story</div><h2>Meet the library<br /><em>between the pages.</em></h2><p>Wander through a living 3D library. Find books on real shelves, meet fellow readers, and buy your next read without leaving the room.</p><button className="light-btn" onClick={() => toast.success("The 3D Library is opening soon")}>Enter the 3D Library <ArrowRight size={17} /></button><div className="library-stats"><span><strong>12k+</strong> books shelved</span><span><strong>14</strong> regional rooms</span></div></div>
          <div className="library-scene"><div className="scene-glow" /><div className="scene-arch" /><div className="scene-floor" /><div className="shelf shelf-left"><i /><i /><i /><i /><i /></div><div className="shelf shelf-right"><i /><i /><i /><i /><i /></div><div className="scene-table" /><div className="avatar"><span className="avatar-head" /><span className="avatar-body" /></div><div className="scene-pin"><Compass size={14} /> Shelf A-12 <b>•</b> IT & Business</div></div>
        </section>

        <section className="section container category-section" id="categories"><div className="section-heading"><div><span className="kicker">Find your corner</span><h2>Browse by <em>mood.</em></h2></div><button className="round-arrow" aria-label="Next categories"><ArrowRight size={18} /></button></div><div className="category-grid">{categories.map((cat) => <a className="category-card" href="#all-books" key={cat.label}><img src={cat.image} alt="" /><div className="category-overlay" /><div className="category-copy"><h3>{cat.label}</h3><span>{cat.count} <ArrowRight size={14} /></span></div></a>)}</div></section>

        <section className="seller-cta"><div className="container seller-inner"><div className="seller-icon"><Box size={25} /></div><div><span className="kicker">Have books to share?</span><h2>Give your shelves a <em>second life.</em></h2><p>Join a growing community of verified booksellers and reach readers everywhere.</p></div><button className="outline-btn" onClick={() => toast.info("Seller registration is coming next")}>Become a seller <ArrowRight size={17} /></button></div></section>
      </main>

      <footer><div className="container footer-inner"><div><a className="brand footer-brand" href="#top"><span className="brand-mark"><BookOpen size={18} /></span><span>booklane</span></a><p>Books find their people.</p></div><div className="footer-links"><div><strong>Explore</strong><a href="#bestsellers">Bestsellers</a><a href="#categories">Categories</a><a href="#library">3D Library</a></div><div><strong>Booklane</strong><a href="#seller">Sell with us</a><a href="#help">Help center</a><a href="#about">About us</a></div><div><strong>Delivery</strong><a href="#regions">Uzbekistan</a><a href="#tracking">Track an order</a><a href="#returns">Returns</a></div></div></div><div className="container footer-bottom"><span>© 2026 Booklane</span><span>Made for readers, in Uzbekistan</span><label><MapPin size={13} /> {region} <select aria-label="Select delivery region" value={region} onChange={(e) => setRegion(e.target.value)}>{regions.map((r) => <option key={r}>{r}</option>)}</select></label></div></footer>
      {checkoutOpen && <div className="checkout-backdrop" role="dialog" aria-modal="true" aria-label="Checkout"><div className="checkout-sheet"><div className="checkout-header"><div><span className="kicker">Booklane checkout · Test mode</span><h2>{orderPlaced ? "Your order is on its way." : "Complete your order."}</h2></div><button className="checkout-close" onClick={() => setCheckoutOpen(false)} aria-label="Close checkout"><X size={20} /></button></div>{orderPlaced ? <div className="order-success"><div className="success-mark"><ShieldCheck size={28} /></div><p>Test order <strong>#BL-2026-0418</strong> has been received through <strong>{paymentMethod === "payme" ? "Payme" : paymentMethod === "click" ? "Click" : "UzumPay"}</strong>. No real payment was charged.</p><div className="order-timeline"><span className="done">Test payment</span><span className="done">Order placed</span><span>Being packed</span></div><button className="checkout-primary" onClick={() => setCheckoutOpen(false)}>Back to shopping</button></div> : <form onSubmit={(event) => { event.preventDefault(); setOrderPlaced(true); }}><div className="checkout-grid"><div className="checkout-fields"><label>Full name<input required placeholder="Your full name" /></label><label>Phone number<input required type="tel" placeholder="+998 90 123 45 67" /></label><label>Delivery region<select value={region} onChange={(e) => setRegion(e.target.value)}>{regions.map((r) => <option key={r}>{r}</option>)}</select></label><label>Street and building<input required placeholder="Street, building, apartment" /></label><div className="delivery-options"><span className="field-label">Delivery method</span><label className="delivery-option"><input type="radio" name="delivery" defaultChecked /> <span><strong>Courier delivery</strong><small>Tomorrow · 18,000 UZS</small></span></label><label className="delivery-option"><input type="radio" name="delivery" /> <span><strong>Pickup point</strong><small>In 2 days · Free</small></span></label></div><div className="payment-methods"><span className="field-label">Test payment method</span><div className="payment-method-row">{([ ["payme", "Payme"], ["click", "Click"], ["uzumpay", "UzumPay"] ] as const).map(([value, label]) => <button type="button" key={value} className={`payment-method ${paymentMethod === value ? "selected" : ""}`} onClick={() => setPaymentMethod(value)}>{label}<small>Sandbox</small></button>)}</div></div><div className="payment-note"><ShieldCheck size={16} /><span>Test mode is active. No real money will be charged.</span></div></div><aside className="checkout-summary"><span className="summary-label">Your order</span><div className="summary-book"><img src={books[2].cover} alt="Atomic Habits" /><div><strong>Atomic Habits</strong><small>James Clear · 1 copy</small></div><b>119,000</b></div><div className="summary-line"><span>Subtotal</span><span>119,000 UZS</span></div><div className="summary-line"><span>Delivery</span><span>18,000 UZS</span></div><div className="summary-total"><span>Total</span><strong>137,000 <small>UZS</small></strong></div><button className="checkout-primary" type="submit">Test payment & place order <ArrowRight size={16} /></button></aside></div></form>}</div></div>}
    </div>
  );
}
