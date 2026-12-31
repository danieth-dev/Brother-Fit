---
name: Bía
description: Sistema visual de Bía. Negro OLED y amarillo eléctrico, una sola mano, números grandes, cero ruido.
colors:
  bg: "#0A0A0A"
  surface: "#1E1E1E"
  surface-2: "#262626"
  surface-elevated: "#2F2F2F"
  line: "#2A2A2A"
  line-strong: "#3D3D3D"
  line-accent: "rgba(255, 230, 0, 0.28)"
  text: "#FFFFFF"
  muted: "#A1A1A1"
  text-dim: "#71717A"
  primary: "#FFE600"
  primary-hover: "#F5DC00"
  primary-active: "#D6C000"
  primary-ink: "#07080A"
  yellow-dim: "rgba(255, 230, 0, 0.12)"
  green: "#10B981"
  green-ink: "#022C22"
  red: "#F43F5E"
  blue: "#38BDF8"
  orange: "#FB923C"
  purple: "#C084FC"
typography:
  display:
    fontFamily: '"Fit Display", ui-rounded, "SF Pro Rounded", system-ui, sans-serif'
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  headline:
    fontFamily: '"Fit Display", ui-rounded, "SF Pro Rounded", system-ui, sans-serif'
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  body:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: '"Fit Display Condensed", "Fit Display", system-ui, sans-serif'
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.08em"
  button:
    fontFamily: '"Fit Display Upright", "Fit Display", system-ui, sans-serif'
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0"
  numeric:
    fontFamily: '"Fit Display", ui-rounded, "SF Pro Rounded", system-ui, sans-serif'
    fontSize: "2.75rem"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "-0.02em"
rounded:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  base: "16px"
  lg: "20px"
  xl: "24px"
  2xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-ink}"
    rounded: "{rounded.md}"
    padding: "0 22px"
    height: "52px"
  button-secondary:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "0 22px"
    height: "52px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.md}"
    height: "52px"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.red}"
    rounded: "{rounded.md}"
    height: "52px"
  field:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: "0 14px"
    height: "48px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "20px"
  row:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "18px 20px"
  sheet:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl} {rounded.xl} 0 0"
    padding: "8px 16px 16px"
  tabbar-island:
    backgroundColor: "{colors.surface-elevated}"
    rounded: "28px"
    padding: "6px"
  toast:
    backgroundColor: "{colors.surface-elevated}"
    textColor: "{colors.text}"
    rounded: "{rounded.full}"
    padding: "10px 16px 10px 12px"
---

# Bía — sistema visual

<!-- impeccable:design-map -->
Name: Bía
Colors: bg #0A0A0A, surface #1E1E1E, surface-2 #262626, surface-elevated #2F2F2F, line #2A2A2A, line-strong #3D3D3D, line-accent rgba(255, 230, 0, 0.28), text #FFFFFF, muted #A1A1A1, text-dim #71717A, primary #FFE600, primary-hover #F5DC00 (+9 more in the frontmatter)
Fonts: Fit Display (display, headline, numeric); system-ui (body); Fit Display Condensed (label); Fit Display Upright (button)
Type sizes: display 2.25rem, headline 1.25rem, body 1rem, label 0.75rem, button 1rem, numeric 2.75rem
Spacing: xs 4px, sm 8px, md 12px, base 16px, lg 20px, xl 24px, 2xl 32px
Radius: xs 4px, sm 8px, md 12px, lg 16px, xl 20px, full 9999px
Components (51): Token, --on-color, --swatch-ink, --seg-on, --editor-bg, --warn-bg`, `--warn-text, --plate-bg`, `--plate-groove, Archivo, 01-controles.css, 02-listas-chips.css, 03-inicio.css, 04-series-descanso.css, 05-segmento-isla-aviso.css, 06-creatina.css, 07-bia.css, 08-entreno.css, 09-detalle-entreno.css, 10-historial.css, 11-ajustes.css (+32 more in DESIGN.md)
Map: PRODUCT.md
Map: css/tokens.css
Map: css/base.css
Map: css/components/01-controles.css
Map: css/components/14-comidas.css
Map: index.html
Map: DESIGN.md
Map: js/store.js
Full: .impeccable/design-full.md (read a section when you need its detail)

- Movimiento calibrado (`css/tokens.css`, `css/base.css`): `--ease-dissolve`, `--scale-press` (`0.97`), `--scale-enter` (`0.95`), sacudida `.is-shaking`, orbe `.bia-orb` (`20 px`, `30 fps`, `--primary`), espera inteligente (`400 ms / 300 ms`) y dígitos vivos `.num-flow` con auto-escala `clamp()`.

Última revisión: 30 de diciembre de 2026 (caché `v262`).

