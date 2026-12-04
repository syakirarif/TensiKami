# DESIGN.md: TensiKami

Status: **DRAFT, awaiting owner approval** (T0.12). Sources: PRD §6 Design Read and Design Direction, plan 5.3 and 5.4. This file is the design direction data for all UI tasks; agents read it before building UI, then use `antislop` as a filter.

Dial: ENERGY 1 / RHYTHM 1 / MOTION 1

## 1. Design Read

Reading this as: a personal health utility for Indonesian families (including the elderly), with a calm, clinical but warm visual language, dial ENERGY 1 / RHYTHM 1 / MOTION 1.

- ENERGY 1: the app is opened while the body is being measured. Calm matters more than striking.
- RHYTHM 1: every screen uses the same card and form structure. This uniformity is deliberate so elderly users only need to learn one pattern.
- MOTION 1: only state and hover transitions. No decorative animation.
- Mental model: a blood pressure notebook that mimics the screen order of an OMRON device (SYS, DIA, PULSE top to bottom).

## 2. Identity motif

Large blood pressure numbers with tabular figures, formatted like a device screen:

```text
120/80
64 bpm
```

- SYS and DIA: size `bp-reading`, weight 700, color `text`. Slash `/` weight 400, color `text-muted`.
- Pulse row: size `bp-pulse`, number weight 600 color `text`, unit "bpm" weight 400 color `text-muted`.
- Always `font-variant-numeric: tabular-nums`, so numbers do not shift as they change and history columns stay aligned.
- Used in LatestReadingCard, ReadingList, and the PDF. Not used as decoration elsewhere.
- Reason: numbers are the app's main content; mimicking the device screen lets users recognize and copy the numbers without thinking.

## 3. Typography

**Typeface:** Plus Jakarta Sans via `next/font/google` (web) and the official Tokotype TTF files, SIL OFL 1.1 license (PDF). Only weights 400, 600, 700 are used.

Reason (PRD §6): designed for Jakarta's identity, reads well at large sizes, and has tabular figures for blood pressure numbers. The `tnum` feature is verified in T0.13; if missing, T0.13 stops and asks the owner.

Base size 17px (`1.0625rem` on `body`). `font-size` on `:root`/`html` is not changed, so browser text-size settings still apply.

| Token         | Size              | Weight | Line-height | Used for                                                   |
| ------------- | ----------------- | ------ | ----------- | ---------------------------------------------------------- |
| `caption`     | 0.9375rem (15px)  | 400    | 1.45        | Field hints, relative time, captions. Smallest text in app |
| `body`        | 1.0625rem (17px)  | 400    | 1.55        | Base text, field labels, list content                      |
| `body-strong` | 1.0625rem (17px)  | 600    | 1.55        | Button labels, profile names, chip text                    |
| `title`       | 1.1875rem (19px)  | 600    | 1.35        | Card titles                                                |
| `h2`          | 1.375rem (22px)   | 700    | 1.3         | Section titles on a page                                   |
| `h1`          | 1.625rem (26px)   | 700    | 1.25        | Page title, one per page                                   |
| `bp-input`    | 2rem (32px)       | 600    | 1.2         | SYS, DIA, PULSE number fields in Catat                     |
| `bp-pulse`    | 1.25rem (20px)    | 600    | 1.3         | Pulse row in the motif                                     |
| `bp-reading`  | 3rem (48px)       | 700    | 1.05        | SYS/DIA numbers in the motif                               |

Rules:

- Form controls: `font-size: max(1rem, 1em)` so iOS does not zoom on focus.
- No uppercase labels with wide tracking, no monospace fonts.
- Decimal numbers written with a comma (22,5).

## 4. Color

Core palette: 1 warm neutral (background and surfaces) and 1 deep teal (primary action). Plus semantic colors: 4 blood pressure categories (section 5) and 1 error color for form messages. The neutral does not count as a core color (R-29).

One deliberate accent: the **Catat** item in the middle of the bottom nav is the only nav item with a full teal block. Teal elsewhere is only for primary buttons, links, and selected state.

Theme follows the system and can be changed on the Akun page (Sistem / Terang / Gelap). There is no product reason to force one theme (R-21); both themes must pass AA.

| Token           | Light     | Dark      | Role                                                | Reason                                                                                                      |
| --------------- | --------- | --------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `bg`            | `#F6F3EE` | `#171513` | Page background                                     | Warm neutral: feels like notebook paper, not cold like clinic white                                         |
| `surface`       | `#FFFFFF` | `#221F1B` | Cards, forms, dialogs, bottom nav                   | Slightly brighter than the background, separates cards without shadows                                      |
| `text`          | `#23201C` | `#F3EEE7` | Primary text, blood pressure numbers                | Warm near-black, high contrast for the elderly                                                              |
| `text-muted`    | `#5C554C` | `#B9B0A4` | Hints, time, units, motif slash                     | Stays above 6:1, never pale gray                                                                            |
| `border-strong` | `#857C70` | `#8E8477` | Input, radio, switch, secondary button borders      | Control boundary passes 3:1 (WCAG 1.4.11)                                                                   |
| `divider`       | `#E4DED4` | `#3A352F` | Decorative divider lines between rows               | Decorative, not a control boundary, so 3:1 is not required. Must not be the only field boundary             |
| `primary`       | `#0B5D59` | `#5BC2B8` | Primary buttons, links, selected state, wordmark    | Deep teal per the PRD: calm, clinical, does not clash with category colors                                  |
| `primary-hover` | `#084744` | `#7FD3CA` | Hover and press on primary buttons                  | Light: darker; dark: lighter. Difference visible without animation                                          |
| `on-primary`    | `#FFFFFF` | `#0A2220` | Text and icons on `primary`                         | Passes 7:1 in both states                                                                                   |
| `focus`         | `#0B5D59` | `#7FD3CA` | Focus ring                                          | Single identity color; passes 3:1 against `bg` and `surface`                                                |
| `error`         | `#A52A1F` | `#FF8A80` | Field error messages and "Gagal menyimpan. Coba lagi." | Brick red, distinct from the category red; always as text                                               |

Contrast for each pair is in section 12.

## 5. Blood pressure categories

Four categories from PNPK Hipertensi Dewasa 2026 (D31: ESC 2024 Table 2 for Normal and Meningkat, pp. 28 to 29 for the grades), used in chips, chart points, and the PDF table. These colors are semantic (like a status scale), not decoration.

| Token           | Label                | Light (fill) | Dark (fill) | Text on fill                      |
| --------------- | -------------------- | ------------ | ----------- | --------------------------------- |
| `cat-normal`    | Normal               | `#2D7A47`    | `#5DBB7C`   | Light `#FFFFFF`, dark `#161310`   |
| `cat-meningkat` | Meningkat            | `#8A6400`    | `#E0B53E`   | Light `#FFFFFF`, dark `#161310`   |
| `cat-derajat-1` | Hipertensi derajat 1 | `#C2410C`    | `#F08C52`   | Light `#FFFFFF`, dark `#161310`   |
| `cat-derajat-2` | Hipertensi derajat 2 | `#9F1239`    | `#F27CA0`   | Light `#FFFFFF`, dark `#161310`   |

Rules:

- Categories are **never** shown by color alone. The chip always contains the full text label; the PDF table writes the category as text so it stays legible in black-and-white printing.
- The order green, dark yellow, orange, dark red follows the convention of blood pressure charts in clinics, so users recognize the "more severe" direction.
- Fill passes 3:1 against `bg` and `surface` in both themes (interactive chips and chart points), text on fill passes 4.5:1.
- Known limit: the dataviz validator (`validate_palette.js`) measures Meningkat and Derajat 1 as nearly identical for deuteranopia (ΔE 3.3 light; 5.9 dark) and the closest normal-vision distance is 12.3 (light) and 10.9 (dark), below the target of 15. Four hues in the same light range with the contrast requirement cannot be separated further. That is why text labels are mandatory on chips, and in the chart (T4.3) category points must have a second marker (labeled tooltip + History table; the marker shape per category is decided in T4.3 with `dataviz`).
- The chip is pill-shaped (`radius-full`) with a small Phosphor `Info` icon on the right; tap or Enter opens a Popover containing "Acuan klasifikasi klinik PNPK Hipertensi 2026. Satu kali ukur bukan diagnosis." (D14). For Meningkat, the popover also contains "Tekanan darah di atas normal, belum termasuk hipertensi. Terus pantau dan jaga pola hidup." (PRD §6).

## 6. Spacing and layout

4px scale: `4, 8, 12, 16, 20, 24, 32, 48` (px).

| Usage                          | Value                                                   | Reason                                       |
| ------------------------------ | ------------------------------------------------------- | -------------------------------------------- |
| Page gutter                    | 16px below 640px, 24px at ≥ 640px                       | Maximum reading width on a 360px phone       |
| Card padding                   | 16px below 640px, 20px at ≥ 640px                       | Enough room for large numbers                |
| Gap between cards and sections | 24px                                                    | Whitespace as separator, not lines           |
| Gap between form fields        | 20px                                                    | Label, field, and hint read as one group     |
| Label-to-field gap             | 8px                                                     |                                              |
| Max content width              | 40rem for forms and lists; 64rem for desktop Beranda    | Lines are not too long to read               |

- Mobile: single column, bottom nav with 5 items with text labels below the icons, item height ≥ 56px. Desktop (≥ 1024px): left side rail with the same items.
- Tap target ≥ 48px for all controls; input 52px with `pointer: coarse`.
- Reflow at 320px without horizontal scroll.

## 7. Radius, lines, shadows

| Token         | Value  | Used for                                   |
| ------------- | ------ | ------------------------------------------ |
| `radius-md`   | 10px   | Buttons, inputs, card-shaped radio         |
| `radius-lg`   | 14px   | Cards                                      |
| `radius-xl`   | 18px   | Dialog                                     |
| `radius-full` | 9999px | Only category chips and ProfileSwitcher chips |

- Not every element is pill-shaped: only two chip types, so chips read as "labels", not ordinary buttons.
- Control border 1.5px `border-strong`. Cards: no border, separated by `surface` on `bg`; in dark theme cards get a 1px `divider` border so their edges stay visible.
- Shadow only for the dialog (`0 12px 32px rgb(0 0 0 / 0.18)`), because the dialog is the only layer above the page. Cards and buttons are flat.
- No glassmorphism, glow, gradients, or background patterns.

## 8. Focus and interaction states

- Focus: `outline: 3px solid var(--focus); outline-offset: 2px` via `:focus-visible` on every control. Never `outline: none` without a replacement.
- `cursor: pointer` in the base layer for all active controls, `cursor: not-allowed` for disabled ones.
- Primary button hover: `primary-hover`. Press (`:active`): `primary-hover` + 1px inset. Secondary button: `border-strong` border, `text` text, `bg` background on hover.
- Disabled: the `disabled` attribute, `text-muted` text, `bg` background, dashed `border-strong` border, plus the reason text nearby when the PRD provides one (example: "Tidak ada data di rentang ini."). Different shape, not just color.
- Selected state (Period, Arm, Theme radio): 2px `primary` border + check icon, not just color.
- Field error: `error` text below the field via `aria-describedby`, Phosphor `WarningCircle` icon, 2px `error` field border.

## 9. Motion

- Only transitions of `background-color`, `border-color`, `color`, `opacity` ≤ 150ms, `ease-out`, inside `@media (prefers-reduced-motion: no-preference)`.
- Static loading skeleton (no shimmer or pulse), with the same height as the final content so it does not shift layout.
- Spinner in a button only together with text ("Menyimpan…", "Membuat analisis…", "Menyiapkan PDF…"); with reduced motion the spinner stops, the text stays.
- No entrance animation, parallax, or loops.

## 10. Icons (Phosphor)

- `@phosphor-icons/react` library (D19). Server Components import from `@phosphor-icons/react/dist/ssr`. No lucide-react.
- `bold` weight for all icons; `fill` only for the active nav item. Reason: thick strokes stay legible on phones for elderly eyes, and the weight change marks the active page besides color.
- 24px in nav, 20px in buttons and rows.
- Icons always come with a text label and get `aria-hidden="true"`. Icon-only buttons must have an `aria-label`.
- Initial mapping (owner may change):

| Place                   | Icon                     | Relevance                                             |
| ----------------------- | ------------------------ | ----------------------------------------------------- |
| Beranda                 | `House`                  | Landing page                                          |
| Riwayat                 | `ClockCounterClockwise`  | List of past measurements                             |
| Catat                   | `Plus`                   | Action to add a measurement                           |
| Pengingat               | `Bell`                   | Measurement schedule notification                     |
| Akun                    | `UserCircle`             | Account settings                                      |
| Irregular heartbeat     | `Heartbeat`              | Same as the heartbeat icon on the OMRON screen        |
| Category chip info      | `Info`                   | Opens the explanation                                 |
| Edit / Delete           | `PencilSimple` / `Trash` | History row actions                                   |
| Export PDF              | `FilePdf`                | The type of file being downloaded                     |
| Profile switcher        | `CaretDown`              | Opens the profile list                                |

## 11. Assets not yet approved (R-23)

- Logo: text wordmark "TensiKami", Plus Jakarta Sans 700, color `primary`. Placeholder until the owner supplies a logo concept.
- PWA icons 192, 512, maskable: placeholder monogram, marked in `public/icons/README.md` (phase 6).
- No photos, avatars, illustrations, testimonials, or statistics.
- Chart (T4.3), **awaiting owner approval**. No new colors, only existing tokens:
  - SYS: 2px `text` line. DIA: 2px `primary` line. PULSE (toggle): 2px `text-muted` dashed `6 4`. Reference lines 135 and 85: `border-strong` dotted `2 4`, named in the legend "Batas tensi rumah (135/85)" and given their own tick on the Y axis.
  - Session points: category fill (section 5), r 5px, 2px `surface` ring. The category is also written in the tooltip, so color is not the only marker (answer to item 2 of section 13).
  - Reason: the `dataviz` validator rejects this token pair as a categorical palette (`text` and `primary` are too close for deuteranopia, `text-muted` is below the chroma limit). Line identity stays safe because SYS is always above DIA (SYS > DIA is enforced by the schema), the PULSE and reference lines have different dash patterns, and the legend is always present. A new series palette (e.g. blue, deep purple, teal that pass the validator) was rejected because it adds 3 colors beyond R-29 and blue/purple are easily confused with the category colors in dark theme.

## 12. Contrast evidence

Run with `python ~/.claude/skills/antislop-human/contrast-check.py "<fg>" "<bg>"` (2026-11-27). Output pasted verbatim.

How to read: text pairs must PASS on the `normal text (4.5:1)` line. Non-text pairs (borders, focus rings, chip fills, chart points) are measured with the 3:1 threshold (WCAG 1.4.11), i.e. the `large text (3.0:1)` line. Non-text tokens never carry text, so the `normal text` line does not apply to those pairs; the three `FAIL` lines below all belong to `border-strong` and all PASS at the 3:1 threshold.

Result: 56 pairs, 0 failures at the applicable threshold.

Light (text, needs 4.5:1):

```text
$ python contrast-check.py "#23201C" "#F6F3EE"   # text / bg
  ratio: 14.65:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#23201C" "#FFFFFF"   # text / surface
  ratio: 16.22:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#5C554C" "#F6F3EE"   # text-muted / bg
  ratio: 6.64:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#5C554C" "#FFFFFF"   # text-muted / surface
  ratio: 7.35:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#0B5D59" "#F6F3EE"   # primary / bg
  ratio: 6.96:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#0B5D59" "#FFFFFF"   # primary / surface
  ratio: 7.71:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#A52A1F" "#F6F3EE"   # error / bg
  ratio: 6.43:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#A52A1F" "#FFFFFF"   # error / surface
  ratio: 7.12:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FFFFFF" "#0B5D59"   # on-primary / primary
  ratio: 7.71:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FFFFFF" "#084744"   # on-primary / primary-hover
  ratio: 10.53:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FFFFFF" "#2D7A47"   # on-cat / cat-normal
  ratio: 5.27:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FFFFFF" "#8A6400"   # on-cat / cat-meningkat
  ratio: 5.38:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FFFFFF" "#C2410C"   # on-cat / cat-derajat-1
  ratio: 5.18:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FFFFFF" "#9F1239"   # on-cat / cat-derajat-2
  ratio: 8.02:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
```

Light (non-text, needs 3:1):

```text
$ python contrast-check.py "#857C70" "#F6F3EE"   # border-strong / bg
  ratio: 3.71:1 | normal text (4.5:1): FAIL | large text  (3.0:1): PASS
$ python contrast-check.py "#857C70" "#FFFFFF"   # border-strong / surface
  ratio: 4.11:1 | normal text (4.5:1): FAIL | large text  (3.0:1): PASS
$ python contrast-check.py "#0B5D59" "#F6F3EE"   # focus / bg
  ratio: 6.96:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#0B5D59" "#FFFFFF"   # focus / surface
  ratio: 7.71:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#0B5D59" "#FFFFFF"   # primary / surface
  ratio: 7.71:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#084744" "#FFFFFF"   # primary-hover / surface
  ratio: 10.53:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#2D7A47" "#FFFFFF"   # cat-normal / surface
  ratio: 5.27:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#8A6400" "#FFFFFF"   # cat-meningkat / surface
  ratio: 5.38:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#C2410C" "#FFFFFF"   # cat-derajat-1 / surface
  ratio: 5.18:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#9F1239" "#FFFFFF"   # cat-derajat-2 / surface
  ratio: 8.02:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#2D7A47" "#F6F3EE"   # cat-normal / bg
  ratio: 4.76:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#8A6400" "#F6F3EE"   # cat-meningkat / bg
  ratio: 4.86:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#C2410C" "#F6F3EE"   # cat-derajat-1 / bg
  ratio: 4.68:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#9F1239" "#F6F3EE"   # cat-derajat-2 / bg
  ratio: 7.24:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
```

Dark (text, needs 4.5:1):

```text
$ python contrast-check.py "#F3EEE7" "#171513"   # text / bg
  ratio: 15.78:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#F3EEE7" "#221F1B"   # text / surface
  ratio: 14.22:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#B9B0A4" "#171513"   # text-muted / bg
  ratio: 8.51:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#B9B0A4" "#221F1B"   # text-muted / surface
  ratio: 7.66:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#5BC2B8" "#171513"   # primary / bg
  ratio: 8.55:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#5BC2B8" "#221F1B"   # primary / surface
  ratio: 7.70:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FF8A80" "#171513"   # error / bg
  ratio: 7.98:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FF8A80" "#221F1B"   # error / surface
  ratio: 7.19:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#0A2220" "#5BC2B8"   # on-primary / primary
  ratio: 7.80:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#0A2220" "#7FD3CA"   # on-primary / primary-hover
  ratio: 9.56:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#161310" "#5DBB7C"   # on-cat / cat-normal
  ratio: 7.81:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#161310" "#E0B53E"   # on-cat / cat-meningkat
  ratio: 9.56:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#161310" "#F08C52"   # on-cat / cat-derajat-1
  ratio: 7.56:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#161310" "#F27CA0"   # on-cat / cat-derajat-2
  ratio: 7.20:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
```

Dark (non-text, needs 3:1):

```text
$ python contrast-check.py "#8E8477" "#171513"   # border-strong / bg
  ratio: 4.96:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#8E8477" "#221F1B"   # border-strong / surface
  ratio: 4.47:1 | normal text (4.5:1): FAIL | large text  (3.0:1): PASS
$ python contrast-check.py "#7FD3CA" "#171513"   # focus / bg
  ratio: 10.47:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#7FD3CA" "#221F1B"   # focus / surface
  ratio: 9.43:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#5BC2B8" "#221F1B"   # primary / surface
  ratio: 7.70:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#7FD3CA" "#221F1B"   # primary-hover / surface
  ratio: 9.43:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#5DBB7C" "#221F1B"   # cat-normal / surface
  ratio: 6.93:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#E0B53E" "#221F1B"   # cat-meningkat / surface
  ratio: 8.48:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#F08C52" "#221F1B"   # cat-derajat-1 / surface
  ratio: 6.70:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#F27CA0" "#221F1B"   # cat-derajat-2 / surface
  ratio: 6.38:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#5DBB7C" "#171513"   # cat-normal / bg
  ratio: 7.69:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#E0B53E" "#171513"   # cat-meningkat / bg
  ratio: 9.41:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#F08C52" "#171513"   # cat-derajat-1 / bg
  ratio: 7.44:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#F27CA0" "#171513"   # cat-derajat-2 / bg
  ratio: 7.08:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
```

Not measured: `divider` (decorative, see section 4) and disabled states (WCAG 1.4.3 exempts disabled controls; they are still distinguished by a dashed border and reason text).

## 13. For the owner to decide

1. Category palette: agree with green, dark yellow, orange, dark red (light) and lighter versions in dark theme, with Derajat 2 in dark pink in dark theme (`#F27CA0`) so it separates from the orange?
2. The color blindness limit in section 5 is accepted, provided text labels are always present and the chart uses a second marker (decided in T4.3)?
3. The icon mapping in section 10 is accepted?
4. The chart colors in section 11 (SYS `text`, DIA `primary`, PULSE dashed `text-muted`, dotted reference lines, points colored by category + category in tooltip) are accepted?

## Approval

- [x] Approved by owner. Date: 2026-11-27 (also recorded in the plan's Development Log).
