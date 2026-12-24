import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type Language = "uz" | "ru" | "en";

const translations: Record<Language, Record<string, string>> = {
  uz: {
    language: "Til", marketplace: "Kitoblar bozori", back: "Booklane’ga qaytish", home: "Bosh sahifa",
    discover: "Kashf etish", bestsellers: "Mashhur kitoblar", categories: "Kategoriyalar", library: "3D kutubxona",
    account: "Profil", wishlist: "Istaklar ro‘yxati", bag: "Savatcha", search: "Qidirish", searchPlaceholder: "Kitob nomi, muallif yoki ISBN bo‘yicha qidiring",
    heroEyebrow: "Keyingi bobingiz shu yerdan boshlanadi", heroTitle: "Kitoblar uchun yaxshiroq joy.", heroText: "O‘zbekiston bo‘ylab mustaqil sotuvchilar va ishonchli kitob do‘konlaridan sevimli kitobingizni toping.",
    verifiedSellers: "Tasdiqlangan sotuvchilar", regionalDelivery: "Hududiy yetkazib berish", bookOnly: "Faqat kitoblar", handpicked: "Siz uchun tanlangan", booksWorth: "Joy ajratishga arziydigan kitoblar.",
    popular: "Haftaning mashhurlari", fresh: "Yangi kitoblar", add: "Qo‘shish", save: "Saqlash", viewAll: "Barchasini ko‘rish", enterLibrary: "3D kutubxonaga kirish",
    sellerTitle: "Kitoblaringizni ulashing", becomeSeller: "Sotuvchi bo‘lish", deliveryTo: "Yetkazib berish:",
    checkout: "Buyurtmani rasmiylashtirish", completeOrder: "Buyurtmani yakunlang", fullName: "To‘liq ism", phone: "Telefon raqami", region: "Viloyat / shahar", address: "Ko‘cha, bino va xonadon",
    deliveryMethod: "Yetkazib berish usuli", courier: "Kuryer orqali", pickup: "Olib ketish punkti", payment: "Test to‘lov usuli", sandbox: "Sandbox", testNote: "Test rejimi faol. Haqiqiy pul yechilmaydi.",
    placeOrder: "Test to‘lov va buyurtma berish", orderSuccess: "Buyurtmangiz yo‘lda", noRealCharge: "Haqiqiy to‘lov olinmadi.", backShopping: "Xaridni davom ettirish", invalidPhone: "Telefon raqamini +998 90 123 45 67 formatida kiriting.",
    personal: "Shaxsiy ma’lumotlar", orders: "Buyurtmalar va kuzatuv", addresses: "Saqlangan manzillar", reviews: "Istaklar va sharhlar", avatar: "3D kutubxona avatari", security: "Xavfsizlik va chiqish",
    signedIn: "Tizimga kirilgan", saveChanges: "O‘zgarishlarni saqlash", googleConnected: "Google profili ulangan", noOrders: "Hozircha buyurtmalar yo‘q", noAddresses: "Hozircha manzillar yo‘q", noWishlist: "Istaklar ro‘yxati bo‘sh", noReviews: "Hozircha sharhlar yo‘q",
    phoneVerification: "Tasdiqlash kerak", profilePhoto: "Profil rasmi URL manzili", displayName: "Ko‘rinadigan ism", skinTone: "Teri rangi", hairColor: "Soch rangi", outfitColor: "Kiyim rangi", saveAvatar: "Avatarni saqlash", signOut: "Chiqish",
  },
  ru: {
    language: "Язык", marketplace: "Книжный маркетплейс", back: "Назад в Booklane", home: "Главная",
    discover: "Обзор", bestsellers: "Бестселлеры", categories: "Категории", library: "3D библиотека", account: "Профиль", wishlist: "Избранное", bag: "Корзина", search: "Поиск", searchPlaceholder: "Название, автор или ISBN",
    heroEyebrow: "Ваша следующая глава начинается здесь", heroTitle: "Лучшее место для книг.", heroText: "Находите любимые книги у проверенных продавцов и книжных магазинов по всему Узбекистану.", verifiedSellers: "Проверенные продавцы", regionalDelivery: "Доставка по регионам", bookOnly: "Только книги", handpicked: "Подобрано для вас", booksWorth: "Книги, для которых стоит найти место.", popular: "Популярное", fresh: "Новинки", add: "Добавить", save: "Сохранить", viewAll: "Смотреть все", enterLibrary: "Войти в 3D библиотеку", sellerTitle: "Дайте книгам новую жизнь", becomeSeller: "Стать продавцом", deliveryTo: "Доставка в:",
    checkout: "Оформление заказа", completeOrder: "Завершите заказ", fullName: "Полное имя", phone: "Номер телефона", region: "Область / город", address: "Улица, дом и квартира", deliveryMethod: "Способ доставки", courier: "Курьерская доставка", pickup: "Пункт выдачи", payment: "Тестовый способ оплаты", sandbox: "Sandbox", testNote: "Тестовый режим. Реальные деньги не списываются.", placeOrder: "Тестовая оплата и заказ", orderSuccess: "Ваш заказ уже в пути", noRealCharge: "Реальная оплата не списывалась.", backShopping: "Вернуться к покупкам", invalidPhone: "Введите номер в формате +998 90 123 45 67.", personal: "Личные данные", orders: "Заказы и отслеживание", addresses: "Сохранённые адреса", reviews: "Избранное и отзывы", avatar: "Аватар 3D библиотеки", security: "Безопасность и выход", signedIn: "Вы вошли", saveChanges: "Сохранить изменения", googleConnected: "Google подключён", noOrders: "Заказов пока нет", noAddresses: "Адресов пока нет", noWishlist: "Избранное пусто", noReviews: "Отзывов пока нет", phoneVerification: "Требуется подтверждение", profilePhoto: "URL фото профиля", displayName: "Отображаемое имя", skinTone: "Тон кожи", hairColor: "Цвет волос", outfitColor: "Цвет одежды", saveAvatar: "Сохранить аватар", signOut: "Выйти",
  },
  en: {
    language: "Language", marketplace: "Marketplace", back: "Back to Booklane", home: "Home", discover: "Discover", bestsellers: "Bestsellers", categories: "Categories", library: "3D Library", account: "Account", wishlist: "Wishlist", bag: "Bag", search: "Search", searchPlaceholder: "Search by title, author, or ISBN", heroEyebrow: "Your next chapter starts here", heroTitle: "A better place for books.", heroText: "Find your next favorite read from independent sellers and trusted bookstores across Uzbekistan.", verifiedSellers: "Verified sellers", regionalDelivery: "Regional delivery", bookOnly: "Books only", handpicked: "Handpicked for you", booksWorth: "Books worth making space for.", popular: "Popular this week", fresh: "Fresh on the shelf", add: "Add", save: "Save", viewAll: "View all books", enterLibrary: "Enter the 3D Library", sellerTitle: "Give your shelves a second life", becomeSeller: "Become a seller", deliveryTo: "Delivery to:", checkout: "Checkout", completeOrder: "Complete your order", fullName: "Full name", phone: "Phone number", region: "Region / city", address: "Street, building, apartment", deliveryMethod: "Delivery method", courier: "Courier delivery", pickup: "Pickup point", payment: "Test payment method", sandbox: "Sandbox", testNote: "Test mode is active. No real money will be charged.", placeOrder: "Test payment & place order", orderSuccess: "Your order is on its way", noRealCharge: "No real payment was charged.", backShopping: "Back to shopping", invalidPhone: "Enter a valid number in the format +998 90 123 45 67.", personal: "Personal info", orders: "Orders & tracking", addresses: "Saved addresses", reviews: "Wishlist & reviews", avatar: "3D Library avatar", security: "Security & logout", signedIn: "Signed in", saveChanges: "Save changes", googleConnected: "Connected to Google", noOrders: "No orders yet", noAddresses: "No saved addresses", noWishlist: "Your wishlist is quiet", noReviews: "No reviews yet", phoneVerification: "Verification required", profilePhoto: "Profile photo URL", displayName: "Display name tag", skinTone: "Skin tone", hairColor: "Hair color", outfitColor: "Outfit color", saveAvatar: "Save avatar", signOut: "Sign out",
  },
};

export const regionOptions = [
  { key: "tashkent-city", uz: "Toshkent shahri", ru: "г. Ташкент", en: "Tashkent city" },
  { key: "andijan", uz: "Andijon viloyati", ru: "Андижанская область", en: "Andijan region" },
  { key: "bukhara", uz: "Buxoro viloyati", ru: "Бухарская область", en: "Bukhara region" },
  { key: "jizzakh", uz: "Jizzax viloyati", ru: "Джизакская область", en: "Jizzakh region" },
  { key: "kashkadarya", uz: "Qashqadaryo viloyati", ru: "Кашкадарьинская область", en: "Qashkadaryo region" },
  { key: "navoi", uz: "Navoiy viloyati", ru: "Навоийская область", en: "Navoi region" },
  { key: "namangan", uz: "Namangan viloyati", ru: "Наманганская область", en: "Namangan region" },
  { key: "samarkand", uz: "Samarqand viloyati", ru: "Самаркандская область", en: "Samarkand region" },
  { key: "surkhandarya", uz: "Surxondaryo viloyati", ru: "Сурхандарьинская область", en: "Surkhandarya region" },
  { key: "syrdarya", uz: "Sirdaryo viloyati", ru: "Сырдарьинская область", en: "Syrdarya region" },
  { key: "tashkent-region", uz: "Toshkent viloyati", ru: "Ташкентская область", en: "Tashkent region" },
  { key: "fergana", uz: "Farg‘ona viloyati", ru: "Ферганская область", en: "Fergana region" },
  { key: "khorezm", uz: "Xorazm viloyati", ru: "Хорезмская область", en: "Khorezm region" },
  { key: "karakalpakstan", uz: "Qoraqalpog‘iston Respublikasi", ru: "Республика Каракалпакстан", en: "Republic of Karakalpakstan" },
] as const;

export function regionLabel(key: string, language: Language) {
  return regionOptions.find(region => region.key === key)?.[language] ?? key;
}

export function normalizeUzPhone(value: string) {
  const digits = value.replace(/\D/g, "").replace(/^998/, "").slice(0, 9);
  if (!digits) return "";
  const groups = [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)].filter(Boolean);
  return `+998 ${groups.join(" ")}`;
}

export function isValidUzPhone(value: string) {
  return /^\+998 \d{2} \d{3} \d{2} \d{2}$/.test(value);
}

type I18nContextValue = { language: Language; setLanguage: (language: Language) => void; t: (key: string) => string };
const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => (typeof window !== "undefined" && (localStorage.getItem("booklane-language") as Language)) || "uz");
  const setLanguage = (next: Language) => { setLanguageState(next); localStorage.setItem("booklane-language", next); };
  const value = useMemo(() => ({ language, setLanguage, t: (key: string) => translations[language][key] ?? translations.en[key] ?? key }), [language]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used inside I18nProvider");
  return context;
}

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();
  return <label className="language-switcher"><span>{t("language")}</span><select aria-label={t("language")} value={language} onChange={event => setLanguage(event.target.value as Language)}><option value="uz">O‘zbekcha</option><option value="ru">Русский</option><option value="en">English</option></select></label>;
}
