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

## Seller marketplace implementation plan

The seller domain is implemented in phases so that every UI action has a server-owned record and authorization rule:

1. **Catalog foundation:** add indexed `locations`, `listings`, and `listing_images` tables. A listing stores seller ownership, book metadata, condition, currency/price, location, moderation status, soft-delete state, and view/inquiry counters. Images store ordered object metadata and are limited to eight per listing.
2. **Seller workflow:** add protected tRPC procedures for draft creation/update, submit-for-moderation, seller-owned editing, price changes, image reorder, mark-sold, archive/restore where allowed, and soft delete. Status transitions are validated on the server rather than inferred from the client tab.
3. **Seller UI:** add stable `/sell` and `/my-listings` routes. The multi-step form persists drafts, validates Uzbek region/city combinations, compresses images in the browser, and reports upload/moderation states honestly. The dashboard reads real listing rows and exposes Active, Draft, Sold, Archived, and Rejected filters.
4. **Messaging:** add `conversations`, `messages`, and user notification records keyed to a listing and two distinct participants. History and read state are persisted through authenticated procedures. A WebSocket layer is attached to the existing HTTP server only when the runtime supports upgrade handling; reconnecting clients always hydrate from persisted history. Typing and presence are ephemeral and never treated as durable message data.
5. **Trust and operations:** add phone-OTP provider boundaries, image MIME/size checks, rate limits, profanity/spam checks, report/block records, and moderation audit events. Real SMS, AI moderation, push/email delivery, and production CDN credentials remain explicit integrations until configured and tested.

Ownership is checked using the authenticated user id on every mutation. A seller role does not grant access to another seller's rows, and buyer access to a conversation is restricted to the listing buyer/seller pair. Public listing reads expose only moderation-approved, non-deleted records. Storage keys are never accepted from the client as trusted URLs; the server validates content metadata and issues the configured storage URL.

## 3D Library, avatar and social runtime

The first 3D milestone stays inside the existing Vite/React application and is progressively enhanced: a Three.js scene renders the Grand Atrium, genre wings, reading lounges and Rare Books Vault from an enclosed hall with hardwood/parquet floor, paneled walls, baseboards, crown molding, arched windows, coffered ceiling, recessed warm fixtures, and reading zones. The supplied photorealistic interior reference is stored at `client/public/library/library-interior-reference.png` and is the visual QA target for warm walnut joinery, cream plaster, tall arched glazing, dense shelves, tables, chairs and brass lamps. Repeated book instances use `InstancedMesh` with shelf-local coordinates transformed into world space so every book stays on its shelf face; materials remain lightweight PBR-compatible and the lighting budget is one shadow-casting directional light plus hemisphere fill and restrained local reading lamps. Raycast book inspection, quality tiers, fixed `100dvw × 100dvh` rendering, `ResizeObserver` camera sizing, and renderer cleanup are required.

Movement reads `camera.getWorldDirection`, projects it to XZ and normalizes it; W/ArrowUp maps to positive forward, S/ArrowDown to negative forward, and strafe derives from `forward.cross(up)`. Pointer drag uses capture with direct yaw/pitch updates and pitch clamped to `[-1.2, 1.2]`. A zero-input frame explicitly zeros velocity, `dt` is capped at 0.05 seconds, keyboard/gamepad/touch input uses a 0.15 radial deadzone, and keyup, blur, visibility, pointer cancel, touchend and touchcancel clear active state. Proposed movement is checked against a player-radius AABB boundary and static shelf/table AABBs before applying X and Z independently, giving wall sliding without tunneling.

The realistic avatar system is a separate asset/runtime boundary rather than an image-only claim. `client/src/components/library/AvatarStudio.tsx` now owns a responsive Three.js turntable with capped pixel ratio, ResizeObserver sizing, pointer-capture rotation, PBR lighting, GLB loading from `/models/avatar-male.glb` and `/models/avatar-female.glb`, automatic idle animation selection when clips exist, and a truthful status badge. When a production GLB is unavailable, it renders an articulated male/female fallback with separate head, hair, torso, shoulder/elbow/wrist, hip/knee/ankle, clothing and shoe nodes while keeping the supplied reference image behind the preview; this fallback is explicitly not presented as a final authored rig. Production avatar mode will load versioned GLB/GLTF rigs through a manifest, validate skeleton/morph names, select masculine/feminine base rigs, layer clothing, drive IK and emotes, and persist only the user's appearance choices and avatar asset version in the database. Hair physics and lip-sync must be budgeted per device tier and disabled gracefully when the asset or browser cannot support them. The first paid GLB generation attempt was blocked before submission because the current 3D credit balance is insufficient, so the loader path remains a clean drop-in boundary.

Social communication is split into durable and ephemeral paths. Durable rooms, DM/channel messages, read/moderation events and block/report state use the managed database. Ephemeral presence, typing, speaking level and proximity updates use a standalone Node WebSocket service with Redis pub/sub; voice media uses LiveKit/WebRTC SFU and never traverses the application database. Every socket validates session, room membership, origin, protocol version, payload size and rate limits. Until a public WSS/LiveKit endpoint and credentials are configured, the UI must show an explicit unavailable state rather than simulating active voice or delivery.
