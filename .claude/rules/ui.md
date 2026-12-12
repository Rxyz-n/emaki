---
paths:
  - "src/**/*.{tsx,css}"
---

# UI Code

`docs/DESIGN.md` sets the project's values. Where it says nothing, follow Apple's macOS Human Interface Guidelines (HIG). Report conflicts instead of picking silently.

## Units and colors

- Use `rem`, not `px`, in arbitrary Tailwind values and custom CSS: `text-[13px]` → `text-[0.8125rem]`.
- Use theme tokens. No arbitrary hex values in classes (`bg-[#1c1e22]`); add a token to `@theme` first if one is missing.
- No pure black (`#000`, `black`, `bg-black`). Use `background` for dark surfaces.

## Typography

- `font-sans` (Be Vietnam Pro) for UI. `font-mono` (JetBrains Mono) plus `tabular-nums` for numbers such as zoom %, coordinates and sizes.
- `text-xs`, `text-sm` (default), `text-lg`, `text-xl` and `text-2xl` are mapped to macOS text styles in `globals.css`. Never go below `0.625rem`.
- `text-base` is only for inputs on touch screens.

## Controls and shapes

- Control size (width and height): `1.75rem` default, `1.25rem` minimum.
- Radii: controls `2rem` or taller are `rounded-full`, shorter ones `rounded-md`. Nested corners are concentric: inner = outer − padding.
- Every custom button has a pressed state. Icon-only buttons have a tooltip and an `aria-label`.
- At most two prominent (`primary`) buttons per view, never for a destructive action.
- Icons: `pulsoicon-react`, always with `animated={false}` unless animation is asked for: `<Search animated={false} />`.

## Components

Check these folders before creating a component.

Pure components: props in, JSX out. No business logic, no data fetching, no imports from `widget/`. Local UI state (open, hover, focus) is fine.

- `src/components/ui/`: basic pieces (button, chip, tabs, badge).
- `src/components/form/`: inputs (search box, select, toggle).
- `src/components/overlay/`: anything above the page (modal, popover, menu, tooltip).

Widgets: may have business logic and be async (rendered under `<Suspense>`).

- `src/components/widget/<page>/`: used by one page, e.g. `widget/home/`, `widget/artist/`.
- `src/components/widget/`: shared by several pages. Move a widget here when a second page needs it.

## Keyboard

- Everything works from the keyboard. `Esc` closes overlays.
- Do not repurpose standard shortcuts.

## Reading the HIG

- Before building or restyling a component, read its page as Markdown: `https://developer.apple.com/design/human-interface-guidelines/<page>.md` (`designing-for-macos`, `buttons`, `sheets`, `accessibility`...).
- Apply the general and macOS guidance, not iOS/iPadOS.
- Text sizes and control shapes in `docs/DESIGN.md` already follow Apple. Fonts and colors are the project's own: do not replace them.
