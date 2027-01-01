export const SITE_URL = 'https://www.extremebeautyrw.com';
export const SITE_NAME = 'Extreme Beauty Lashes & Brows';
export const SITE_SHORT = 'Extreme Beauty';
export const SITE_LOGO = `${SITE_URL}/logo/Logo-White-BG.jpg`;

const FP = '+250 785 069 349';
const ADDRESS = '105 KG 9th Ave, Nyarutarama, Kigali, Rwanda';

export function slugify(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/* Service FAQs: used for both the on-page questions and the FAQPage structured data. */
export function getServiceFaqs(service) {
  const name = service?.seoName || service?.name || '';
  const isTraining = service?.category === 'Training';
  const hasPrice = service?.price > 0;

  const faqs = [
    {
      q: `What is ${name}?`,
      a: `${service?.description || ''} It is also known as ${service?.alsoKnownAs || name}.`,
    },
    {
      q: `Where can I get ${name} in Kigali?`,
      a: `At Extreme Beauty Lashes & Brows, ${ADDRESS}. You can book online in a few minutes or call us on ${FP}.`,
    },
    {
      q: `How much does ${name} cost in Kigali?`,
      a: hasPrice
        ? `At Extreme Beauty Lashes & Brows in Nyarutarama, Kigali, the price is ${service.priceFormatted}. Your specialist confirms the exact price during your consultation.`
        : `The price is given on request. Call or WhatsApp us on ${FP} and we will explain the options.`,
    },
  ];

  if (!isTraining) {
    faqs.push({
      q: `How long does the appointment take?`,
      a: 'Appointments at our Nyarutarama studio typically take 45–120 minutes depending on the treatment. We use premium products, sterilised tools and strict hygiene standards.',
    });
    if (service?.name !== 'Lash Removal') {
      faqs.push({
        q: `How long do the results last?`,
        a: 'It depends on your natural lash and brow cycle and on aftercare. Our team gives you clear aftercare guidance and recommends the right follow-up.',
      });
    }
  }
  return faqs;
}

export function buildFaqJsonLd(service) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: getServiceFaqs(service).map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

export function buildServiceMeta(service) {
  const slug = slugify(service.name);
  const path = `/service/${slug}`;
  const seoName = service.seoName || service.name;
  const title = `${seoName} in Kigali | ${SITE_SHORT}`;
  // Google shows about 155 characters: what it is, where, the price, then how to book.
  // (No regex lookbehind here: it stops the whole site loading on iOS before 16.4.)
  const [first = '', second = ''] = (service.description || '').match(/[^.]+\./g) || [];
  const summary = first.length < 50 ? `${first}${second}` : first;
  const price = service.price > 0 ? `, ${service.priceFormatted}` : '';
  const description = `${seoName} in Kigali, Rwanda${price}. ${summary} Book online.`;
  // Photos uploaded in the admin are not files Google can open.
  const image = service.image?.startsWith('/') ? `${SITE_URL}${service.image}` : `${SITE_URL}/images/Hero-bg-Image-1.jpg`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: seoName,
    alternateName: [service.name, ...(service.alsoKnownAs || '').split(', ')].filter((n) => n && n !== seoName),
    areaServed: { '@type': 'City', name: 'Kigali' },
    description: service.description,
    image,
    url: `${SITE_URL}${path}`,
    provider: {
      '@type': 'BeautySalon',
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      telephone: '+250785069349',
      address: {
        '@type': 'PostalAddress',
        streetAddress: '105 KG 9th Ave, Nyarutarama',
        addressLocality: 'Kigali',
        addressCountry: 'RW',
      },
    },
  };

  if (service.price) {
    jsonLd.offers = {
      '@type': 'Offer',
      price: Number(service.price),
      priceCurrency: 'RWF',
      availability: 'https://schema.org/InStock',
      url: `${SITE_URL}${path}`,
    };
  }

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Services', item: `${SITE_URL}/services` },
      { '@type': 'ListItem', position: 3, name: seoName, item: `${SITE_URL}${path}` },
    ],
  };

  const faqJsonLd = buildFaqJsonLd(service);

  return { slug, path, seoName, title, description, image, jsonLd, breadcrumbJsonLd, faqJsonLd, faqs: getServiceFaqs(service) };
}

export const HOME_FAQS = [
  {
    q: 'Where is Extreme Beauty Lashes & Brows located?',
    a: `We are located at ${ADDRESS}. You can book an appointment online or contact us on +250 785 069 349 / +250 787 035 643.`,
  },
  {
    q: 'How long do eyelash extensions last?',
    a: 'A full set of eyelash extensions typically lasts 3-4 weeks with proper aftercare, after which a refill is recommended to keep your lashes looking full and fresh.',
  },
  {
    q: 'What lash styles do you offer?',
    a: 'We offer classic, hybrid, volume, mega volume and wispy lash sets. A classic set adds one extension per natural lash for a natural look, while volume and mega volume sets use ultra-fine fans for a fuller, more dramatic appearance.',
  },
  {
    q: 'Do you offer eyebrow services?',
    a: 'Yes. We specialise in eyebrow microblading, microshading, hybrid (combination) brows and brow lamination, all tailored to give you natural, well-defined eyebrows that suit your face.',
  },
  {
    q: 'When are you open?',
    a: 'We are open every day, including Sunday, from 8:00 to 23:00. Appointments are by booking, from the next day onwards.',
  },
];

export const buildHomeFaqJsonLd = (faqs) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
});

/* The business itself. scripts/postbuild.js adds these two blocks to every public page. */
export function buildSalonJsonLd(services) {
  const priced = services.filter((s) => s.price > 0);
  const prices = priced.map((s) => s.price);
  const rwf = (n) => `RWF ${n.toLocaleString('en-US')}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'BeautySalon',
    '@id': `${SITE_URL}/#salon`,
    name: SITE_NAME,
    description:
      'Professional lash & brow studio in Nyarutarama, Kigali, Rwanda. Eyelash extensions (classic, hybrid, volume, mega volume, wispy), lash lift, eyebrow microblading, microshading, hybrid brows, brow lamination, lip blush and lash & brow training.',
    image: `${SITE_URL}/images/Hero-bg-Image-1.jpg`,
    logo: SITE_LOGO,
    url: `${SITE_URL}/`,
    telephone: '+250787035643',
    email: 'extremebeautyrw.com@gmail.com',
    priceRange: `${rwf(Math.min(...prices))} - ${rwf(Math.max(...prices))}`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: '105 KG 9th Ave, Nyarutarama',
      addressLocality: 'Kigali',
      addressRegion: 'Kigali City',
      addressCountry: 'RW',
    },
    areaServed: { '@type': 'City', name: 'Kigali' },
    geo: { '@type': 'GeoCoordinates', latitude: -1.9536, longitude: 30.1037 },
    hasMap: 'https://maps.app.goo.gl/sCWWKFUmaUV8fXHY7?g_st=iwb',
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: '08:00',
      closes: '23:00',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+250785069349',
      contactType: 'customer service',
      availableLanguage: ['English', 'French', 'Kinyarwanda'],
    },
    sameAs: ['https://www.instagram.com/extreme_beauty.rw'],
    makesOffer: priced.map((s) => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Service', name: s.seoName || s.name, url: `${SITE_URL}/service/${s.slug}` },
      price: String(s.price),
      priceCurrency: 'RWF',
    })),
  };
}

export const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_NAME,
  alternateName: SITE_SHORT,
  url: `${SITE_URL}/`,
  publisher: { '@id': `${SITE_URL}/#salon` },
};
