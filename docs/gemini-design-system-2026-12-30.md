# VORQYNE Gemini Design System — 2026-12-30

Source: Ákos supplied Gemini package/PDF, 11 reference images, and the
follow-up Gemini architecture JSON. The original winged-V logo is excluded
from every redesign rule below and must remain byte-for-byte unchanged.

## Architecture

- Project: VORQYNE
- Framework: React Native + Expo (TypeScript)
- Navigation: React Navigation with floating bottom dock
- Modules: HomeFeed, Explore, Create, Videos, Profile, OwnerMenu, VorqiAI
- Central tokens: `lib/vorqyneTokens.ts`, consumed through `theme.ts`

## Tokens

- background: `#070B19`
- surface: `rgba(15, 23, 42, 0.75)`
- border: `rgba(255, 255, 255, 0.12)`
- primary: `#A855F7`
- accent_cyan: `#00FFFF`
- accent_magenta: `#FF2A85`
- accent_gold: `#F5B041`
- error_red: `#E74C3C`
- PDF gold gradient: `#F5C563 → #C6932C`
- Glass card: surface, 18px radius, fine neon border, soft shadow
- Floating dock: 16px side margin, 64px high, 32px radius, glass surface

## Screens

- HomeFeed: full-screen vertical video, original logo + VORQYNE, Követed /
  Neked / Trending, search, creator/OWNER/verified identity, description,
  hashtags, music, right rail, optional compact VORQI orb with +1, dock.
- Explore: logo/avatar header, search + separate gold filter, Trend / Videók /
  LIVE / Hashtag chips, LIVE block, VORQI card without overlap, Webshop,
  Games. Real data only; no invented viewer counts.
- Create: centred title, LIVE glass card, gold action, 2×2 creation cards,
  wide Drafts row, dock.
- Videos: centred title, search, featured card without preset play icon,
  tabs, two-column grid, honest loading and metadata.
- Profile: original logo left of VORQYNE, thin neon avatar ring, Gemini
  verified seal at lower-right of avatar, OWNER badge, statistics, edit
  profile, tabs and grid. OWNER never shows level/XP, including loading.
- ProfileMenu/OwnerMenu: identity card, COIN pill without covering OWNER,
  full subtitles, glass rows, Veyra fotel, VORQI background mode switch,
  bottom content clear of dock.
- VorqiAI: Vissza / VORQI AI SEGÉD / info, original cat-ear headphone avatar,
  VORQI v2, online state, mini avatar beside assistant bubbles, gold-bordered
  user bubbles, structured clickable numbered subcards, Trend ötletek /
  Moderáció / Statisztika / Webshop chips, voice sample male/female without
  sliders, `Kérdezz a VORQI-tól...`, waveform/send, dock above keyboard rules.
- OWNER background: OWNER only, default off, shadow proposals only, gold
  strictness slider, pending/quarantine/today counters from real local data,
  development/moderation/knowledge proposal cards, green ✓ / red ✕ log,
  private OWNER-VORQI chat.

## UI kit and icons

- Approve: gold gradient, dark text.
- Reject: dark red glass, red text/border.
- Quick chips: cyan-purple-magenta gradient border, dark glass centre.
- Centre +: double neon/gold ring; screen-specific reference variants remain.
- Switch: gold pill with BEKAPCSOLVA and gold thumb.
- Input: microphone, placeholder, waveform/send.
- Icons: layered neon outline modules; home gold, compass cyan, film purple,
  profile white, search cyan/gold, heart magenta, comments cyan/purple,
  bookmark gold, share cyan/magenta, settings white/cyan, shield gold/purple,
  VORQI orb cyan/magenta.

## Avatar and safety

- Keep original round-headed cat-ear headphone robot, smiling face, glowing
  eyes, pink blush and floating orb/hand elements.
- JS animation only, no native avatar overlay.
- Idle: 3.2s breathing ring. Listening: stronger pulse/outer ring.
  Thinking: rotating cyan-magenta energy points.
- USER and OWNER-only BACKGROUND planes remain isolated.
- External gathering is quarantined; no automatic final ban, code patch,
  knowledge promotion or OWNER grant.
- Promotion requires trusted Ákos approval + Veyra review + green tests,
  subject to Ákos's explicit automatic proposal-review instruction.
- No paid external AI API, no invented prices/terms, no proven-consciousness
  claim, OWNER secrets never leak to USER plane.
- GEMSTORM has no stake. Gifts are LIVE-only. Age and money gates remain
  server-enforced product rules and are not weakened by mockup content.
