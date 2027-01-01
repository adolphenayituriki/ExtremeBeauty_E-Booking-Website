import { HOME_FAQS } from './seoData';

/* The home page sections the admin can switch on/off and edit (Site Content > Home Page).
   Each one is saved in the database under `home.<key>`; anything not saved yet uses `defaults`.
   Field types: text, area, image, media (image or video address), type, monthday, percent, who. */

const heading = [
  { name: 'eyebrow', label: 'Small text above', type: 'text' },
  { name: 'title', label: 'Title', type: 'text' },
  { name: 'text', label: 'Text', type: 'area' },
];

const greetingFields = [
  { name: 'title', label: 'Title', type: 'text' },
  { name: 'subtitle', label: 'Second line', type: 'text' },
  { name: 'text', label: 'Message', type: 'area' },
  { name: 'image', label: 'Photo', type: 'image' },
  { name: 'image2', label: 'Second photo (optional, the two take turns)', type: 'image' },
  { name: 'from', label: 'First day', type: 'monthday' },
  { name: 'to', label: 'Last day', type: 'monthday' },
];

export const HOME_BLOCKS = [
  {
    key: 'hero',
    label: 'Top banner text',
    hint: 'The slides and numbers are in the Live Content tab.',
    alwaysOn: true,
    fields: [
      { name: 'eyebrow', label: 'Small text above', type: 'text' },
      { name: 'text', label: 'Text', type: 'area' },
    ],
    defaults: {
      eyebrow: 'Eyelash Extensions & Brow Studio in Kigali',
      text: 'Extreme Beauty Lashes & Brows offers world-class beauty services in the heart of Kigali.',
    },
  },
  {
    key: 'christmas',
    label: 'Christmas greeting',
    hint: 'When on, it shows every year between the two dates, then hides by itself.',
    fields: greetingFields,
    defaults: {
      title: 'Merry Christmas',
      subtitle: '& a Happy New Year',
      text: 'To all our wonderful clients: thank you for your trust. We wish you joy, love and beauty.',
      image: '/images/christmas-tree.jpg',
      image2: '',
      from: '12-01',
      to: '12-31',
    },
  },
  {
    key: 'newYear',
    label: 'Happy New Year greeting',
    hint: 'Shows every year between the two dates, then hides by itself. It replaces the Christmas greeting if the dates overlap.',
    fields: greetingFields,
    defaults: {
      title: 'Happy New Year',
      subtitle: 'New year, new glow',
      text: 'To all our wonderful clients: thank you for your trust. We wish you a year full of joy, love and beauty.',
      image: '/images/new-year-lashes.jpg',
      image2: '/images/christmas-tree.jpg',
      from: '01-01',
      to: '01-15',
    },
  },
  {
    key: 'menu',
    label: 'Price list menu',
    hint: 'The "Open Menu" buttons and the picture they open. Update this picture when your prices change.',
    fields: [
      { name: 'button', label: 'Button text', type: 'text' },
      { name: 'image', label: 'Menu picture', type: 'image' },
    ],
    defaults: { button: 'Open Menu', image: '/Menu.jpeg' },
  },
  {
    // Defaults must match getBookingOffer in backend/utils/pricing.js.
    key: 'bookingOffer',
    label: 'Booking discount',
    hint: 'Taken off the price of new bookings, and shown on the booking page, the receipt and the email to the client.',
    words: ['On', 'Off'],
    fields: [
      { name: 'percent', label: 'Discount (%)', type: 'percent' },
      { name: 'who', label: 'Who gets it', type: 'who' },
    ],
    defaults: { percent: 10, who: 'all' },
  },
  {
    key: 'notice',
    label: 'Pop-up announcement',
    hint: 'The small card in the corner, on every public page. Change the title to show it again to people who closed it.',
    fields: [
      { name: 'badge', label: 'Label', type: 'text' },
      { name: 'title', label: 'Title', type: 'text' },
      { name: 'text', label: 'Text', type: 'area' },
      { name: 'button', label: 'Button text', type: 'text' },
      { name: 'link', label: 'Button opens (page address)', type: 'text' },
      { name: 'image', label: 'Photo', type: 'image' },
    ],
    defaults: {
      badge: 'New Service',
      title: 'Lip Blush is here',
      text: 'A luxurious semi-permanent lip enhancement for a soft, radiant finish.',
      button: 'View',
      link: '/service/lipbrush',
      image: '/images/Lipbrush.jpeg',
    },
  },
  {
    key: 'categories',
    label: 'Our Categories',
    hint: 'The cards themselves are in the Live Content tab.',
    fields: heading,
    defaults: { eyebrow: 'What We Offer', title: 'Our Categories', text: 'Discover our professional beauty services' },
  },
  {
    key: 'featured',
    label: 'Featured Treatments',
    hint: 'The treatments themselves are in the Live Content tab.',
    fields: heading,
    defaults: {
      eyebrow: 'Popular Services',
      title: 'Featured Treatments',
      text: 'Handpicked services our clients love most. Each treatment is crafted with precision and care.',
    },
  },
  {
    key: 'lipBlush',
    label: 'Lip Blush showcase',
    fields: [
      ...heading,
      { name: 'note', label: 'Short note', type: 'text' },
      { name: 'price', label: 'Price', type: 'text' },
      { name: 'video', label: 'Video 1 address', type: 'media' },
      { name: 'videoLabel', label: 'Video 1 label', type: 'text' },
      { name: 'video2', label: 'Video 2 address', type: 'media' },
      { name: 'video2Label', label: 'Video 2 label', type: 'text' },
      { name: 'video2Price', label: 'Video 2 price', type: 'text' },
    ],
    defaults: {
      eyebrow: 'Featured Treatment',
      title: 'Lip Blush',
      text: "A luxurious semi-permanent lip enhancement designed to awaken your lips' natural beauty. Lip blush creates a delicate wash of color, refines lip definition and enhances symmetry for a beautifully soft, naturally radiant finish.",
      note: 'Timeless Elegance',
      price: 'RWF 300,000',
      video: '/videos/Lipbrush.mp4',
      videoLabel: 'New Service',
      video2: '/videos/Lash%20extensions%20Removal.mp4',
      video2Label: 'Lash Removal',
      video2Price: 'RWF 5,000',
    },
  },
  {
    key: 'lookbook',
    label: 'Lash Lookbook',
    fields: heading,
    items: {
      label: 'Photo or video',
      fields: [
        { name: 'type', label: 'Type', type: 'type' },
        { name: 'label', label: 'Label', type: 'text' },
        { name: 'src', label: 'Photo or video', type: 'media' },
      ],
      template: { type: 'image', src: '', label: '' },
    },
    defaults: {
      eyebrow: 'Lash Lookbook',
      title: 'Lashes Made to Turn Heads',
      text: 'Slide through our latest sets and watch the application. Tap any look to see it up close.',
      items: [
        { type: 'image', src: '/lashes/Lashes%201.jpeg', label: 'Lash Set 01' },
        { type: 'image', src: '/lashes/Lahes%202.jpeg', label: 'Lash Set 02' },
        { type: 'image', src: '/lashes/lashes%203.jpeg', label: 'Lash Set 03' },
        { type: 'image', src: '/lashes/lashes%204.jpeg', label: 'Lash Set 04' },
        { type: 'video', src: '/lashes/lashes%205.mp4', label: 'Lash Application' },
      ],
    },
  },
  {
    key: 'teaching',
    label: 'How We Create Your Look',
    fields: heading,
    items: {
      label: 'Step',
      fields: [
        { name: 'title', label: 'Title', type: 'text' },
        { name: 'description', label: 'Text', type: 'area' },
        { name: 'image', label: 'Photo', type: 'image' },
      ],
      template: { title: '', description: '', image: '' },
    },
    defaults: {
      eyebrow: 'Learn The Craft',
      title: 'How We Create Your Look',
      text: "Here's how we train, prepare and perfect each treatment.",
      items: [
        { title: 'Consultation', image: '/images/Teaching-1.jpeg', description: 'We begin by understanding your natural features and the look you want to achieve.' },
        { title: 'Design & Mapping', image: '/images/Teaching-2.jpg', description: 'Your lash line and brows are carefully mapped for perfect proportion and symmetry.' },
        { title: 'Application', image: '/images/Teaching-4.jpg', description: 'Precision placement, lash by lash, technique by technique, for a seamless finish.' },
      ],
    },
  },
  {
    key: 'gallery',
    label: 'Gallery Showcase',
    hint: 'The photos are in the Gallery / Media tab.',
    fields: [
      ...heading,
      { name: 'sideEyebrow', label: 'Side box: small text', type: 'text' },
      { name: 'sideTitle', label: 'Side box: title', type: 'text' },
      { name: 'sideText', label: 'Side box: text', type: 'area' },
    ],
    defaults: {
      eyebrow: 'Our Work',
      title: 'Gallery Showcase',
      text: 'A glimpse into the artistry behind every treatment.',
      sideEyebrow: 'Client Impressions',
      sideTitle: 'Trusted by Hundreds',
      sideText: 'From the consultation to the final result, everything was seamless. My brows look so natural. People keep asking where I got them done. Best lash experience in Kigali. The volume set was exactly what I wanted, full but still lightweight. The brow lamination completely changed my look. Clean studio, friendly staff, and results that lasted.',
    },
  },
  {
    key: 'videos',
    label: 'Featured Videos',
    hint: 'The videos are in the Live Content tab.',
    fields: heading.slice(0, 2),
    defaults: { eyebrow: 'See Our Work', title: 'Featured Videos' },
  },
  {
    key: 'reviews',
    label: 'Client reviews and suggestion box',
    hint: 'Approve or hide single reviews on the reviews page of the admin.',
    fields: [],
    defaults: {},
  },
  {
    key: 'cta',
    label: 'Ready For Your Transformation?',
    fields: heading.slice(1),
    defaults: {
      title: 'Ready For Your Transformation?',
      text: "Don't wait to look and feel your best. Our expert artists are ready to bring out your natural beauty.",
    },
  },
  {
    key: 'faq',
    label: 'Questions and answers',
    fields: [
      { name: 'title', label: 'Title', type: 'text' },
      { name: 'text', label: 'Introduction', type: 'area' },
      { name: 'subtitle', label: 'Title above the questions', type: 'text' },
    ],
    items: {
      label: 'Question',
      fields: [
        { name: 'q', label: 'Question', type: 'text' },
        { name: 'a', label: 'Answer', type: 'area' },
      ],
      template: { q: '', a: '' },
    },
    defaults: {
      title: 'Eyelash Extensions & Eyebrow Microblading in Kigali, Rwanda',
      text: 'Extreme Beauty Lashes & Brows is a professional lash and brow studio in Nyarutarama, Kigali. We specialise in eyelash extensions, volume lashes, mega volume lashes, hybrid lashes and lash lift, plus eyebrow microblading, microshading, hybrid brows and brow lamination. Whether you want a natural classic set or a dramatic volume look, our trained artists tailor every treatment to your features. Book your lash and brow appointment online today.',
      subtitle: 'Lash & Brow Questions, Answered',
      items: HOME_FAQS.map(({ q, a }) => ({ q, a })),
    },
  },
];

export const blockStorageKey = (key) => `home.${key}`;

/* `all` is what /api/content/all returns (or null): every block, saved values over the defaults. */
export const readBlocks = (all) => Object.fromEntries(HOME_BLOCKS.map(({ key, defaults }) => {
  const saved = all?.[blockStorageKey(key)];
  const block = { on: true, ...defaults, ...(saved && typeof saved === 'object' ? saved : {}) };
  if (defaults.items && !Array.isArray(block.items)) block.items = defaults.items;
  return [key, block];
}));

/* The greeting to show today, if any. New Year wins over Christmas. */
export const greetingInSeason = ({ newYear, christmas }) => [newYear, christmas].find((g) => g.on && isInSeason(g.from, g.to));

/* from/to are "MM-DD" and repeat every year; the period may cross the new year. */
export const isInSeason = (from, to, date = new Date()) => {
  const today = `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return from <= to ? today >= from && today <= to : today >= from || today <= to;
};
