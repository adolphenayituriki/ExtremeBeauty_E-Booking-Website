import React from 'react';
import { Link } from 'react-router-dom';
import { SeoNoindex } from '../utils/Seo';

const NotFound = () => (
  <section className="pt-[150px] pb-24 px-5 bg-gray-950 text-white text-center min-h-[70vh]">
    <SeoNoindex />
    <p className="text-[0.7rem] tracking-[4px] uppercase text-gold mb-2 font-medium">Page not found</p>
    <h1 className="text-[2.2rem] mb-3 font-cormorant font-semibold text-white">We could not find that page</h1>
    <p className="text-gray-400 text-[0.88rem] mb-8">The link may be old or mistyped.</p>
    <div className="flex flex-wrap gap-3 justify-center">
      <Link to="/services" className="btn-primary">See Our Services</Link>
      <Link to="/" className="btn-secondary border-white/20 text-white hover:border-gold hover:text-gold hover:bg-gold/5">Home</Link>
    </div>
  </section>
);

export default NotFound;
