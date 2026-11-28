# UI component catalog
Primary: [shadcn/ui](https://ui.shadcn.com/). Creative supplements: [React Bits](https://reactbits.dev/), [Aceternity UI](https://ui.aceternity.com/), [Magic UI](https://magicui.design/), [Motion](https://motion.dev/). Use [Spline](https://spline.design/) for optional visual prototyping; [Codrops](https://tympanus.net/codrops/) and [Shadertoy](https://www.shadertoy.com/) for inspiration. Check licenses and dependency impact before copying code/assets. No animation library is mandatory merely for appearance.

| Module | Components |
|---|---|
| Dashboard | Card, progress, restrained bento grid, Recharts when useful |
| Navigation | Sidebar, Breadcrumb, Tooltip |
| Inbox | Dialog, Sheet, Input, Badge |
| Search | Command, Dialog, cmdk |
| Tasks / Kanban | dnd-kit, Checkbox, Dropdown Menu, Card, Scroll Area |
| Links | Card, Data Table, Popover |
| Notes | TipTap, Resizable Panels |
| Projects | Tabs, Progress, Accordion |
| Calendar | FullCalendar or React Big Calendar |
| Knowledge graph | React Flow or approved 3D graph |
| Notifications | Sonner |
| Settings | Switch, Select, Tabs |
| Forms | React Hook Form, Zod |
| Icons | Lucide React |
| 3D | R3F, Drei, Rapier; Howler audio |

After initializing React and Tailwind, inspect existing components before adding:
```bash
npx shadcn@latest init
npx shadcn@latest add sidebar button card command dialog sheet input textarea tabs badge dropdown-menu tooltip skeleton sonner alert-dialog
```
Use the current CLI component names and add only required components. React Bits for shaders/cursor effects, Aceternity for perspective/spotlight, Magic UI for docks and restrained micro-interactions. Keep dense daily workflows calm, readable and fast.
