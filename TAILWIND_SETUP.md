# Ikimina Tailwind CSS setup

Tailwind CSS 4 is integrated using the PostCSS plugin.

## Install

```bash
npm install
```

## Run

```bash
npm run dev
```

## Build

```bash
npm run build
```

## Styling migration

The reusable component styling has been moved into inline Tailwind utility classes in the TSX files where it was safe to do so.

`app/globals.css` has been reduced substantially. It still contains only global rules and CSS that depends on complex selectors, pseudo-elements, component combinations, animations, or other behavior that should not be converted blindly because that could change the existing UI.

The existing UI, responsive behavior, and application logic are intentionally preserved. Continue converting the remaining complex selectors component-by-component if you want a fully Tailwind-only stylesheet.
