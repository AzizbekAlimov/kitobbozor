import { BookOpen, Check, ChevronLeft, Chrome, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { LanguageSwitcher, useI18n } from "@/i18n";

export default function Login() {
  const { isAuthenticated, loading } = useAuth();
  const { t } = useI18n();
  const isRegister = typeof window !== "undefined" && window.location.pathname === "/register";

  if (isAuthenticated) {
    window.location.replace("/profile");
    return null;
  }

  return (
    <main className="auth-shell">
      <div className="auth-language"><LanguageSwitcher /></div>
      <div className="auth-orbit auth-orbit-one" />
      <div className="auth-orbit auth-orbit-two" />
      <section className="auth-card">
        <Link href="/" className="auth-back"><ChevronLeft size={15} /> {t("back")}</Link>
        <div className="auth-brand"><span className="brand-mark"><BookOpen size={20} /></span><span>booklane</span></div>
        <span className="kicker">{isRegister ? t("heroEyebrow") : t("marketplace")}</span>
        <h1>{isRegister ? (t("language") === "Til" ? "Hisobingizni yarating." : t("language") === "Язык" ? "Создайте аккаунт." : "Create your account.") : (t("language") === "Til" ? "Xush kelibsiz." : t("language") === "Язык" ? "С возвращением." : "Welcome back.")}</h1>
        <p className="auth-lede">{t("heroText")}</p>

        <button className="google-login-btn" disabled={loading} onClick={() => startLogin("google", "/profile")}>
          <Chrome size={18} /> Continue with Google <span />
        </button>
        <button className="manus-login-btn" disabled={loading} onClick={() => startLogin("manus", "/profile")}>
          <ShieldCheck size={17} /> Continue with Manus
        </button>
        <div className="auth-divider"><span>{t("security")}</span></div>
        <ul className="auth-points">
          <li><Check size={15} /> {t("googleConnected")}</li>
          <li><Check size={15} /> {t("account")} {t("personal")}</li>
          <li><Check size={15} /> {t("signedIn")}</li>
        </ul>
        <p className="auth-switch">{isRegister ? "Already have an account?" : "New to Booklane?"} <Link href={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link></p>
        <p className="auth-note">Google sign-in opens in a full browser tab. This is required by Google for secure OAuth consent.</p>
      </section>
    </main>
  );
}
