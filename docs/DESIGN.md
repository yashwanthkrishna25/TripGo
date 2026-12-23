# Design System (`DESIGN.md`)

## Visual Direction
Modern Editorial Luxury Travel — warm daylight photography paired with crisp cards, subtle glassmorphism, and high-contrast typography.

## Typography
- **Display / Headings**: `Plus Jakarta Sans`
- **Body / UI**: `Inter`
- **Numeric / Budgets / Coordinates**: `JetBrains Mono`

## Color Palette
- **Primary (Coral Horizon)**: `#E85D3F` (Hover `#D1492C`)
- **Secondary (Aegean Teal)**: `#0D9488`
- **Accent Gold (Amber)**: `#D97706`
- **Light Mode**: Background `#FAF9F6`, Surface `#FFFFFF`, Border `#E7E5E4`, Text `#0F172A`, Muted `#64748B`
- **Dark Mode**: Background `#0B1120`, Surface `#111827`, Border `#1E293B`, Text `#F8FAFC`, Muted `#94A3B8`

## Iconography & Media Rules
- **Icons**: Only crisp vector icons from `lucide-react` and `react-icons`. Never use emojis as UI icons and never use AI-generated icon images.
- **Photography**: 4K (`w=3840` / `w=1920`) high-resolution travel photography with skeleton loading states and graceful curated fallbacks.
- **Cards**: `16px` (`rounded-2xl`) border radius on feature/trip cards, `12px` (`rounded-xl`) on nested items.
- **UX States**: Every async view includes loading skeletons, empty states, and clear error feedback via `sonner` toasts.
