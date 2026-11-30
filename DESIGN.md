# DESIGN.md - HomPim Play HRIS Mobile (Android)

> Reading this as: Employee Self-Service (ESS) Android app for HomPim Play staff & supervisors, in a clean Material Design 3 + Mekari Talenta-inspired functional style, dial ENERGY 2 / RHYTHM 2 / MOTION 1.

## Identity & Personality
- **Product**: HomPim Play HRIS (CV. 3 Detik) Employee Self-Service Mobile App
- **Audience**: Operational, office, and supervisory staff checking in/out daily, submitting leave/overtime/permission requests, checking payslips, and managing team schedules.
- **Character**: Reliable, crisp, fast-to-scan, daylight-first Android app. Built for daily work utility, not SaaS marketing theatrics.

## Dials
- **ENERGY**: 2 (Balanced — clear primary brand blue header and focal Clock In/Out card, calm neutral canvas everywhere else)
- **RHYTHM**: 2 (Consistent Material list/card structure with deliberate focal hierarchy on Home and detail headers)
- **MOTION**: 1 (Native Android ripple, clean state transitions, no floating/bouncing decorative animations)

## Color System
- **Default Mode**: Light Mode (daylight outdoor/office readability) with full Dark Mode support via profile toggle.
- **Core Palette (max 2 core + 1 accent)**:
  - **Primary (Corporate Blue)**: `#1D4ED8` (Active/Pressed: `#1E40AF`, Soft Tint: `#EFF6FF`)
  - **Brand Deep Navy (Header / Emphasis)**: `#1E3A8A`
  - **Semantic Status Only**: Success `#15803D`, Warning `#B45309`, Danger `#DC2626`
- **Light Mode Neutrals**:
  - Canvas: `#F4F6F9`
  - Surface / Card: `#FFFFFF`
  - Subtle Surface: `#F8FAFC`
  - Hairline Border: `#E2E8F0`
  - Text Primary: `#0F172A`
  - Text Secondary: `#475569`
  - Text Muted: `#64748B`
- **Dark Mode Neutrals**:
  - Canvas: `#0F141E`
  - Surface / Card: `#171E2C`
  - Subtle Surface: `#1E2738`
  - Hairline Border: `#283347`
  - Text Primary: `#F1F5F9`
  - Text Secondary: `#CBD5E1`
  - Text Muted: `#94A3B8`

## Typography
- **Font Family**: `Roboto, "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` (native Android clarity)
- **Scale**:
  - Page / Topbar Title: `18px` (`font-weight: 700`)
  - Section Heading: `15px` (`font-weight: 700`)
  - Card / List Title: `14px` (`font-weight: 600`)
  - Body / Input: `14px` (`font-weight: 400`, line-height `1.45`)
  - Meta / Caption: `12px` (`font-weight: 500`)
  - Badge / Tab Label: `11px` (`font-weight: 600`)
- **Banned**: `9px` micro-text, ubiquitous `font-weight: 900`, uppercase tracked eyebrow labels above page titles.

## Android Native Patterns
- **Top App Bar**: Sticky `56px` bar (+ safe-area top), left-aligned `44x44` back arrow button, left-aligned `18px` title, optional right action, `1px` bottom hairline.
- **Bottom Navigation**: `64px` (+ safe-area bottom), icon + `11px` label on every tab, clean Material 3 active indicator, balanced center Attendance CTA without neon glow.
- **Cards & Lists**: `1px solid var(--hris-border)`, `12px–16px` radius, subtle elevation (`0 1px 2px rgba(15, 23, 42, 0.05)`), hairline dividers between list rows.
- **No AI Slop**: Zero decorative radial orbs, zero stacked glassmorphism blur, zero neon shadows, zero fake data or dead controls, zero em-dash (`—`) in UI copy.
