/*
  ─────────────────────────────────────────────────────────────
  EDIT ME — all visible copy lives here. Nothing else in the
  site needs to change when you swap in real text.

  Each image includes its real pixel `w`/`h` — that's not
  decorative, it's what lets the browser reserve the correct
  aspect ratio before the file finishes loading (images here are
  sized by height with width:auto, so without a known ratio
  up-front they'd render at 0 width until loaded, then jump).
  If you add a new image, include its actual width/height.
  ─────────────────────────────────────────────────────────────
*/
const CONTENT = {
  name: "Zaza Kapetanopoulou",
  nameGreek: "Ζάζα Καπετανοπούλου",
  tagline: "Costume & Character Design",

  about: {
    kicker: "About",
    body: [
      "Zaza Kapetanopoulou is a Greek costume designer based in Ireland, working across performance, music, and film.",
      "Her practice is grounded in sustainability, using reclaimed and deadstock fabric, with every piece built and finished by hand."
    ]
  },

  contact: {
    kicker: "Get in touch",
    lines: [
      { label: "Email", value: "zaza.g.lane@gmail.com", href: "mailto:zaza.g.lane@gmail.com" }
    ]
  },

  // Gallery, grouped by project — no captions render in the gallery itself
  // (kept here only as alt text / notes for you), just clean images.
  //   - `collage`: an optional scattered set of concept sketches/process
  //     shots, shown as one loose pinboard-style stop before the photos.
  //   - `drawing`: an optional single concept sketch shown before the photos
  //     (simpler alternative to `collage` when there's just one sketch).
  //   - `images[0]` is the hero shot; the rest sit alongside it, smaller.
  // Add a new project or more concept images any time by editing this file.
  projects: [
    {
      // Netflix credit + the live theatrical performance, merged into one
      // section: concept sketches first, then a specific hand-laid-out
      // composition (not a generic row) for the finished shots.
      id: "band",
      collage: [
        { src: "images/pott/daimonas1-web.jpg", alt: "Concept sketch, yellow figure study", w: 989, h: 1400 },
        { src: "images/pott/blue-sketch.jpg", alt: "Concept sketch, blue figure study", w: 987, h: 1400 },
        { src: "images/pott/pott-red-dress.jpg", alt: "Concept sketch sheet, red hooded looks", w: 990, h: 1400 }
      ],
      // A specific hand-built composition matching an exact reference
      // layout (frame 86) — not a generic row. These five images were
      // pre-cropped by hand to fit this composition exactly (portrait,
      // square, and the wide shot all share one height; the stacked pair
      // share one width/height) — no cropping or resizing happens here,
      // they're placed at their real size with a 15px gap throughout.
      band: {
        portrait: { src: "images/pott/band-portrait.png", alt: "On-set reference shot, green screen with rope ladder", w: 428, h: 927 },
        stack: [
          { src: "images/pott/band-stack-top.png", alt: "Headpiece and beaded face chain detail", w: 686, h: 457 },
          { src: "images/pott/band-stack-bottom.png", alt: "Performing on stage in the Maestro in Blue costume", w: 686, h: 457 }
        ],
        wide: { src: "images/pott/band-wide.png", alt: "Theatrical performance costume, singer mid-performance", w: 1335, h: 927 },
        square: { src: "images/pott/band-square.png", alt: "Netflix series Maestro in Blue poster", w: 927, h: 927 }
      }
    },
    {
      id: "runway",
      images: [
        { src: "images/slide-01.jpg", alt: "Sheer cut-away gown on the runway", w: 1080, h: 1080 },
        { src: "images/slide-02.jpg", alt: "Detail of sheer cut-away gown", w: 1200, h: 1800 }
      ]
    },
    {
      id: "beetle-wing",
      collage: [
        { src: "images/main/main2.jpg", alt: "Fashion illustration, three figures in the Beetle Wing gowns", w: 896, h: 1252 },
        { src: "images/main/main3.jpg", alt: "Fashion illustration, three figures, alternate silhouettes", w: 896, h: 1251 },
        { src: "images/main/main4.jpg", alt: "Front and back illustration of the finale gown", w: 657, h: 941 },
        { src: "images/main/main1.jpg", alt: "Fashion illustration, single figure study", w: 389, h: 1065 },
        { src: "images/main/main5.jpg", alt: "Construction process — cutting and appliqué steps", w: 994, h: 1400 },
        { src: "images/main/main7.jpg", alt: "Draping exploration on the stand", w: 998, h: 1400 },
        { src: "images/main/main6.jpg", alt: "Technical flat with measurements", w: 989, h: 1400 }
      ],
      // Frame 87: five images, all pre-cropped to one shared height (927px)
      // — same principle as the band photos, just a plain uniform row
      // instead of a portrait/stack/wide/square composition.
      images: [
        { src: "images/main/M1.jpg", alt: "Beetle wing gown, low-light moody portrait", w: 618, h: 927 },
        { src: "images/main/M2.jpg", alt: "Beetle wing gown, full silhouette", w: 647, h: 927 },
        { src: "images/main/M3.jpg", alt: "Beetle wing gown, blue-lit forest backdrop", w: 773, h: 927 },
        { src: "images/main/M4.jpg", alt: "Beetle wing gown, alternate pose", w: 656, h: 927 },
        { src: "images/main/M5.jpg", alt: "Beetle wing gown, two-look pairing", w: 667, h: 927 }
      ]
    }
  ]
};

// Classic <script> top-level `const` doesn't attach to `window` — engine.js
// reads window.CONTENT, so make that binding explicit.
window.CONTENT = CONTENT;
