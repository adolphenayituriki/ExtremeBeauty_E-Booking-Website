import { slugify } from "../utils/seoData";

// seoName / alsoKnownAs: the words clients type into Google. They drive the page title, heading and
// "also known as" line; `name` stays the studio's own name and is what bookings are saved under.
export const services = [
  {
    name: "Microblading Eyebrows",
    slug: slugify("Microblading Eyebrows"),
    seoName: "Eyebrow Microblading",
    alsoKnownAs: "microbladed brows, eyebrow tattoo, semi-permanent eyebrows",
    price: 100000,
    priceFormatted: "RWF 100,000",
    image: "/images/Microblading.jpg",
    category: "Brows",
    description:
      "A semi-permanent tattooing technique that creates natural-looking, fuller eyebrows using fine, hair-like strokes.",
  },
  {
    name: "Ombré, microshading",
    slug: slugify("Ombré, microshading"),
    seoName: "Ombré Powder Brows (Microshading)",
    alsoKnownAs: "powder brows, ombré brows, shaded eyebrows",
    price: 100000,
    priceFormatted: "RWF 100,000",
    image: "/images/Ombr%C3%A9,%20microshading.jpg",
    category: "Brows",
    description:
      "A soft, powdered effect technique using tiny dots to create a filled-in, makeup-like finish.",
  },
  {
    name: "Hybrid / Combination Brows",
    slug: slugify("Hybrid / Combination Brows"),
    seoName: "Hybrid Combination Brows",
    alsoKnownAs: "combo brows, microblading with shading",
    price: 100000,
    priceFormatted: "RWF 100,000",
    image: "/images/Hybrid%20%20Combination%20Brows.jpg",
    category: "Brows",
    description:
      "The best of both worlds. Combines microblading strokes at the front with microshading at the tail.",
  },
  {
    name: "Brows Lamination",
    slug: slugify("Brows Lamination"),
    seoName: "Brow Lamination",
    alsoKnownAs: "eyebrow lamination, brushed-up brows, laminated brows",
    price: 30000,
    priceFormatted: "RWF 30,000",
    image: "/images/Brow%20lamination.jpg",
    category: "Brows",
    description:
      "A semi-permanent treatment that reshapes and sets brow hairs into place for a sleek look.",
  },
  {
    name: "Lash Lift",
    slug: slugify("Lash Lift"),
    seoName: "Lash Lift",
    alsoKnownAs: "eyelash lift, lash perm, eyelash perm",
    price: 30000,
    priceFormatted: "RWF 30,000",
    image: "/images/Lash%20lift.jpg",
    category: "Lash Lift",
    description:
      "A semi-permanent perm treatment that curls your natural lashes upward for a longer, lifted appearance.",
  },
  {
    name: "Classic Set",
    slug: slugify("Classic Set"),
    seoName: "Classic Eyelash Extensions",
    alsoKnownAs: "classic lashes, natural lash extensions, one-to-one lashes",
    price: 45000,
    priceFormatted: "RWF 45,000",
    image: "/images/Brows%20Category.jpg",
    category: "Lashes",
    description:
      "One extension applied to each natural lash for a subtle, natural enhancement.",
  },
  {
    name: "Hybrid Set",
    slug: slugify("Hybrid Set"),
    seoName: "Hybrid Eyelash Extensions",
    alsoKnownAs: "hybrid lashes, hybrid lash set",
    price: 50000,
    priceFormatted: "RWF 50,000",
    image: "/images/Hybride%20set.jpg",
    category: "Lashes",
    description:
      "A mix of classic and volume techniques creating a textured, wispy look.",
  },
  {
    name: "Volume Set",
    slug: slugify("Volume Set"),
    seoName: "Volume Eyelash Extensions",
    alsoKnownAs: "volume lashes, volume lash set, full lashes",
    price: 55000,
    priceFormatted: "RWF 55,000",
    image: "/images/Volume%20lashes%20set.jpg",
    category: "Lashes",
    description:
      "Multiple lightweight fans applied to each natural lash for a full, dramatic appearance.",
  },
  {
    name: "Mega Volume Set",
    slug: slugify("Mega Volume Set"),
    seoName: "Mega Volume Eyelash Extensions",
    alsoKnownAs: "mega volume lashes, dramatic lash extensions",
    price: 60000,
    priceFormatted: "RWF 60,000",
    image: "/images/Mega%20volume.jpg",
    category: "Lashes",
    description:
      "Ultra-dramatic look using the finest fans of 6-16 lashes per natural lash.",
  },
  {
    name: "Wispy Sets",
    slug: slugify("Wispy Sets"),
    seoName: "Wispy Eyelash Extensions",
    alsoKnownAs: "wispy lashes, wispy lash set, textured lashes",
    price: 50000,
    priceFormatted: "RWF 45,000 - 60,000",
    image: "/images/Whisper%20set.jpg",
    category: "Lashes",
    description:
      "A trendy, textured style with varying lengths creating a doll-like effect.",
  },
  {
    name: "Lash Removal",
    slug: slugify("Lash Removal"),
    seoName: "Eyelash Extension Removal",
    alsoKnownAs: "lash removal, safe lash extension removal",
    price: 5000,
    priceFormatted: "RWF 5,000",
    image: "/images/Lash%20removal.jpeg",
    category: "Lashes",
    description:
      "Professional and safe removal of eyelash extensions protecting your natural lashes.",
  },
  {
    name: "Eyebrows Retouch",
    slug: slugify("Eyebrows Retouch"),
    seoName: "Eyebrow Retouch",
    alsoKnownAs: "microblading touch-up, brow touch-up, microshading retouch",
    price: 60000,
    priceFormatted: "RWF 60,000",
    image: "/images/Eyebrows.jpg",
    category: "Retouch",
    description:
      "Touch-up and refresh service for previously done microblading, microshading, or combination brows.",
  },
  {
    name: "Eyelashes Retouch / Infills",
    slug: slugify("Eyelashes Retouch / Infills"),
    seoName: "Eyelash Retouch & Infills",
    alsoKnownAs: "lash infill, eyelash infill, eyelash refill, lash retouch",
    price: 20000,
    priceFormatted: "RWF 20,000",
    image: "/images/Whisper%20set.jpg",
    video: "/videos/eyelashes%20retouch.mp4",
    category: "Retouch",
    description:
      "Refresh your eyelash extensions by filling in new growth and restoring fullness, shape and balance.",
  },
  {
    name: "Training Session",
    slug: slugify("Training Session"),
    seoName: "Lash & Brow Training Session",
    alsoKnownAs: "eyelash extension course, lash training, brow training",
    price: 0,
    priceFormatted: "On Request",
    image: "/images/Teaching-1.jpeg",
    category: "Training",
    description:
      "Learn the craft of lashes and brows. Certified training, hands-on practice on live models, and essential safety guidance included.",
  },
  {
    name: "Lipbrush",
    slug: slugify("Lipbrush"),
    seoName: "Lip Blush",
    alsoKnownAs: "lip blushing, lip tattoo, semi-permanent lip colour",
    price: 300000,
    priceFormatted: "RWF 300,000",
    image: "/images/Lipbrush.jpeg",
    video: "/videos/Lipbrush.mp4",
    category: "Lipbrush",
    tagline: "LIP BLUSH | Timeless Elegance",
    description:
      "A luxurious semi-permanent lip enhancement designed to awaken your lips' natural beauty. Lip blush creates a delicate wash of color, refines lip definition, and enhances symmetry for a beautifully soft, naturally radiant finish. Your lips, perfected with elegance.",
  },
];

export const categories = [
  { key: "Brows", label: "Eyebrow Treatments" },
  { key: "Lash Lift", label: "Lash Lift & Perm" },
  { key: "Lashes", label: "Eyelash Extensions" },
  { key: "Retouch", label: "Touch-Ups & Retouch" },
  { key: "Lipbrush", label: "Lip Treatments" },
  { key: "Training", label: "Training Sessions" },
];

// Accepts the studio's name or the public one ("Lipbrush" or "Lip Blush").
export const getServiceByName = (name) => services.find((s) => s.name === name || s.seoName === name);

export const getServiceBySlug = (slug) => services.find((s) => s.slug === slug);

export const getServicesByCategory = (categoryKey) =>
  services.filter((s) => s.category === categoryKey);
