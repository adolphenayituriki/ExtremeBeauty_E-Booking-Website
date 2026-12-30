import React, { useEffect, useRef } from 'react';
import { FiBookOpen, FiX } from 'react-icons/fi';

/* Animated button that opens the price list picture (public/Menu.jpeg) over the page.
   The native <dialog> handles the Escape key, keyboard focus and stacking above everything else. */
const MenuButton = () => {
  const dialogRef = useRef(null);

  useEffect(() => () => { document.body.style.overflow = ''; }, []);

  const open = () => {
    dialogRef.current.showModal();
    document.body.style.overflow = 'hidden';
  };
  const close = () => dialogRef.current.close();

  return (
    <>
      <button type="button" onClick={open} aria-haspopup="dialog" className="menu-button">
        <FiBookOpen size={18} className="menu-button-icon" aria-hidden="true" /> Open Menu
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Price list"
        onClose={() => { document.body.style.overflow = ''; }}
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}
        className="menu-dialog"
      >
        <div className="sticky top-0 h-0 z-10">
          <button
            type="button"
            onClick={close}
            aria-label="Close menu"
            className="absolute top-3 right-3 w-11 h-11 rounded-full bg-black text-white flex items-center justify-center border-none cursor-pointer transition-colors duration-300 hover:bg-gold"
          >
            <FiX size={20} />
          </button>
        </div>
        <img
          src="/Menu.jpeg"
          alt="Extreme Beauty Lashes & Brows price list"
          width="873"
          height="1280"
          loading="lazy"
          className="block w-full h-auto"
        />
      </dialog>
    </>
  );
};

export default MenuButton;
