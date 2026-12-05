# HungerBites

HungerBites is a responsive café and comfort-food website built around
scroll-driven coffee videos and a 3D-style pizza showcase. Visitors move
through the brand story, choose from a pinned pizza wheel, explore a searchable
menu, add products to a local shopping bag, and find café contact information.

## Project goals

- Give the café a warm, editorial visual identity with clear calls to action.
- Use the café's real video footage as a visual thread through the landing-page
  story.
- Make the menu and bag usable on desktop and mobile.
- Keep the page responsive and provide a reduced-motion experience.
- Clearly separate the current front-end demo from production ordering features.

## Visitor journey

1. **Hero:** Introduce the café and link to the menu and visit information.
2. **Our story:** Present the brand story across two scroll-led scenes.
3. **Signature coffee:** Spotlight the sample Velvet Cappuccino with a working
   add-to-bag action.
4. **Pizza wheel:** Scroll through eight pizza varieties in a pinned,
   semicircular showcase.
5. **Menu:** Browse sample drinks, filter by category, search, and add items to
   the bag.
6. **Good things:** Showcase sample food and café imagery.
7. **Visit:** Display location and hours placeholders and a contact link.
8. **Closing quote and footer:** Reinforce the brand and provide navigation.

## 3D video and scroll experience

`src/VideoScene.jsx` renders the two local MP4s through Three.js `VideoTexture`
planes. `src/videoAssets.js` maps coffee pouring to the hero/story and latte art
to the craft section. One pinned GSAP ScrollTrigger timeline maps its scrubbed
progress to each video's `currentTime`; frames do not autoplay. Coffee pouring
scrubs across the first scene and latte art across the second, with a restrained
crossfade in their overlap. Scrolling backward seeks backward, and stopping
scrolling leaves the decoded frame paused. A single outstanding seek is allowed
per video; intermediate requests are coalesced, with a lower seek rate on
mobile. The Lenis instance forwards its scroll events to ScrollTrigger and uses
the GSAP ticker as its sole animation loop.

The planes preserve source aspect ratios and use a perspective camera for
depth without pretending the footage is a rotatable 3D object. Reduced motion
freezes each clip to its opening frame and disables camera and opacity
transitions. Loading, decode, and seeking errors are reported. The
pointer-transparent canvas remains behind site content and cannot intercept
navigation or shopping interactions.

## Pizza wheel

`src/PizzaWheel.jsx` presents the eight local pizza images around a 180-degree
arc, with the selected pizza enlarged in the center. The arc uses even
distance-based spacing, shallow 3D depth, and a restrained Y rotation; images use
`object-fit: contain` so the transparent, full-pizza framing is not cropped or
stretched. A ScrollTrigger pins the section for seven viewport-heights and maps
progress to the nearest of eight stages. The wheel stays in the same viewport
position while the name, description, price, image, and indicator update.
Scrolling backward reverses the selection. Clicking a pizza or indicator, or
using the left/right arrow keys while the section is focused, scrolls through
the existing Lenis instance to the matching stage. **Order Now** adds the
selected pizza to the existing in-memory bag and opens it.

The supplied files in `public/images/pizzas/` are transparent PNGs (not WebP)
with title-cased names and spaces: Margherita (1024×1024), Farmhouse
(1024×1024), Pepperoni (500×500), BBQ Chicken (1024×1024), Paneer Tikka
(1024×1024), Mexican (1024×997), Cheese Burst (700×700), and Supreme
(480×480). `src/data/pizzas.js` keeps local image paths, descriptions,
categories, and sample USD prices independent of the animation component.
Replace the sample prices with approved product data before production.

During development, use the **Video diagnostics** button to check both assets
for HTTP status, MIME type, metadata, dimensions, duration, decoded frames,
`VideoTexture` creation, and frame-seeking support. It flags HTML app-shell
responses as missing or misrouted video files, even when a development server
returns HTTP 200 for an unknown asset path.

The expected files are:

```text
public/videos/coffee-pouring.mp4
public/videos/latte-art.mp4
```

Both expected videos are present in `public/videos/`. They are 1024×576 MP4s;
coffee pouring is about 5.04 seconds and latte art about 3.04 seconds.

## Features

- Responsive navigation, including a mobile menu.
- Smooth scrolling using Lenis, synchronized with GSAP ScrollTrigger.
- Scroll progress indicator, animated section reveals, and desktop magnetic
  buttons/custom cursor.
- Two scroll-scrubbed MP4 VideoTextures with reverse seeking, scrubbed camera
  movement, and a restrained scene crossfade.
- A pinned semicircular pizza wheel with scroll, click, and keyboard selection.
- Development video diagnostics and explicit loading, playback, and decode
  fallbacks.
- Menu category filters and text search.
- Signature coffee spotlight, in-memory shopping bag, quantity controls, and
  subtotal.
- Reduced-motion support, lazy-loaded 3D scene, and lazy-loaded menu imagery.

## Tech stack

- React 19 and Vite 6
- Three.js and React Three Fiber for the WebGL scene
- GSAP and ScrollTrigger for scroll-linked animation
- Lenis for smooth scrolling
- Motion for the shopping-bag drawer
- Lucide React for interface icons

## Run locally

Requirements: Node.js and npm.

```sh
npm install
npm run dev
```

Create and preview a production build:

```sh
npm run build
npm run preview
```

## Deploy the front end to Vercel

The project is configured as a static Vite site in `vercel.json`. To deploy
through GitHub:

1. In Vercel, create a project and import `DeeptiOP/HungerBites`.
2. Keep the project root as the Root Directory and use the `main` branch for
   production deployments.
3. Vercel uses the Vite preset, runs `npm run build`, and serves the `dist`
   output directory. No environment variables or backend services are required
   for this front-end demo.
4. Deploy. Future pushes to `main` trigger production deployments; other
   branches and pull requests can receive preview deployments.

Vite copies the site's local files from `public/` into `dist/`, including the
pizza images and MP4 videos. The shopping bag remains browser-memory-only; this
deployment does not add checkout, payment, or server-side ordering.

## Project structure

```text
.
├── index.html          # HTML entry point, page metadata, font loading
├── package.json        # Dependencies and npm scripts
├── vercel.json         # Vite build and static output settings
├── public/
│   ├── images/pizzas/  # Supplied transparent pizza PNGs
│   └── videos/         # Expected MP4 video assets
├── vite.config.js      # Vite configuration and vendor chunking
└── src/
    ├── App.jsx         # Page sections, menu data, search, bag, navigation
    ├── PizzaWheel.jsx  # Pinned scroll-controlled pizza selection
    ├── VideoScene.jsx  # VideoTexture scene and scroll-linked camera
    ├── videoAssets.js  # Expected video paths and scene assignments
    ├── data/
    │   └── pizzas.js   # Pizza names, image paths, descriptions, and prices
    ├── VideoDiagnostics.jsx # Development video verification panel
    ├── videoDiagnostics.js  # Browser metadata/decode/playback checks
    ├── main.jsx        # React entry point
    └── styles.css      # Visual design, responsive layout, and motion styles
```

## Content and production readiness

The menu names, prices, descriptions, café location, hours, reviews, contact
details, and imagery are sample content. Replace them with verified,
brand-approved information before publishing. The images currently load from
Unsplash URLs; production use should follow the selected image licenses and
prefer optimized, locally managed assets.

The coffee-pouring and latte-art videos are local project assets. Confirm
distribution rights before publishing.

The shopping bag exists only in browser memory. Checkout, payment, inventory,
delivery or pickup, reservations, authentication, and administration are not
implemented or connected to a service. Before accepting real orders, connect
the appropriate business API and payment provider, validate prices and stock on
the server, and add the required privacy, security, and error-handling flows.

## Suggested completion checklist

- Approve final brand copy, menu data, business details, and media rights.
- Test playback, reverse scrolling, mobile behavior, autoplay rejection, and
  reduced motion across supported browsers.
- Optimize 3D assets, images, fonts, and loading behavior for the target
  performance budget.
- Connect and test the ordering, payment, and operational services before
  enabling checkout.
