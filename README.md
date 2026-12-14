# MAz 4.29oz - Product Launch Showcase

A minimalist, modern, single-page animated launch website for **MAz** ("Mass → MAz") introducing the **MAz 4.29oz** (`4.29 oz` / `121.6 g`, `5.4 mm`) flagship smartphone.

Built cleanly with pure **HTML5, CSS3, and Vanilla JavaScript**, with zero build tools or external runtime dependencies, making it simple to inspect, maintain, and deploy directly to GitHub Pages.

## Key Sections & Features

- **Landing Hero (`#hero`)**: Cosmic dark-studio showcase with floating glass pill navigation, `MAz 4.29oz` display typography, dark-studio hardware render, and a quick-reserve floating card.
- **Mass Interlude (`#overview`)**: Scroll-reactive concentric orbital emblem paired with mixed sans + italic serif editorial typography.
- **Specifications (`#specs`)**:
  - Live **Imperial (`oz`) / Metric (`g`)** unit switcher updating every mass telemetry readout across the page.
  - **Flagship Mass Benchmark** bar chart comparing `MAz 4.29oz` against typical flagship weights.
  - **3-Column `1px` Hairline Bento Grid** highlighting the 6.3" LTPO Micro-OLED display, 4,650 mAh Silicon-Carbon cell, 50MP folded periscope optics, and 5.4 mm Grade-5 titanium chassis.
  - **Accessible Tabbed Spec Sheet** (`Hardware`, `Display & Camera`, `Power & Connectivity`) with arrow-key support.
- **Tech Stack (`#tech`)**: Three sticky-stacked cards with rotating iridescent `1px` borders detailing the Material Stack, MAz M1 3nm Silicon & Graphene Vapor chamber, and MAzOS 1.0 micro-kernel.
- **About MAz (`#about`)**: Sticky monumental background typography layered behind staggered story cards and an organic contour wave interlude.
- **Demo Pre-Order Studio (`#preorder`)**: Interactive finish & storage configurator, `localStorage` reservation persistence, accessible post-interaction form validation (`:user-invalid` + ARIA live announcements), and a native `<dialog>` confirmation modal.
- **Motion Accessibility**: Honors `prefers-reduced-motion` and includes an explicit **Pause Motion / Play Motion** toggle in the footer.

## Project Structure

```text
.
├── assets/
│   ├── favicon.svg
│   ├── maz-hero-phone.png
│   ├── maz-internal-core.png
│   └── maz-profile-thin.png
├── css/
│   └── style.css
├── js/
│   └── main.js
├── index.html
└── README.md
```


