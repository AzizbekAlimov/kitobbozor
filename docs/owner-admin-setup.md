# `OWNER_OPEN_ID` ni serverda sozlash

Booklane Admin Dashboard faqat loyiha yaratuvchisiga ochilishi uchun server `OWNER_OPEN_ID` muhit o‘zgaruvchisini tekshiradi. Dashboard va admin API’lari foydalanuvchining `openId` qiymatini shu konfiguratsiya bilan solishtiradi.

`OWNER_OPEN_ID` email manzili emas. U Manus autentifikatsiya tizimidagi foydalanuvchining aniq `openId` identifikatoridir.

## 1. Creator `openId` qiymatini aniqlash

Creator akkaunt bilan Booklane’ga kiring. Authenticated session mavjud bo‘lgan holda quyidagi tRPC endpoint javobida `openId` maydonini toping:

```text
GET /api/trpc/auth.me?batch=1&input=%7B%220%22%3A%7B%22json%22%3Anull%7D%7D
```

Javobdagi qiymat quyidagi ko‘rinishda bo‘ladi:

```json
{
  "id": 390001,
  "openId": "CREATOR_OPEN_ID",
  "name": "Creator name",
  "role": "admin",
  "accountRole": "ADMIN"
}
```

`OWNER_OPEN_ID` uchun faqat `openId` qiymatini oling. `email`, `id`, `name`, `role` yoki Google provider ID qiymatlarini qo‘ymang.

Agar endpoint `401` qaytarsa, avval Booklane’da creator akkaunt bilan login qiling. `openId` qiymatini public chatga yoki frontend kodiga joylamang.

## 2. Local development muhitida sozlash

Loyiha root papkasida `.env` faylini yarating. Faylni Git’ga commit qilmang.

```dotenv
OWNER_OPEN_ID=CREATOR_OPEN_ID
```

`CREATOR_OPEN_ID` o‘rniga creator akkauntdan olingan haqiqiy qiymatni yozing. Masalan, format quyidagicha bo‘ladi:

```dotenv
OWNER_OPEN_ID=owner_open_id_example
```

Yuqoridagi qiymat faqat format misolidir. Production yoki boshqa loyiha uchun uni ko‘chirib ishlatmang.

Serverni qayta ishga tushiring:

```bash
pnpm dev
```

Bir martalik terminal sessiyasi uchun `.env` o‘rniga shell environment ishlatish ham mumkin:

```bash
export OWNER_OPEN_ID='CREATOR_OPEN_ID'
pnpm dev
```

## 3. Production serverda sozlash

Production server yoki hosting boshqaruv panelining **Environment variables**, **Secrets** yoki **Runtime variables** bo‘limiga quyidagi juftlikni kiriting:

```text
Name:  OWNER_OPEN_ID
Value: CREATOR_OPEN_ID
```

Qiymatni build vaqtida frontendga joylamang. Bu o‘zgaruvchi faqat server runtime muhitida mavjud bo‘lishi kerak.

Docker ishlatilsa, qiymatni container runtime’iga bering:

```bash
docker run --env OWNER_OPEN_ID='CREATOR_OPEN_ID' booklane
```

Docker Compose ishlatilsa, secret qiymatini shell yoki hosting secret manager orqali bering. Haqiqiy qiymatni `docker-compose.yml` yoki repository ichidagi faylga yozmang:

```yaml
services:
  booklane:
    environment:
      OWNER_OPEN_ID: ${OWNER_OPEN_ID}
```

Server o‘zgaruvchisi qo‘shilgandan yoki o‘zgartirilgandan keyin application process’ini restart qiling. `OWNER_OPEN_ID` runtime’da o‘qiladi, lekin allaqachon ishlayotgan process yangi environment qiymatini restart qilmaguncha ko‘rmaydi.

## 4. Manus/Webdev Preview muhitida sozlash

Preview yoki server konfiguratsiyasidagi environment/secrets form orqali quyidagilarni saqlang:

```text
OWNER_OPEN_ID = CREATOR_OPEN_ID
```

Qiymatni chatga yubormang. Secret form yoki loyiha runtime konfiguratsiyasidan foydalaning. Saqlagandan keyin web serverni restart qiling yoki Preview’ni yangilang.

Agar bir nechta muhit bo‘lsa, har bir muhitda shu o‘zgaruvchi mavjudligini tekshiring:

- local development;
- Preview/staging;
- production.

## 5. Creator akkauntni qayta sinxronlash

`OWNER_OPEN_ID` birinchi marta qo‘shilganda mavjud user qatori darhol o‘zgarmasligi mumkin. Creator akkaunt bilan logout qiling va qayta login qiling.

Login sinxronlash jarayonida server creator `openId` sini aniqlaydi va foydalanuvchiga quyidagi application rollarini beradi:

```text
role=admin
accountRole=ADMIN
```

Oddiy foydalanuvchilar uchun bu qiymatlar avtomatik ravishda `BUYER` bo‘lib qoladi.

## 6. Sozlamani tekshirish

Creator akkaunt bilan login qilgandan keyin `auth.me` javobida quyidagilarni tekshiring:

```json
{
  "openId": "CREATOR_OPEN_ID",
  "role": "admin",
  "accountRole": "ADMIN"
}
```

Keyin quyidagi sahifani oching:

```text
/admin
```

Creator uchun Admin Dashboard ochiladi. Profile sahifasida **Admin dashboard** linki ham ko‘rinadi.

Server authorization’ni tekshirish uchun creator bo‘lmagan akkaunt bilan quyidagi xatti-harakat kutiladi:

- login qilmagan foydalanuvchi: `401 UNAUTHORIZED`;
- login qilgan oddiy foydalanuvchi: `403 FORBIDDEN`;
- `ADMIN` roli bor, lekin `openId` creator’nikiga teng bo‘lmagan foydalanuvchi: `403 FORBIDDEN`.

Frontend linkini yashirish xavfsizlik mexanizmi emas. Asosiy tekshiruv serverdagi creator-only tRPC procedure orqali bajariladi.

## 7. Muammolarni bartaraf etish

### Creator dashboard ochilmayapti

Quyidagilarni tekshiring:

1. `OWNER_OPEN_ID` nomi aynan shu ko‘rinishda yozilganini tekshiring.
2. Qiymatda qo‘shimcha bo‘sh joy yoki qo‘shtirnoq xatosi yo‘qligini tekshiring.
3. Qiymat creator akkauntning `openId` qiymatiga tengligini tekshiring.
4. Server process’ini restart qiling.
5. Creator akkaunt bilan logout/login qiling.
6. `auth.me` javobida `role: "admin"` va `accountRole: "ADMIN"` borligini tekshiring.

### Email qo‘yilgan

Email `OWNER_OPEN_ID` uchun yaroqli qiymat emas. `auth.me` javobidagi `openId` qiymatidan foydalaning.

### Foydalanuvchi noto‘g‘ri admin bo‘lib qolgan

Frontendda role’ni o‘zgartirishga urinmang. Server konfiguratsiyasida faqat haqiqiy creator `openId` qoldirilganini tekshiring. Keyin user session’ini yangilang va database role sync jarayonini qayta ishga tushiring.

### `OWNER_OPEN_ID` o‘rnatilmagan

Bunday holatda creator-only admin procedure hech bir foydalanuvchiga ruxsat bermaydi. Bu xavfsiz default hisoblanadi. To‘g‘ri creator `openId` qiymatini server muhitiga qo‘shing va process’ni restart qiling.

## 8. Xavfsizlik qoidalari

- `OWNER_OPEN_ID` ni frontend source code’ga yozmang.
- `OWNER_OPEN_ID` ni public Git repository’ga commit qilmang.
- Qiymatni chat, screenshot yoki public loglarda ko‘rsatmang.
- `OWNER_OPEN_ID` o‘rniga email yoki telefon raqam ishlatmang.
- Admin linkini yashirishni server authorization o‘rniga ishlatmang.
- `accountRole=ADMIN` ni qo‘lda frontenddan berib qo‘ymang.
- Environment qiymatini o‘zgartirgandan keyin serverni restart qiling.
