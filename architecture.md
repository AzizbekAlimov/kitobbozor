# Booklane architecture and design

## Product architecture

The project is a Vite React TypeScript frontend served by the existing Webdev full-stack starter. The current presentation layer is intentionally self-contained in `client/src/pages/Home.tsx` and `client/src/index.css`; future domain work should extract catalog, seller, order and library modules and add typed tRPC procedures against the managed database. The intended production split is marketplace UI + authenticated seller/admin surfaces + a React Three Fiber library client, backed by server-owned verification, moderation, payment and delivery workflows.

## Design direction

Three candidate styles considered: Quiet modern bookstore (0.62), Neo-library utilitarian (0.23), and Bright marketplace maximalism (0.15). Chosen direction: **Quiet modern bookstore**.

- **Design movement:** Contemporary editorial commerce with Japanese bookstore restraint and a soft, tactile library palette.
- **Core principles:** calm discovery, trust through small signals, visual warmth without clutter, and a clear contrast between the everyday shop and the magical 3D library.
- **Color philosophy:** paper and sage establish a familiar reading environment; coral acts as the ownable Booklane action color; deep green makes the library feel like a room worth entering.
- **Layout paradigm:** asymmetric editorial compositions, with copy-led left columns and scenic right-side moments rather than a rigid centered product grid.
- **Signature elements:** coral book-shaped logo mark, small uppercase shelf labels, and illustrated spatial-library scenes with warm arch geometry.
- **Interaction philosophy:** actions are light and immediate; add-to-bag, save, region selection and the library CTA respond with clear local feedback.
- **Animation:** restrained hover lift on covers, subtle image zoom on category cards, sticky frosted navigation and smooth anchor scrolling.
- **Typography system:** system sans for utility and legibility; Georgia-style serif italics for reflective, human reading moments.
- **Brand essence:** a more thoughtful place to find books, for curious readers who want local trust and global discovery. Personality: warm, curated, quietly optimistic.
- **Brand voice:** precise, human and lightly poetic. Example lines: “Books worth making space for.” / “Give your shelves a second life.”
- **Wordmark & logo:** lowercase wordmark paired with a rounded coral bookmark/book mark with a folded lower corner.
- **Signature brand color:** Booklane Coral `#DE7960`.

## Technical notes

The project keeps the managed server, database and Redis resources enabled. Authentication uses the existing platform OAuth/JWT implementation with `webdev_app_session` HttpOnly cookies and the enabled Google platform provider; OAuth callbacks support login and a CSRF-bound Google account-link flow. Protected profile procedures are served through tRPC and persist user profile fields, connected accounts, saved addresses, order timelines, wishlist items, reviews and 3D avatar preferences in the managed MySQL-compatible database. The Booklane RBAC role is stored separately as `accountRole` (`BUYER`, `SELLER`, `ADMIN`) so the starter's legacy auth role remains backward-compatible. The marketplace still uses remote Unsplash image URLs for representative editorial product imagery until the catalog and moderation pipeline are implemented.
