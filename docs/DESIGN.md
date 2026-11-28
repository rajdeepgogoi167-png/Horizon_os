# Design system (proposed)
- Calm, compact, keyboard-first workspace; neutral surfaces, indigo accent, semantic status colors, light/dark themes. Use tokens and WCAG AA contrast.
- Desktop: collapsible workspace sidebar, global command bar, main content, optional detail sheet. Mobile: drawer navigation and responsive single-column views.
- Dashboard: overdue, today, focus, inbox count, quick capture, active projects. Avoid decorative metrics.
- Use shadcn Sidebar, Command, Dialog, Sheet, Button, Input, Tabs, Badge, Tooltip, Skeleton, DropdownMenu, AlertDialog, Sonner and Card. Use Lucide icons consistently.
- Use TipTap for notes, dnd-kit for Kanban with keyboard alternative; charts only when useful.
- Support loading/error/empty states, visible focus, accessible names and reduced motion. Optional 3D never replaces a core action.

## Visual tokens (proposed)
Dark: background #09090B, surface #18181B, border #27272A, accent #6366F1, text #FAFAFA, muted #A1A1AA, success #22C55E, warning #F59E0B, error #EF4444. Validate contrast for actual combinations and define light equivalents. Geist or Inter; JetBrains Mono for code. Inspired by Linear, Raycast, Obsidian and Bruno Simon. See UI_COMPONENTS.md and SPATIAL_UI.md.
