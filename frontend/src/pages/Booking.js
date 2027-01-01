import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiCheckCircle, FiSearch, FiCalendar, FiClock, FiUser, FiPhone, FiMail, FiMessageSquare, FiArrowRight, FiCheck, FiArrowLeft } from 'react-icons/fi';
import { categories } from '../data/services';
import { useServices } from '../utils/liveServices';
import { useSiteContent } from '../utils/content';
import { offerPrice, offerText } from '../utils/offer';
import Receipt from '../components/Receipt';
import Seo from '../utils/Seo';
import API_URL from '../utils/apiConfig';

const LipbrushImageSlider = ({ className = "w-full h-full object-cover" }) => {
  const images = ['/images/Lipbrush.jpeg', '/images/Lipbrush.png'];
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length);
    }, 2500);

    return () => clearInterval(interval);
  }, [images.length]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {images.map((image, index) => (
        <img
          key={index}
          src={image}
          alt="Lipbrush treatment - Extreme Beauty"
          className={`absolute inset-0 w-full h-full object-contain bg-gray-50 transition-all duration-[1500ms] ease-in-out ${
            index === currentIndex ? 'opacity-100 scale-105' : 'opacity-0 scale-100'
          }`}
          loading="lazy"
          decoding="async"
        />
      ))}
    </div>
  );
};

async function safePost(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const contentType = response.headers.get('content-type');
  if (!contentType || !contentType.includes('application/json')) {
    console.error('Expected JSON but received non-JSON response');
    throw new Error('The server is currently unavailable. Please try again later.');
  }
  const json = await response.json();
  if (!response.ok) {
    const err = new Error(json.message || 'Request failed.');
    err.status = response.status;
    err.code = json.code;
    throw err;
  }
  return json.data !== undefined ? json.data : json;
}

// "2026-12-18" -> "Friday, 18 December 2026", read as a calendar day (no timezone shift).
const formatDay = (ymd, opts = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) => {
  if (!ymd) return '';
  const [y, m, d] = String(ymd).slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' });
};

const toLocalYmd = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// The price, with the regular one crossed out when there is a discount.
const Price = ({ regular, reduced, oldClassName = 'text-gray-400' }) => (reduced ? (
  <><s className={`font-normal mr-1.5 ${oldClassName}`}>{regular}</s>{reduced}</>
) : regular);

const Booking = () => {
  const [searchParams] = useSearchParams();
  const { services } = useServices();
  const { blocks } = useSiteContent();
  const offer = blocks.bookingOffer;
  const offerNote = offerText(offer);
  const [step, setStep] = useState(1);
  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedService, setSelectedService] = useState(null);
  const [formData, setFormData] = useState({
    firstName: '', lastName: '', email: '', phone: '',
    service: '', date: '', time: '', message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [bookingResult, setBookingResult] = useState(null);

  // A service in the address is selected once, even if it is only found after the list is refreshed.
  const handledParam = useRef(null);
  useEffect(() => {
    const serviceParam = searchParams.get('service');
    if (!serviceParam || handledParam.current === serviceParam) return;
    const svc = services.find((s) => s.name === serviceParam || s.seoName === serviceParam);
    if (svc) {
      handledParam.current = serviceParam;
      setSelectedService(svc);
      setFormData((prev) => ({ ...prev, service: svc.name }));
      setStep(2);
    }
  }, [searchParams, services]);

  // Keep the chosen service in step with the admin: its price may change, or it may be hidden.
  const chosenName = selectedService?.name;
  useEffect(() => {
    if (!chosenName) return;
    const current = services.find((s) => s.name === chosenName);
    setSelectedService(current || null);
    if (!current) {
      setFormData((prev) => ({ ...prev, service: '' }));
      setStep(1);
    }
  }, [services, chosenName]);

  // Availability of the chosen date: 'idle' (no date yet), 'loading', 'ready' or 'error'.
  const [availability, setAvailability] = useState({ status: 'idle', available: [], bookedCount: 0 });
  const [availabilityReload, setAvailabilityReload] = useState(0);

  useEffect(() => {
    if (!formData.date) {
      setAvailability({ status: 'idle', available: [], bookedCount: 0 });
      return undefined;
    }
    let cancelled = false;
    setAvailability((prev) => ({ ...prev, status: 'loading' }));
    fetch(`${API_URL}/api/bookings/availability?date=${encodeURIComponent(formData.date)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Could not load times.');
        return json.data;
      })
      .then((data) => {
        if (cancelled) return;
        const available = data.availableTimes || [];
        setAvailability({ status: 'ready', available, bookedCount: (data.bookedTimes || []).length });
        // A time picked earlier that is now taken is cleared, so it can never be submitted.
        setFormData((prev) => (prev.time && !available.includes(prev.time) ? { ...prev, time: '' } : prev));
      })
      .catch(() => {
        if (!cancelled) setAvailability({ status: 'error', available: [], bookedCount: 0 });
      });
    return () => { cancelled = true; };
  }, [formData.date, availabilityReload]);

  const handleServiceSelect = (svc) => {
    setSelectedService(svc);
    setFormData((prev) => ({ ...prev, service: svc.name }));
    setStep(2);
    toast.info(`Selected: ${svc.name} — ${offerPrice(offer, svc.priceFormatted) || svc.priceFormatted}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    // A new date means a new set of free times: the old pick no longer applies.
    if (name === 'date') setFormData({ ...formData, date: value, time: '' });
    else setFormData({ ...formData, [name]: value });
  };

  const selectTime = (slot) => setFormData((prev) => ({ ...prev, time: slot }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.firstName.trim()) { toast.warning('Please enter your first name'); return; }
    if (!formData.lastName.trim()) { toast.warning('Please enter your last name'); return; }
    if (!formData.email.trim()) { toast.warning('Please enter your email'); return; }
    if (!formData.phone.trim()) { toast.warning('Please enter your phone number'); return; }
    if (!formData.date) { toast.warning('Please select a preferred date'); return; }
    if (!formData.time) { toast.warning('Please select an available time'); return; }
    setSubmitting(true);
    try {
      const data = await safePost(`${API_URL}/api/bookings`, formData);
      setBookingResult(data);
      toast.success('Booking confirmed successfully!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      if (error.status === 409) {
        // Someone took this time while the form was open: drop it and refresh the free times.
        setFormData((prev) => ({ ...prev, time: '' }));
        setAvailabilityReload((n) => n + 1);
      }
      toast.error(error.message || 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return toLocalYmd(tomorrow);
  };

  const inputBase = "w-full px-4 py-3.5 bg-gray-50 border border-gray-200 text-[0.85rem] text-black outline-none rounded-xl placeholder:text-gray-400 transition-all duration-200 focus:bg-white focus:border-gold focus:ring-2 focus:ring-gold/20";
  const labelBase = "flex items-center text-[0.7rem] font-semibold uppercase tracking-[1.5px] text-gray-500 mb-2";

  if (bookingResult) {
    const dateStr = formatDay(bookingResult.date);
    const bookedService = services.find((s) => s.name === bookingResult.service);

    return (
      <>
        {/* ── Header ── */}
        <div className="pt-[110px] pb-12 bg-gray-950 text-white text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(184,149,106,0.08)_0%,transparent_70%)]" />
          <div className="container mx-auto px-5 relative z-10">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-5">
              <FiCheckCircle size={38} className="text-emerald-400" />
            </div>
            <p className="text-[0.7rem] tracking-[4px] uppercase text-gold mb-2 font-medium">Confirmation</p>
            <h1 className="text-[2.2rem] font-cormorant font-semibold text-white mb-3">Thank You!</h1>
            <p className="text-gray-400 text-[0.85rem] max-w-md mx-auto mb-5">
              Your appointment is confirmed for <span className="text-white font-medium">{dateStr} at {bookingResult.time}</span>.
              {bookingResult.email ? <> A confirmation has been sent to <span className="text-white">{bookingResult.email}</span>.</> : null}
            </p>
            {bookingResult.bookingRef && (
              <div className="inline-flex flex-col items-center gap-1">
                <span className="inline-block px-4 py-1.5 text-[0.8rem] font-semibold uppercase tracking-[2px] rounded-full bg-white/5 border border-white/10 text-white">
                  Ref: {bookingResult.bookingRef}
                </span>
                <span className="text-[0.7rem] text-gray-500">Keep this reference to track or ask about your booking.</span>
              </div>
            )}
            {bookingResult.discount?.price && (
              <p className="mt-5 mb-0 text-[0.95rem] text-white">
                <strong className="text-gold">You have {bookingResult.discount.percent}% off.</strong> You pay {bookingResult.discount.price} instead of {bookingResult.price}.
              </p>
            )}
            {bookingResult.premium?.membershipRef && (
              <div className="mt-6 mx-auto max-w-md rounded-2xl border border-gold/40 bg-gold/10 px-5 py-4 text-left flex items-start gap-3">
                <span className="w-9 h-9 rounded-full bg-gold text-black flex items-center justify-center shrink-0 font-bold" aria-hidden="true">&#9733;</span>
                <div>
                  <p className="text-[0.66rem] uppercase tracking-[2px] text-gold font-semibold m-0">Lash Member {bookingResult.premium.membershipRef}</p>
                  <p className="text-[0.84rem] text-gray-200 m-0 mt-1 leading-relaxed">
                    {bookingResult.premium.covered
                      ? 'We recognised your membership: this appointment is a priority booking and is covered by your membership. Nothing to pay at your visit.'
                      : 'We recognised your membership: this appointment is a priority booking. This is not a lash service, so it is charged as usual, with any member offers that apply.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <section className="py-10 px-5 bg-white">
          <div className="max-w-[560px] mx-auto">

            {/* ── Service Summary Card ── */}
            {bookedService && (
              <div className="mb-8 rounded-2xl overflow-hidden border border-gray-200/60 shadow-sm">
                <div className="relative h-[180px]">
                  {bookedService.name === 'Lipbrush' ? (
                    <LipbrushImageSlider />
                  ) : (
                    <img src={bookedService.image} alt={bookedService.name} className="w-full h-full object-cover" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <span className="absolute top-4 right-4 inline-block px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[1px] rounded-full bg-emerald-500 text-white">
                    Approved
                  </span>
                  <div className="absolute bottom-5 left-5 right-5">
                    <div className="flex items-end justify-between">
                      <div>
                        <p className="text-white/70 text-[0.68rem] tracking-[2px] uppercase mb-1">{bookedService.category}</p>
                        <h3 className="text-white text-[1.3rem] font-cormorant font-semibold">{bookedService.name}</h3>
                      </div>
                      <div className="bg-gold text-black text-[0.88rem] font-bold px-3 py-1.5 rounded-xl whitespace-nowrap"><Price regular={bookingResult.price || bookedService.priceFormatted} reduced={bookingResult.discount?.price} oldClassName="text-black/60" /></div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── Appointment Details ── */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-2 h-2 rounded-full bg-gold" />
                <h3 className="text-[0.85rem] font-semibold text-black">Appointment Details</h3>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 overflow-hidden">
                {[
                  { icon: <FiCalendar size={14} className="text-gold" />, label: 'Date', value: dateStr },
                  { icon: <FiClock size={14} className="text-gold" />, label: 'Time', value: bookingResult.time },
                  { icon: <FiUser size={14} className="text-gold" />, label: 'Client', value: `${bookingResult.firstName} ${bookingResult.lastName}` },
                  { icon: <FiPhone size={14} className="text-gold" />, label: 'Phone', value: bookingResult.phone },
                  ...(bookingResult.email ? [{ icon: <FiMail size={14} className="text-gold" />, label: 'Email', value: bookingResult.email }] : []),
                  ...(bookingResult.message ? [{ icon: <FiMessageSquare size={14} className="text-gold" />, label: 'Notes', value: bookingResult.message }] : []),
                ].map((item, i, arr) => (
                  <div key={i} className={`flex items-center gap-3 px-4 py-2.5 ${i < arr.length - 1 ? 'border-b border-gray-100' : ''}`}>
                    <span className="shrink-0">{item.icon}</span>
                    <span className="text-[0.7rem] text-gray-400 w-14 shrink-0">{item.label}</span>
                    <span className="text-[0.8rem] text-black font-medium truncate">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Download Receipt ── */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-2 h-2 rounded-full bg-gold" />
                <h3 className="text-[0.85rem] font-semibold text-black">Download Receipt</h3>
              </div>
              <Receipt booking={bookingResult} />
            </div>

            {/* ── Action Buttons ── */}
            <div className="space-y-2.5">
              <Link
                to="/tracking"
                className="flex items-center justify-center gap-2 w-full bg-black text-white py-2.5 text-[0.72rem] font-semibold uppercase tracking-[1.5px] rounded-lg border-none cursor-pointer transition-all duration-300 hover:bg-gold text-center"
              >
                <FiSearch size={13} /> Track Your Booking
              </Link>
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/"
                  className="flex items-center justify-center gap-2 py-2.5 text-[0.72rem] font-semibold uppercase tracking-[1.5px] text-black border border-gray-200 rounded-lg cursor-pointer transition-all duration-300 hover:border-gold hover:text-gold bg-white text-center"
                >
                  Home
                </Link>
                <Link
                  to="/services"
                  className="flex items-center justify-center gap-2 py-2.5 text-[0.72rem] font-semibold uppercase tracking-[1.5px] text-black border border-gray-200 rounded-lg cursor-pointer transition-all duration-300 hover:border-gold hover:text-gold bg-white text-center"
                >
                  Services
                </Link>
              </div>
            </div>

          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <Seo
        title="Book a Lash or Brow Appointment in Kigali | Extreme Beauty"
        description="Book your lash or brow treatment at Extreme Beauty Lashes & Brows, Kigali. Choose a service, pick a time and confirm your appointment online."
        path="/booking"
      />
      <div className="pt-[110px] pb-10 bg-gray-950 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(184,149,106,0.08)_0%,transparent_70%)]" />
        <div className="container mx-auto px-5 relative z-10">
          <p className="text-[0.7rem] tracking-[4px] uppercase text-gold mb-2 font-medium">Schedule Your Visit</p>
          <h1 className="text-[2rem] mb-2 font-cormorant font-semibold text-white">Book a Lash or Brow Appointment</h1>
          <p className="text-gray-400 text-[0.85rem]">Choose your service and reserve your spot</p>
        </div>
      </div>

      <section className="py-12 px-5 bg-white">
        <div className="max-w-[960px] mx-auto">

          {/* Progress Steps */}
          <div className="flex items-center justify-center gap-0 mb-8">
            {[
              { num: 1, label: 'Service' },
              { num: 2, label: 'Details' },
              { num: 3, label: 'Confirm' },
            ].map((s, i) => (
              <React.Fragment key={s.num}>
                <div className="flex items-center gap-1.5">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[0.68rem] font-semibold transition-all duration-300 ${
                    step >= s.num ? 'bg-black text-white' : 'bg-gray-100 text-gray-400'
                  }`}>
                    {step > s.num ? <FiCheck size={12} /> : s.num}
                  </div>
                  <span className={`text-[0.72rem] font-medium hidden sm:block ${step >= s.num ? 'text-black' : 'text-gray-400'}`}>{s.label}</span>
                </div>
                {i < 2 && (
                  <div className={`w-10 h-[2px] mx-2.5 rounded-full transition-all duration-300 ${step > s.num ? 'bg-black' : 'bg-gray-200'}`} />
                )}
              </React.Fragment>
            ))}
          </div>

          {/* STEP 1: Service Selection */}
          {step === 1 && (
            <div className="animate-fade-in">
              <div className="text-center mb-6">
                <h2 className="text-[1.2rem] font-cormorant font-semibold text-black mb-1">Choose Your Service</h2>
                <p className="text-[0.78rem] text-gray-400">Select the treatment you'd like to book</p>
                {offerNote && <p className="inline-block mt-3 px-4 py-2 rounded-full bg-gold text-black text-[0.85rem] font-semibold">{offerNote}</p>}
              </div>

              {/* Category Filter Tabs */}
              <div className="flex flex-wrap items-center gap-2 mb-6">
                <button
                  type="button"
                  onClick={() => setActiveCategory('all')}
                  className={`px-4 py-2 rounded-full text-[0.75rem] font-medium border transition-all duration-300 cursor-pointer ${
                    activeCategory === 'all'
                      ? 'bg-black text-white border-black'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                  }`}
                >
                  All Services
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setActiveCategory(cat.key)}
                    className={`px-4 py-2 rounded-full text-[0.75rem] font-medium border transition-all duration-300 cursor-pointer ${
                      activeCategory === cat.key
                        ? 'bg-black text-white border-black'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {categories
                .filter((cat) => activeCategory === 'all' || activeCategory === cat.key)
                .map((cat) => {
                const catServices = services.filter((s) => s.category === cat.key);
                if (!catServices.length) return null;
                return (
                  <div key={cat.key} className="mb-6">
                    <div className="mb-3">
                      <p className="text-[0.78rem] tracking-[3px] uppercase font-cormorant font-semibold text-gray-900 border-b border-gold/30 pb-1.5">{cat.label}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {catServices.map((svc) => (
                        <button
                          key={svc.name}
                          type="button"
                          onClick={() => handleServiceSelect(svc)}
                          className="group flex items-center gap-3 p-3.5 rounded-2xl border border-gray-200 bg-white text-left transition-all duration-300 cursor-pointer hover:border-gold/40 hover:shadow-[0_4px_20px_rgba(184,149,106,0.1)]"
                        >
                          {svc.video ? (
                            <video src={svc.video} poster={svc.image} aria-label={svc.name} autoPlay muted loop playsInline preload="metadata" className="w-14 h-14 rounded-xl object-cover shrink-0 group-hover:scale-105 transition-transform duration-300" />
                          ) : (
                            <img src={svc.image} alt={svc.name} className="w-14 h-14 rounded-xl object-cover shrink-0 group-hover:scale-105 transition-transform duration-300" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-[0.82rem] font-semibold text-black mb-0.5 group-hover:text-gold transition-colors">{svc.name}</p>
                            <p className="text-[0.72rem] text-gold font-bold"><Price regular={svc.priceFormatted} reduced={offerPrice(offer, svc.priceFormatted)} /></p>
                          </div>
                          <FiArrowRight size={14} className="text-gray-300 group-hover:text-gold group-hover:translate-x-1 transition-all duration-300 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* STEP 2: Service Preview + Details */}
          {step === 2 && selectedService && (
            <div className="animate-fade-in grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-8 items-start">

              {/* ── Left Column: Service Preview + Summary (sticky) ── */}
              <div className="space-y-5 lg:sticky lg:top-28">

                {/* Service Preview Card */}
                <div className="rounded-2xl overflow-hidden border border-gray-200/60 shadow-sm">
                  <div className="relative h-[200px]">
                      {selectedService.name === 'Lipbrush' ? (
                        <LipbrushImageSlider />
                      ) : selectedService.video ? (
                        <video src={selectedService.video} poster={selectedService.image} aria-label={selectedService.name} autoPlay muted loop playsInline preload="metadata" className="w-full h-full object-cover" />
                      ) : (
                        <img src={selectedService.image} alt={selectedService.name} className="w-full h-full object-cover" />
                      )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    <span className="absolute top-4 right-4 bg-black/40 backdrop-blur-sm text-white text-[0.68rem] font-medium px-3 py-1.5 rounded-full">{selectedService.category}</span>
                    <div className="absolute bottom-5 left-5 right-5">
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-white/70 text-[0.68rem] tracking-[2px] uppercase mb-1">Selected Service</p>
                          <h3 className="text-white text-[1.3rem] font-cormorant font-semibold">{selectedService.name}</h3>
                        </div>
                        <div className="bg-gold text-black text-[0.88rem] font-bold px-3 py-1.5 rounded-xl whitespace-nowrap"><Price regular={selectedService.priceFormatted} reduced={offerPrice(offer, selectedService.priceFormatted)} oldClassName="text-black/60" /></div>
                      </div>
                    </div>
                  </div>
                  <div className="p-5 bg-white">
                    <p className="text-[0.82rem] text-gray-500 leading-[1.7]">{selectedService.description}</p>
                    <button onClick={() => setStep(1)} className="mt-3 flex items-center gap-1.5 text-[0.78rem] text-gold font-medium hover:underline cursor-pointer bg-transparent border-none p-0">
                      <FiArrowLeft size={13} /> Change service
                    </button>
                  </div>
                </div>

                {/* Booking Summary Card */}
                <div className="rounded-2xl border border-gray-200/60 bg-white p-5 shadow-sm">
                  <p className="text-[0.68rem] font-semibold uppercase tracking-[1.5px] text-gray-400 mb-4">Booking Summary</p>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[0.82rem] text-gray-500">Service</span>
                      <span className="text-[0.82rem] font-semibold text-black">{selectedService.name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[0.82rem] text-gray-500">Price</span>
                      <span className="text-[0.82rem] font-bold text-gold text-right"><Price regular={selectedService.priceFormatted} reduced={offerPrice(offer, selectedService.priceFormatted)} /></span>
                    </div>
                    {offerNote && /\d/.test(selectedService.priceFormatted) && <p className="text-[0.78rem] font-semibold text-emerald-700 m-0">{offerNote}</p>}
                    <div className="h-px bg-gray-100" />
                    <div className="flex items-center justify-between">
                      <span className="text-[0.82rem] text-gray-500">Date</span>
                      <span className={`text-[0.82rem] font-medium text-right ${formData.date ? 'text-black' : 'text-gray-300'}`}>
                        {formData.date ? formatDay(formData.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : 'Not selected'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[0.82rem] text-gray-500">Time</span>
                      <span className={`text-[0.82rem] font-medium ${formData.time ? 'text-black' : 'text-gray-300'}`}>
                        {formData.time || 'Not selected'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Right Column: Form ── */}
              <div>
                <div className="mb-6">
                  <h2 className="text-[1.3rem] font-cormorant font-semibold text-black mb-1">Your Details</h2>
                  <p className="text-[0.82rem] text-gray-400">Fill in your information to complete the booking</p>
                </div>

                <form className="rounded-2xl p-6 md:p-8 border border-gray-200 bg-white" onSubmit={handleSubmit}>
                  {/* Name row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label htmlFor="firstName" className={labelBase}>
                        <span className="inline-block w-1 h-1 rounded-full bg-gold mr-1.5" />First Name *
                      </label>
                      <input type="text" id="firstName" name="firstName" value={formData.firstName} onChange={handleChange} required placeholder="Your first name" className={inputBase} />
                    </div>
                    <div>
                      <label htmlFor="lastName" className={labelBase}>
                        <span className="inline-block w-1 h-1 rounded-full bg-gold mr-1.5" />Last Name *
                      </label>
                      <input type="text" id="lastName" name="lastName" value={formData.lastName} onChange={handleChange} required placeholder="Your last name" className={inputBase} />
                    </div>
                  </div>

                  {/* Contact row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label htmlFor="email" className={labelBase}>
                        <span className="inline-block w-1 h-1 rounded-full bg-gold mr-1.5" />Email *
                      </label>
                      <input type="email" id="email" name="email" value={formData.email} onChange={handleChange} required placeholder="your@email.com" className={inputBase} />
                    </div>
                    <div>
                      <label htmlFor="phone" className={labelBase}>
                        <span className="inline-block w-1 h-1 rounded-full bg-gold mr-1.5" />Phone *
                      </label>
                      <input type="tel" id="phone" name="phone" value={formData.phone} onChange={handleChange} required placeholder="+250 7XX XXX XXX" className={inputBase} />
                    </div>
                  </div>

                  {/* Date */}
                  <div className="mb-4">
                    <label htmlFor="date" className={labelBase}>
                      <span className="inline-block w-1 h-1 rounded-full bg-gold mr-1.5" />Date *
                    </label>
                    <input type="date" id="date" name="date" value={formData.date} onChange={handleChange} required min={getMinDate()} className={`${inputBase} appearance-none`} />
                    <p className="text-[0.72rem] text-gray-400 mt-1.5">Open every day: 8:00 – 23:00. Bookings open from tomorrow.</p>
                  </div>

                  {/* Time: only free times are shown */}
                  <div className="mb-4" role="group" aria-labelledby="time-label">
                    <p id="time-label" className={labelBase}>
                      <span className="inline-block w-1 h-1 rounded-full bg-gold mr-1.5" />Available Time *
                    </p>

                    {availability.status === 'idle' && (
                      <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-4 text-[0.78rem] text-gray-400 flex items-center gap-2">
                        <FiCalendar size={14} /> Choose a date first.
                      </div>
                    )}

                    {availability.status === 'loading' && (
                      <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-4 text-[0.78rem] text-gray-500 flex items-center gap-2" aria-live="polite">
                        <FiClock size={14} className="animate-pulse" /> Checking free times for {formatDay(formData.date)}…
                      </div>
                    )}

                    {availability.status === 'error' && (
                      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[0.78rem] text-red-700 flex items-center justify-between gap-3" role="alert">
                        <span>We could not load the free times. Please check your connection.</span>
                        <button type="button" onClick={() => setAvailabilityReload((n) => n + 1)} className="shrink-0 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-[0.72rem] font-semibold cursor-pointer hover:border-red-400">
                          Try again
                        </button>
                      </div>
                    )}

                    {availability.status === 'ready' && availability.available.length === 0 && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[0.78rem] text-amber-800" role="status">
                        <p className="font-semibold m-0">{formatDay(formData.date)} is fully booked.</p>
                        <p className="m-0 mt-0.5">Please choose another date.</p>
                      </div>
                    )}

                    {availability.status === 'ready' && availability.available.length > 0 && (
                      <>
                        <p className="text-[0.74rem] text-gray-500 mb-2.5" aria-live="polite">
                          {availability.available.length} {availability.available.length === 1 ? 'time is' : 'times are'} free on {formatDay(formData.date)}.
                          {availability.bookedCount > 0 && ` Times already booked are not shown.`}
                        </p>
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                          {availability.available.map((slot) => {
                            const selected = formData.time === slot;
                            return (
                              <button
                                key={slot}
                                type="button"
                                onClick={() => selectTime(slot)}
                                aria-pressed={selected}
                                className={`py-2.5 rounded-xl border text-[0.8rem] font-medium cursor-pointer transition-all duration-200 ${
                                  selected
                                    ? 'bg-black text-white border-black'
                                    : 'bg-white text-black border-gray-200 hover:border-gold hover:text-gold'
                                }`}
                              >
                                {slot}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Notes */}
                  <div className="mb-6">
                    <label htmlFor="message" className={labelBase}>
                      <span className="inline-block w-1 h-1 rounded-full bg-gold mr-1.5" />Additional Notes
                    </label>
                    <textarea id="message" name="message" value={formData.message} onChange={handleChange} placeholder="Any special requests or notes..." rows="3" className={`${inputBase} resize-y min-h-[80px]`} />
                  </div>

                  <p className="text-[0.74rem] text-gray-500 mb-3 flex items-start gap-1.5">
                    <span className="text-gold" aria-hidden="true">&#9733;</span>
                    <span>
                      Lash Member? Use the email or phone you joined with and we will recognise you automatically.{' '}
                      <Link to="/membership" className="text-gold hover:underline">About the Lash Membership</Link>
                    </span>
                  </p>

                  {/* Action Buttons */}
                  <div className="flex gap-2.5">
                    <button type="button" onClick={() => setStep(1)} className="px-5 py-2.5 border border-gray-200 rounded-xl text-[0.72rem] font-semibold uppercase tracking-[1.5px] text-gray-600 cursor-pointer transition-all duration-300 hover:border-gold hover:text-gold bg-white">
                      Back
                    </button>
                    <button type="submit" className="flex-1 flex items-center justify-center gap-2 bg-black text-white py-2.5 text-[0.72rem] font-semibold uppercase tracking-[2px] rounded-xl border-none cursor-pointer transition-all duration-300 hover:bg-gold disabled:opacity-50 disabled:cursor-not-allowed" disabled={submitting}>
                      {submitting ? 'Confirming...' : <>Confirm Booking <FiArrowRight size={13} /></>}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

        </div>
      </section>
    </>
  );
};

export default Booking;
