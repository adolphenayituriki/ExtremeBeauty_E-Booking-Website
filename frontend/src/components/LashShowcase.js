import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiChevronLeft, FiChevronRight, FiPause, FiPlay, FiX } from 'react-icons/fi';

const LASH_ITEMS = [
  { type: 'image', src: '/lashes/Lashes%201.jpeg', label: 'Lash Set 01' },
  { type: 'image', src: '/lashes/Lahes%202.jpeg', label: 'Lash Set 02' },
  { type: 'image', src: '/lashes/lashes%203.jpeg', label: 'Lash Set 03' },
  { type: 'image', src: '/lashes/lashes%204.jpeg', label: 'Lash Set 04' },
  { type: 'video', src: '/lashes/lashes%205.mp4', poster: '/lashes/Lashes%201.jpeg', label: 'Lash Application' },
];

const LashShowcase = () => {
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(null);
  const isOpen = active !== null;

  useEffect(() => {
    if (!isOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActive(null);
      if (e.key === 'ArrowLeft') setActive((i) => (i - 1 + LASH_ITEMS.length) % LASH_ITEMS.length);
      if (e.key === 'ArrowRight') setActive((i) => (i + 1) % LASH_ITEMS.length);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const item = active === null ? null : LASH_ITEMS[active];

  return (
    <section className="py-16 px-5 bg-gray-950 text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(184,149,106,0.08)_0%,transparent_65%)] pointer-events-none" />
      <div className="max-w-[1200px] mx-auto relative mb-9">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <p className="text-[0.7rem] tracking-[4px] uppercase text-gold mb-2 font-medium">
              Lash Lookbook
            </p>
            <h2 className="text-[2rem] mb-2 text-white font-cormorant font-semibold">
              Lashes Made to Turn Heads
            </h2>
            <p className="text-gray-400 text-[0.88rem] max-w-[460px]">
              Slide through our latest sets and watch the application. Tap any look to see it up close.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play sliding lash gallery' : 'Pause sliding lash gallery'}
              className="inline-flex items-center gap-2 bg-white/10 text-white px-4 py-2.5 text-[0.7rem] font-semibold uppercase tracking-[1.5px] rounded-lg border border-white/15 cursor-pointer transition-all duration-300 hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-gold"
            >
              {paused ? <FiPlay size={13} /> : <FiPause size={13} />}
              {paused ? 'Play' : 'Pause'}
            </button>
            <Link
              to="/services?category=Lashes"
              className="inline-flex items-center gap-2 border border-white/20 text-white px-5 py-2.5 text-[0.7rem] font-semibold uppercase tracking-[1.5px] rounded-lg transition-all duration-300 hover:border-gold hover:text-gold hover:bg-gold/5"
            >
              Lash Styles <FiArrowRight size={13} />
            </Link>
            <Link
              to="/booking?service=Classic%20Set"
              className="inline-flex items-center gap-2 bg-gold text-black px-5 py-2.5 text-[0.7rem] font-semibold uppercase tracking-[1.5px] rounded-lg transition-all duration-300 hover:bg-gold-light hover:shadow-[0_8px_30px_rgba(184,149,106,0.3)]"
            >
              Book Lashes <FiArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>

      <div className={`lash-marquee relative ${paused ? 'is-paused' : ''}`}>
        <div
          className={`lash-marquee-track ${paused || active !== null ? 'is-paused' : ''}`}
          aria-hidden="true"
        >
          {[...LASH_ITEMS, ...LASH_ITEMS].map((entry, i) => (
            <button
              key={i}
              type="button"
              tabIndex={-1}
              onClick={() => setActive(i % LASH_ITEMS.length)}
              className="group relative mr-4 flex-shrink-0 w-[210px] sm:w-[250px] lg:w-[280px] h-[280px] sm:h-[320px] overflow-hidden rounded-2xl bg-black border border-white/10 text-left cursor-pointer focus:outline-none"
            >
              {entry.type === 'video' ? (
                <video
                  src={entry.src}
                  poster={entry.poster}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
              ) : (
                <img
                  src={entry.src}
                  alt={entry.label}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity duration-300" />
              <div className="absolute inset-x-0 bottom-0 p-4 flex items-center justify-between gap-2">
                <span className="text-[0.7rem] font-semibold uppercase tracking-[1.5px] text-white">
                  {entry.label}
                </span>
                <span className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white transition-all duration-300 group-hover:bg-gold group-hover:text-black">
                  <FiPlay size={13} className="ml-0.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
        <div className="absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-gray-950 to-transparent pointer-events-none" />
        <div className="absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-gray-950 to-transparent pointer-events-none" />
      </div>

      <div className="max-w-[1200px] mx-auto mt-6 flex flex-wrap items-center justify-center gap-2">
        {LASH_ITEMS.map((entry, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setActive(i)}
            aria-label={`Open ${entry.label}`}
            className={`h-1.5 rounded-full border-none cursor-pointer transition-all duration-300 ${active === i ? 'bg-gold w-5' : 'bg-white/25 hover:bg-white/50 w-1.5'}`}
          />
        ))}
      </div>

      {active !== null && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          onClick={() => setActive(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Lash lookbook viewer"
        >
          <button
            type="button"
            onClick={() => setActive(null)}
            aria-label="Close viewer"
            className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10 w-10 h-10 rounded-full bg-white/10 text-white border border-white/15 flex items-center justify-center cursor-pointer transition-all duration-300 hover:bg-gold hover:text-black focus:outline-none focus:ring-2 focus:ring-gold"
          >
            <FiX size={20} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActive((i) => (i - 1 + LASH_ITEMS.length) % LASH_ITEMS.length);
            }}
            aria-label="Previous look"
            className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/10 text-white border border-white/15 flex items-center justify-center cursor-pointer transition-all duration-300 hover:bg-gold hover:text-black focus:outline-none focus:ring-2 focus:ring-gold"
          >
            <FiChevronLeft size={20} />
          </button>

          <div
            className="max-w-[900px] w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            {item.type === 'video' ? (
              <video
                key={item.src}
                src={item.src}
                poster={item.poster}
                controls
                autoPlay
                muted
                loop
                playsInline
                className="max-h-[75vh] max-w-full rounded-2xl object-contain shadow-2xl"
              />
            ) : (
              <img
                src={item.src}
                alt={item.label}
                className="max-h-[75vh] max-w-full rounded-2xl object-contain shadow-2xl"
              />
            )}
            <div className="mt-4 flex items-center gap-4 text-white">
              <span className="text-[0.78rem] font-semibold uppercase tracking-[2px] text-gold">
                {item.label}
              </span>
              <span className="text-[0.72rem] text-white/50">
                {active + 1} / {LASH_ITEMS.length}
              </span>
              <Link
                to="/booking?service=Classic%20Set"
                onClick={() => setActive(null)}
                className="inline-flex items-center gap-1.5 text-[0.72rem] font-semibold uppercase tracking-[1.5px] text-white border-b border-gold pb-0.5 hover:text-gold transition-colors"
              >
                Book This Look <FiArrowRight size={12} />
              </Link>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActive((i) => (i + 1) % LASH_ITEMS.length);
            }}
            aria-label="Next look"
            className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/10 text-white border border-white/15 flex items-center justify-center cursor-pointer transition-all duration-300 hover:bg-gold hover:text-black focus:outline-none focus:ring-2 focus:ring-gold"
          >
            <FiChevronRight size={20} />
          </button>
        </div>
      )}
    </section>
  );
};

export default LashShowcase;
