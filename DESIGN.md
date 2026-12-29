# Design System Specification: atarvano.is-a.dev (v21)

## 1. Visual Theme & Atmosphere
- **Core Principle:** Cinematic opening + pinned `100dvh` scroll-stage choreography + rich personal Axiom OS widgets + genuinely interactive chat, dressed in Atarvano's navbar-free Axiom dark/light ASCII-art & halftone terminal aesthetic.
- **Anti-Slop Rules:** Zero top navbar. Zero decorative/generic corner stickers or Jelly icon packs. Zero CSS gradients (`linear-gradient`, `radial-gradient`). Zero neon glow. Zero soft white SaaS card shadows. Zero em dashes (`-` only). Never fabricate Spotify history or fake social URLs.

## 2. Color Palette & Roles
- **Dark Mode (Default):**
  - Ground: `#0a0a0a` (`--bg`)
  - Elevated Surface: `#111111` (`--bg-elev`)
  - Subtle Surface: `#161616` (`--bg-tile`)
  - Primary Ink: `#f2f2f2` (`--ink`)
  - Secondary Ink: `#9a9a9a` (`--ink-dim`)
  - Muted Ink: `#5e5e5e` (`--ink-mute`)
  - 1px Hairline Border: `#202020` (`--line`), active `#343434` (`--line-strong`)
  - Signature Accent: `#da5c2c` (`--accent`)
- **Light Mode (`data-theme="light"`):**
  - Ground: `#f4f2ee` (`--bg`)
  - Elevated Surface: `#ffffff` (`--bg-elev`)
  - Subtle Surface: `#faf9f6` (`--bg-tile`)
  - Primary Ink: `#111111` (`--ink`)
  - Secondary Ink: `#555555` (`--ink-dim`)
  - Muted Ink: `#88847c` (`--ink-mute`)
  - 1px Hairline Border: `#dcd9d0` (`--line`), active `#b9b5aa` (`--line-strong`)
  - Signature Accent: `#da5c2c` (`--accent`)
- **Theme Switching:** Controlled by the minimal top-right corner pill (`dark` / `light`) and the inline `[dark / light]` toggle inside Scene 2, using a circular `clip-path: circle()` View Transition wipe (with fallback).

## 3. Typography & Chrome
- **Font Family:** `IBM Plex Mono`, monospace (`300`, `400`, `500`, `600`, `700`).
- **Chrome:** Zero top navbar. Only a 2px `#da5c2c` scroll-progress hairline at the top edge and a minimal corner theme pill in the top-right.

## 4. Content-Only Icon Rules
- **8 Official Tool Icons (`assets/tools/`):** Zed (`zed.png`), pen.dev (`pen.png`), OpenBot (`openbot.svg`), Grok Bot (`grok-bot.svg`), Muse (`muse.svg`), Herdr (`herdr.png`), OpenCode (`opencode.svg`), Pi (`pi.svg`).
- **Real Stack Icons (`assets/icons/dev/`):** SVGL icons (`javascript.svg`, `react.svg`, `tailwindcss.svg`, `html5.svg`, `css.svg`, `nodejs.svg`) attached strictly to matching pinned repos.
- **No Generic Stickers:** Zero decorative floating corner boxes.

## 5. Cinematic Opening & Pinned `100dvh` Scroll Choreography
- **Opening Beat 0a (0s - 1.8s):** Centered 3-stage morph frame on stark `#0a0a0a` (ASCII glyph -> halftone bust crop -> Atarvano's glasses avatar `assets/avatar-atarvano.jpg?v=2` with spring scale).
- **Opening Beat 0b (1.8s - 3.2s+):** Full-bleed Axiom ASCII-art Lock Screen with huge thin live Jakarta WIB clock counting up digit-by-digit + date + interactive notification pill (`Atarvano · "hey, got a minute?" · now` + `tap or scroll to open`). Tapping or scrolling slides the lock screen up smoothly into the pinned scroll story.
- **Scene 1 (`0% - 14%`) Interactive Chat Intro:** Floating `you` tag, conversation bubbles, and real clickable quick-question chips (`who are you?`, `what do you ship?`, `stack & tools?`, `github / email?`) with 3-dot typing indicator and live replies.
- **Scene 2 (`14% - 44%`) Word-by-Word Statement + Live Widgets + Tool Gathering:** Halftone bust backdrop; scroll illuminates `"Without Larping, Life would be a mistake."` and `"Based in [Jakarta · WIB], I build with [~/atarvano 0/8] and make things [dark / light] to use."` while all 8 official tool icons fly from tilted scattered positions into `~/atarvano`.
- **Scene 3 (`44% - 54%`) Quiet Breath Beat:** `"can I see what you ship?"` -> `"opening ~/atarvano..."` before the desktop cut.
- **Scene 4 (`54% - 86%`) 3D Folder Burst -> Axiom Desktop + Personal Widgets:** 3D hinged `~/atarvano` folder bursts work cards along the Z-axis into the Axiom OS Desktop:
  - Finder-style Pinned Work window (`04 pinned`, `40 public repos`, featured `vanompp` at `vanompp.cyou`, `UangKas`, `BijakOsis`, `qwen-account-creator` with SVGL icons).
  - `Shipping in public` widget (`1,810 contributions in the last year` + 53-week `#da5c2c` grid from `assets/contributions.json`).
  - Interactive Music widget (`Late Night Vibecoding · Ambient Synth (demo)`) with spinning ASCII/vinyl disc, animated EQ bars, track scrubber, and real WebAudio lo-fi ambient synth play/pause.
  - Jakarta Location & Status widget (live WIB clock, `6.2088° S, 106.8456° E`, ASCII grid map of Jakarta, `Zed` active editor).
  - Bottom Genie Dock with all 8 official tool icons and spring hover magnification.
- **Scene 5 (`86% - 100%`) Full-Circle Closing + Interactive Chat Input:** Vaulted-hall halftone + 64-col ASCII portrait + glasses avatar anchor + `"that's all for now. anything you want to talk about?"` + interactive message input box (appends bubble + typing indicator + prefilled `mailto:` confirmation) + direct pills (`GitHub`, `Email` + `[copy]`, `LinkedIn` request, `[replay intro]`).
