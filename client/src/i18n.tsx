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

const extraTranslations: Record<Language, Record<string, string>> = {
  uz: {
    topline: "Kitoblar — ozgina sehr bilan yetkaziladi.", mainNavigation: "Asosiy navigatsiya", new: "Yangi", openMenu: "Menyuni ochish", heroHeadingFirst: "Kitoblar uchun", heroHeadingSecond: "yaxshiroq joy.", showingResults: "Natijalar ko‘rsatilmoqda:", noSearchResults: "Mos kitob topilmadi", tryAnotherSearch: "Boshqa nom yoki muallif bilan qidirib ko‘ring.", curatedReads: "Saralangan kitoblar / 2026", handpicked: "Siz uchun tanlangan", booksWorthFirst: "Joy ajratishga", booksWorthSecond: "arziydigan kitoblar.", libraryKicker: "Hikoyaga kiring", libraryHeadingFirst: "Sahifalar", libraryHeadingSecond: "orasidagi kutubxona.", libraryText: "Tirik 3D kutubxonada sayr qiling, haqiqiy javonlardan kitob toping va xonadan chiqmasdan xarid qiling.", librarySoon: "3D kutubxona tez orada ochiladi", booksShelved: "javondagi kitob", regionalRooms: "hududiy xona", findYourCorner: "O‘z burchagingizni toping", browseBy: "Kayfiyat bo‘yicha", mood: "tanlang.", nextCategories: "Keyingi kategoriyalar", sellerKicker: "Ulashadigan kitoblaringiz bormi?", sellerHeadingFirst: "Javonlaringizga", sellerHeadingSecond: "ikkinchi hayot bering.", sellerText: "Tasdiqlangan sotuvchilar hamjamiyatiga qo‘shiling.", sellerSoon: "Sotuvchi ro‘yxatdan o‘tishi tez orada mavjud bo‘ladi", helpCenter: "Yordam markazi", aboutUs: "Biz haqimizda", uzbekistan: "O‘zbekiston", returns: "Qaytarish", madeForReaders: "O‘zbekistondagi kitobxonlar uchun", fiction: "Badiiy adabiyot", nonfiction: "Non-badiiy", academic: "Ilmiy", children: "Bolalar", books: "kitob", by: "Muallif:", verifiedReviews: "tasdiqlangan sharh", condition: "Holati", availability: "Mavjudligi", copiesLeft: "dona qoldi", addToBag: "Savatchaga qo‘shish", addedToBag: "savatchaga qo‘shildi", soldBy: "Sotuvchi", verifiedSeller: "tasdiqlangan sotuvchi", bookNotFound: "Kitob topilmadi", emptyBag: "Savatchangiz bo‘sh", copies: "nusxa", decrease: "Kamaytirish", increase: "Ko‘paytirish", remove: "O‘chirish", subtotal: "Oraliq summa", total: "Jami", saving: "Saqlanmoqda…", cancel: "Bekor qilish", cancelShopping: "Xaridni bekor qilish", cancelOrder: "Buyurtmani bekor qilish", cancelling: "Bekor qilinmoqda…", orderCancelled: "Buyurtma bekor qilindi", checkoutKicker: "Booklane buyurtmasi · Sandbox", testOrderReceived: "Test buyurtma qabul qilindi", through: "orqali", testPayment: "Test to‘lovi", orderPlaced: "Buyurtma berildi", tomorrow: "Ertaga", inTwoDays: "2 kunda", free: "Bepul"
  },
  ru: {
    topline: "Книги доставляются с особой заботой.", mainNavigation: "Главная навигация", new: "Новинка", openMenu: "Открыть меню", heroHeadingFirst: "Лучшее место", heroHeadingSecond: "для книг.", showingResults: "Результаты для:", noSearchResults: "Подходящих книг не найдено", tryAnotherSearch: "Попробуйте другое название или имя автора.", curatedReads: "Подборка / 2026", handpicked: "Подобрано для вас", booksWorthFirst: "Книги, которым", booksWorthSecond: "стоит найти место.", libraryKicker: "Войдите в историю", libraryHeadingFirst: "Библиотека", libraryHeadingSecond: "между страниц.", libraryText: "Гуляйте по живой 3D библиотеке, находите книги на настоящих полках и покупайте их прямо из комнаты.", librarySoon: "3D библиотека скоро откроется", booksShelved: "книг на полках", regionalRooms: "региональных комнат", findYourCorner: "Найдите свой уголок", browseBy: "Выбирайте по", mood: "настроению.", nextCategories: "Следующие категории", sellerKicker: "Есть книги, которыми хочется поделиться?", sellerHeadingFirst: "Подарите полкам", sellerHeadingSecond: "вторую жизнь.", sellerText: "Присоединяйтесь к сообществу проверенных продавцов.", sellerSoon: "Регистрация продавца скоро будет доступна", helpCenter: "Центр помощи", aboutUs: "О нас", uzbekistan: "Узбекистан", returns: "Возвраты", madeForReaders: "Для читателей Узбекистана", fiction: "Художественная литература", nonfiction: "Нон-фикшн", academic: "Учебные", children: "Детские", books: "книг", by: "Автор:", verifiedReviews: "проверенный отзыв", condition: "Состояние", availability: "Наличие", copiesLeft: "осталось", addToBag: "В корзину", addedToBag: "добавлена в корзину", soldBy: "Продавец", verifiedSeller: "проверенный продавец", bookNotFound: "Книга не найдена", emptyBag: "Корзина пуста", copies: "экз.", decrease: "Уменьшить", increase: "Увеличить", remove: "Удалить", subtotal: "Промежуточная сумма", total: "Итого", saving: "Сохранение…", cancel: "Отмена", cancelShopping: "Отменить покупку", cancelOrder: "Отменить заказ", cancelling: "Отмена…", orderCancelled: "Заказ отменён", checkoutKicker: "Заказ Booklane · Sandbox", testOrderReceived: "Тестовый заказ принят", through: "через", testPayment: "Тестовая оплата", orderPlaced: "Заказ оформлен", tomorrow: "Завтра", inTwoDays: "Через 2 дня", free: "Бесплатно"
  },
  en: {
    topline: "Books, delivered with a little more magic.", mainNavigation: "Main navigation", new: "New", openMenu: "Open menu", heroHeadingFirst: "A better place", heroHeadingSecond: "for books.", showingResults: "Showing results for:", noSearchResults: "No matching books found", tryAnotherSearch: "Try another title or author.", curatedReads: "Curated reads / 2026", handpicked: "Handpicked for you", booksWorthFirst: "Books worth making", booksWorthSecond: "space for.", libraryKicker: "Step inside the story", libraryHeadingFirst: "Meet the library", libraryHeadingSecond: "between the pages.", libraryText: "Wander through a living 3D library, find books on real shelves, and buy your next read without leaving the room.", librarySoon: "The 3D Library is opening soon", booksShelved: "books shelved", regionalRooms: "regional rooms", findYourCorner: "Find your corner", browseBy: "Browse by", mood: "mood.", nextCategories: "Next categories", sellerKicker: "Have books to share?", sellerHeadingFirst: "Give your shelves a", sellerHeadingSecond: "second life.", sellerText: "Join a growing community of verified booksellers.", sellerSoon: "Seller registration is coming next", helpCenter: "Help center", aboutUs: "About us", uzbekistan: "Uzbekistan", returns: "Returns", madeForReaders: "Made for readers, in Uzbekistan", fiction: "Fiction", nonfiction: "Non-fiction", academic: "Academic", children: "Children", books: "books", by: "By", verifiedReviews: "verified review", condition: "Condition", availability: "Availability", copiesLeft: "copies left", addToBag: "Add to bag", addedToBag: "added to your bag", soldBy: "Sold by", verifiedSeller: "verified seller", bookNotFound: "Book not found", emptyBag: "Your bag is empty", copies: "copy", decrease: "Decrease", increase: "Increase", remove: "Remove", subtotal: "Subtotal", total: "Total", saving: "Saving…", cancel: "Cancel", cancelShopping: "Cancel shopping", cancelOrder: "Cancel order", cancelling: "Cancelling…", orderCancelled: "Order cancelled", checkoutKicker: "Booklane checkout · Sandbox", testOrderReceived: "Your test order", through: "was received through", testPayment: "Test payment", orderPlaced: "Order placed", tomorrow: "Tomorrow", inTwoDays: "In 2 days", free: "Free"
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
  const value = useMemo(() => ({ language, setLanguage, t: (key: string) => translations[language][key] ?? extraTranslations[language][key] ?? translations.en[key] ?? extraTranslations.en[key] ?? key }), [language]);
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
