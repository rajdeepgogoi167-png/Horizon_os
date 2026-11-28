# Design system (proposed)
- Use a compact, keyboard-first workspace with shared Bento cards and a black, white, and orange palette. Use theme tokens and target WCAG AA contrast in light and dark modes.
- On desktop, group workspace controls, navigation, and account controls into sidebar tiles alongside the command bar and content. On mobile, move navigation into a drawer and stack larger tiles as space narrows.
- Dashboard: overdue, today, focus, inbox count, quick capture, active projects. Avoid decorative metrics.
- Use shadcn Sidebar, Command, Dialog, Sheet, Button, Input, Tabs, Badge, Tooltip, Skeleton, DropdownMenu, AlertDialog, Sonner and Card. Use Lucide icons consistently.
- Use TipTap for notes, dnd-kit for Kanban with keyboard alternative; charts only when useful.
- Support loading/error/empty states, visible focus, accessible names and reduced motion. Optional 3D never replaces a core action.

## Visual tokens

Use black and charcoal as the dominant surfaces (60%), white for contrast and featured tiles (30%), and orange for primary actions, focus, and selected details (10%). Treat the ratio as a visual guide. Dark mode is the default and the light theme uses the same palette. Use darker orange for text on white and black text on orange buttons. The shared tokens live in `frontend/src/styles/tokens.css`. The Studio materials, app icons, and capture popup use the same palette.

## Bento layout

- Use the shared page heading for the title, view controls, and primary action. Use shared cards for content and keep list and board rows compact.
- Give the primary workflow the larger tile and place complementary context or controls beside it. The paired grid switches to a single column below 640px of available content width. Collections and boards use their own width constraints.
- Use the same card edges and spacing in Component Studio, dialogs, and spatial controls. In the room, keep the interactive scene prominent and place direct destination links in a dock.
