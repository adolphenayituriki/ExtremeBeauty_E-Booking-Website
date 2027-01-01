import React from 'react';
import { resolveAssetUrl } from '../utils/adminApi';

/* Text, photo and dates come from the admin (Site Content > Home Page). */

/* Phones: photo on the left, message on the right. Computers: a poster with the message over the photo. */
const SeasonGreeting = ({ title, subtitle, text, image, image2 }) => (
  <div className="order-first lg:order-none flex justify-center items-center">
    <div className="relative w-full max-w-[440px] lg:max-w-[390px] lg:h-[470px] flex lg:items-end overflow-hidden bg-black/70 border border-gold/50 rounded-3xl lg:shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
      <div className="relative w-[36%] shrink-0 lg:absolute lg:inset-0 lg:w-full">
        <img
          src={resolveAssetUrl(image)}
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-[25%_50%]"
        />
        {image2 && (
          <img
            src={resolveAssetUrl(image2)}
            alt=""
            className="greeting-photo-2 absolute inset-0 w-full h-full object-cover object-[25%_50%]"
          />
        )}
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-t from-black via-black/60 via-35% to-transparent to-60%" />
      </div>
      <div className="relative flex-1 px-4 py-4 lg:px-7 lg:pb-6 text-left lg:text-center">
        <h2 className="font-cormorant font-bold text-white text-[1.7rem] lg:text-[2.6rem] leading-[1.1] mb-1">
          {title}
        </h2>
        <p className="font-cormorant italic text-[#e8cf9f] text-[1.1rem] lg:text-[1.35rem] leading-[1.3] mb-2">
          {subtitle}
        </p>
        <p className="text-gray-100 text-[0.78rem] lg:text-[0.85rem] leading-[1.55]">
          {text}
        </p>
      </div>
    </div>
  </div>
);

export default SeasonGreeting;
