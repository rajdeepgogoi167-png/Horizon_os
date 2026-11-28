# Design system (proposed)
- Calm, compact, keyboard-first workspace; warm ivory surfaces, studio-red accent, semantic status colors, light/dark themes. Use tokens and WCAG AA contrast.
- Desktop: collapsible workspace sidebar, global command bar, main content, optional detail sheet. Mobile: drawer navigation and responsive single-column views.
- Dashboard: overdue, today, focus, inbox count, quick capture, active projects. Avoid decorative metrics.
- Use shadcn Sidebar, Command, Dialog, Sheet, Button, Input, Tabs, Badge, Tooltip, Skeleton, DropdownMenu, AlertDialog, Sonner and Card. Use Lucide icons consistently.
- Use TipTap for notes, dnd-kit for Kanban with keyboard alternative; charts only when useful.
- Support loading/error/empty states, visible focus, accessible names and reduced motion. Optional 3D never replaces a core action.

## Visual tokens (proposed)
The studio palette carries through the workspace, charts, other spatial views and capture extension. Use ivory (#f8f6ed) for the light canvas, charcoal (#252526) for text, red (#c21515) for primary actions, oak (#bf9873) for warm details and sage (#596966) for completed work and links. Dark mode pairs charcoal surfaces with ivory text and a lighter red for links. The workspace theme tokens live in frontend/src/index.css.
