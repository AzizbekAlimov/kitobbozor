import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Heart, MapPin, Package, ShoppingBag, Star, UserRound } from "lucide-react";
import { Link, useLocation, useRoute } from "wouter";
import { toast } from "sonner";
import { LanguageSwitcher, useI18n } from "@/i18n";
import { useCart } from "@/cart";
import { formatPrice, getBook } from "@/data/books";

export default function ProductDetail() {
  const [, params] = useRoute("/books/:slug");
  const [, navigate] = useLocation();
  const { t } = useI18n();
  const { add, count } = useCart();
  const book = params?.slug ? getBook(params.slug) : undefined;
  if (!book) return <main className="product-not-found"><Link href="/" className="admin-back"><ArrowLeft size={14} /> {t("backShopping")}</Link><h1>{t("bookNotFound")}</h1></main>;
  const addBook = () => { add(book); toast.success(`${book.title} — ${t("addedToBag")}`); };
  return <main className="product-page">
    <header className="product-topbar"><Link href="/" className="brand"><span className="brand-mark"><BookOpen size={18} /></span><span>booklane</span></Link><div className="product-actions"><LanguageSwitcher /><button className="icon-btn" aria-label={t("account")} onClick={() => navigate("/profile")}><UserRound size={19} /></button><button className="bag-btn" aria-label={t("bag")} onClick={() => navigate("/")}><ShoppingBag size={18} /><span>{count}</span></button></div></header>
    <div className="product-content"><Link href="/" className="product-back"><ArrowLeft size={15} /> {t("backShopping")}</Link><div className="product-layout"><div className="product-cover" style={{ backgroundColor: book.tone }}><img src={book.cover} alt={book.title} /></div><section className="product-info"><span className="kicker">{book.tag}</span><h1>{book.title}</h1><p className="product-author">{t("by")} {book.author}</p><div className="product-rating"><Star size={16} fill="currentColor" /> {book.rating} <span>·</span> {t("verifiedReviews")}</div><p className="product-description">{book.description}</p><div className="product-facts"><div><span>{t("condition")}</span><strong><CheckCircle2 size={15} /> {book.condition}</strong></div><div><span>{t("availability")}</span><strong><Package size={15} /> {book.stock} {t("copiesLeft")}</strong></div></div><div className="product-price"><strong>{formatPrice(book.price)} <small>UZS</small></strong><del>{formatPrice(book.oldPrice)} UZS</del></div><div className="product-buttons"><button className="checkout-primary" onClick={addBook}>{t("addToBag")} <ShoppingBag size={16} /></button><button className="product-wishlist" aria-label={t("save")}><Heart size={18} /></button></div><div className="seller-card"><div className="seller-avatar"><UserRound size={18} /></div><div><span>{t("soldBy")}</span><strong>{book.seller}</strong><small><MapPin size={12} /> {book.sellerLocation} · {t("verifiedSeller")}</small></div><ArrowRight size={16} /></div></section></div></div>
  </main>;
}
