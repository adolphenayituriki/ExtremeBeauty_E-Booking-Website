import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiLogOut, FiDownload, FiRefreshCw, FiCheck, FiGift, FiCalendar, FiLoader, FiAward, FiStar, FiDiamond, FiHeart, FiMail, FiPhone, FiMapPin } from 'react-icons/fi';
import html2canvas from 'html2canvas';
import { useLoyaltyAuth } from '../context/LoyaltyAuthContext';
import { loyaltyApi } from '../utils/loyaltyApi';

const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

const cardStyles = {
  cardContainer: {
    width: '100%',
    maxWidth: '1200px',
    aspectRatio: '3 / 2',
    borderRadius: '38px',
    overflow: 'hidden',
    background: '#FFF9ED',
    boxShadow: '0 20px 60px rgba(0,0,0,0.12), 0 8px 24px rgba(184,134,11,0.08)',
    border: '1.5px solid #D4A017',
    position: 'relative',
    fontFamily: 'inherit',
  },
  header: {
    display: 'flex',
    height: '280px',
    background: '#FFF9ED',
    overflow: 'hidden',
  },
  headerLeft: {
    width: '68%',
    padding: '40px 50px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    position: 'relative',
  },
  headerRight: {
    width: '32%',
    position: 'relative',
    overflow: 'hidden',
  },
  beautyPhoto: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    objectPosition: 'center 20%',
    borderBottomLeftRadius: '45%',
    transform: 'scale(1.08)',
  },
  logo: {
    width: '100px',
    height: '100px',
    objectFit: 'contain',
  },
  brandName: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    marginTop: '8px',
  },
  brandExtreme: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#111111',
    textTransform: 'uppercase',
    letterSpacing: '2px',
    lineHeight: 1.1,
    fontFamily: 'Open Sans, sans-serif',
  },
  brandBeauty: {
    fontSize: '42px',
    fontWeight: '700',
    color: '#D4A017',
    textTransform: 'uppercase',
    letterSpacing: '2px',
    lineHeight: 1.05,
    fontFamily: 'Playfair Display, serif',
  },
  brandRwanda: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#111111',
    textTransform: 'uppercase',
    letterSpacing: '4px',
    lineHeight: 1.2,
    fontFamily: 'Open Sans, sans-serif',
    marginTop: '2px',
  },
  divider: {
    width: '2px',
    height: '100px',
    background: 'linear-gradient(180deg, #D4A017, #F5C542, #D4A017)',
    margin: '0 30px',
  },
  taglineContainer: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '20px',
    marginTop: 'auto',
    paddingBottom: '20px',
  },
  taglineText: {
    fontSize: '18px',
    fontWeight: '400',
    color: '#111111',
    fontStyle: 'italic',
    lineHeight: 1.4,
    fontFamily: 'Playfair Display, serif',
    maxWidth: '280px',
  },
  taglineUnderline: {
    width: '80px',
    height: '2px',
    background: 'linear-gradient(90deg, #D4A017, #F5C542)',
    marginBottom: '6px',
  },
  customerStrip: {
    position: 'absolute',
    top: '29%',
    left: '29%',
    right: '3%',
    height: '70px',
    borderRadius: '18px',
    background: 'linear-gradient(100deg, #B8860B, #E5AF24, #F4C94F)',
    display: 'flex',
    alignItems: 'center',
    padding: '0 30px',
    zIndex: 10,
    boxShadow: '0 4px 20px rgba(184,134,11,0.3)',
  },
  customerIcon: {
    width: '36px',
    height: '36px',
    color: '#FFFFFF',
    marginRight: '16px',
    flexShrink: 0,
  },
  customerLabel: {
    fontSize: '13px',
    fontWeight: '500',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: '1.5px',
    opacity: 0.9,
    fontFamily: 'Open Sans, sans-serif',
  },
  customerName: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'capitalize',
    fontFamily: 'Playfair Display, serif',
  },
  mainContent: {
    position: 'relative',
    padding: '0 40px 40px',
    paddingTop: '110px',
  },
  qrSection: {
    position: 'absolute',
    left: '4%',
    top: '110px',
    width: '350px',
    height: '420px',
    background: '#FFFFFF',
    borderRadius: '25px',
    border: '4px solid #D4A017',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '30px 20px',
    boxShadow: '0 8px 30px rgba(184,134,11,0.15)',
  },
  qrCode: {
    width: '260px',
    height: '260px',
    marginBottom: '20px',
    borderRadius: '12px',
    background: '#FFFFFF',
    padding: '10px',
    boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
  },
  scanLabel: {
    width: '100%',
    padding: '16px',
    borderRadius: '14px',
    background: 'linear-gradient(90deg, #B8860B, #E5AF24, #F4C542)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    fontSize: '16px',
    fontWeight: '700',
    color: '#111111',
    fontFamily: 'Open Sans, sans-serif',
  },
  centerSection: {
    marginLeft: '400px',
    marginRight: '25%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '420px',
  },
  visitsHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    marginBottom: '24px',
  },
  visitsLabel: {
    fontSize: '14px',
    fontWeight: '700',
    color: '#111111',
    textTransform: 'uppercase',
    letterSpacing: '2px',
    fontFamily: 'Open Sans, sans-serif',
  },
  visitsProgress: {
    fontSize: '36px',
    fontWeight: '700',
    color: '#D4A017',
    fontFamily: 'Playfair Display, serif',
  },
  circlesContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '20px',
    marginBottom: '16px',
  },
  circleWrapper: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '10px',
  },
  progressCircle: {
    width: '105px',
    height: '105px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    boxShadow: '0 6px 20px rgba(184,134,11,0.2)',
  },
  circleCompleted: {
    background: 'linear-gradient(135deg, #D4A017, #F5C542)',
  },
  circleEmpty: {
    background: '#FFFFFF',
    border: '2px solid #E5E5E5',
  },
  checkmark: {
    width: '40px',
    height: '40px',
    color: '#FFFFFF',
    strokeWidth: 3,
  },
  circleNumber: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '32px',
    fontWeight: '700',
    color: '#858585',
    fontFamily: 'Playfair Display, serif',
  },
  circleConnector: {
    width: '60px',
    height: '3px',
    background: 'linear-gradient(90deg, #D4A017, #F5C542)',
    flexShrink: 0,
  },
  circleLabel: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#111111',
    textAlign: 'center',
    fontFamily: 'Open Sans, sans-serif',
  },
  verticalDivider: {
    position: 'absolute',
    left: '65%',
    top: '110px',
    bottom: '100px',
    width: '4px',
    background: 'linear-gradient(180deg, transparent, #D4A017, #F5C542, #D4A017, transparent)',
    borderRadius: '2px',
  },
  rewardSection: {
    position: 'absolute',
    right: '4%',
    top: '110px',
    width: '300px',
    height: '420px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  giftBox: {
    width: '140px',
    height: '140px',
    marginBottom: '24px',
  },
  rewardBanner: {
    width: '100%',
    maxWidth: '260px',
    padding: '18px 24px',
    borderRadius: '16px',
    background: 'linear-gradient(135deg, #D4A017, #F5C542)',
    textAlign: 'center',
    boxShadow: '0 6px 20px rgba(184,134,11,0.3)',
  },
  rewardText: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#111111',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    fontFamily: 'Open Sans, sans-serif',
  },
  rewardSubtext: {
    fontSize: '16px',
    fontWeight: '500',
    color: '#111111',
    marginTop: '8px',
    fontFamily: 'Playfair Display, serif',
  },
  freeHighlight: {
    color: '#D4A017',
    fontWeight: '700',
  },
  blackBanner: {
    position: 'absolute',
    bottom: '95px',
    left: '4%',
    right: '4%',
    height: '85px',
    borderRadius: '20px',
    background: '#111111',
    borderTop: '3px solid #D4A017',
    borderBottom: '3px solid #D4A017',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '16px',
    padding: '0 40px',
  },
  crownIcon: {
    width: '28px',
    height: '28px',
    color: '#D4A017',
    flexShrink: 0,
  },
  bannerText: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#FFFFFF',
    fontStyle: 'italic',
    textTransform: 'uppercase',
    letterSpacing: '1.5px',
    fontFamily: 'Open Sans, sans-serif',
    textAlign: 'center',
  },
  freeHighlightBanner: {
    color: '#D4A017',
    fontWeight: '700',
  },
  goldFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '95px',
    background: 'linear-gradient(90deg, #D4A017, #E5AF24, #F4C94F)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 40px',
  },
  footerSection: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px',
    flex: 1,
  },
  footerIcon: {
    width: '24px',
    height: '24px',
    color: '#111111',
  },
  footerTitle: {
    fontSize: '11px',
    fontWeight: '700',
    color: '#111111',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    fontFamily: 'Open Sans, sans-serif',
  },
  footerSubtitle: {
    fontSize: '10px',
    fontWeight: '500',
    color: '#111111',
    opacity: 0.8,
    fontFamily: 'Open Sans, sans-serif',
  },
  footerDivider: {
    width: '1px',
    height: '40px',
    background: 'rgba(17,17,17,0.3)',
  },
  thankYouArea: {
    position: 'relative',
    width: '180px',
    height: '95px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thankYouCurve: {
    position: 'absolute',
    left: '-20px',
    top: 0,
    bottom: 0,
    width: '20px',
    background: 'linear-gradient(180deg, #FFF9ED, #F9F3E8)',
    clipPath: 'polygon(100% 0, 0 0, 0 100%, 100% 100%)',
  },
  thankYouText: {
    fontSize: '14px',
    fontWeight: '400',
    color: '#111111',
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 1.3,
    fontFamily: 'Playfair Display, serif',
    position: 'relative',
    zIndex: 1,
  },
  thankYouUnderline: {
    width: '60px',
    height: '1.5px',
    background: '#D4A017',
    margin: '4px auto 0',
  },
  actionButtons: {
    display: 'flex',
    gap: '16px',
    justifyContent: 'center',
    marginTop: '24px',
  },
  saveButton: {
    background: '#111111',
    color: '#FFFFFF',
    border: 'none',
    padding: '14px 32px',
    borderRadius: '12px',
    fontSize: '14px',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '1.5px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    fontFamily: 'Open Sans, sans-serif',
  },
  refreshButton: {
    background: '#FFFFFF',
    color: '#111111',
    border: '1.5px solid #E5E5E5',
    padding: '14px 32px',
    borderRadius: '12px',
    fontSize: '14px',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '1.5px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    fontFamily: 'Open Sans, sans-serif',
  },
};

const getRewardMessage = (stamps) => {
  const remaining = Math.max(0, 3 - stamps);
  if (remaining === 0) return 'YOUR FREE REWARD IS READY!';
  return `${remaining} MORE VISIT${remaining === 1 ? '' : 'S'}`;
};

const MyRewards = () => {
  const { member, loading: authLoading, logout, refreshMember } = useLoyaltyAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const cardRef = useRef(null);

  const load = useCallback(async () => {
    if (!member) return;
    try {
      const [p, c] = await Promise.all([loyaltyApi.getProfile(), loyaltyApi.getCard()]);
      setProfile(p);
      setCard(c.data || c);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [member]);

  useEffect(() => { load(); }, [load]);

  const handleRefresh = async () => { setRefreshing(true); await refreshMember().catch(() => {}); await load(); };

  const handleDownload = async () => {
    const el = cardRef.current;
    if (!el) return;
    setSaving(true);
    try {
      const canvas = await html2canvas(el, { scale: 3, backgroundColor: '#FFF9ED', useCORS: true, logging: false });
      const link = document.createElement('a');
      link.download = `extreme-beauty-loyalty-${(card?.membershipId || 'card')}.png`;
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();
      toast.success('Card saved as high-quality PNG');
    } catch (e) {
      console.error(e);
      toast.error('Could not download card');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => { logout(); navigate('/'); };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-[#f8f5f1]"><div className="w-8 h-8 border-2 border-gray-300 border-t-gold rounded-full animate-spin" /></div>;
  }

  if (!member) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8f5f1] px-4">
        <div className="glass-card rounded-2xl p-8 text-center max-w-md w-full">
          <FiAward className="w-14 h-14 mx-auto text-gold mb-4" />
          <h1 className="font-cormorant font-bold text-2xl text-black mb-2">Extreme Beauty Rewards</h1>
          <p className="text-gray-500 mb-6 text-sm">Get your free digital loyalty card. Visit 3 times, get the 4th service free.</p>
          <Link to="/join-rewards" className="btn-primary w-full inline-flex justify-center">Create My Card</Link>
          <Link to="/login-rewards" className="block mt-3 text-sm text-gold hover:underline">I already have a card</Link>
        </div>
      </div>
    );
  }

  const m = profile?.member || member;
  const stamps = m.stamps ?? card?.stamps ?? 0;
  const freeRewards = m.freeRewards ?? card?.freeRewards ?? 0;
  const visitCount = m.visitCount ?? card?.visitCount ?? 0;
  const fullName = `${m.firstName || ''} ${m.lastName || ''}`.trim();
  const rewardMessage = getRewardMessage(stamps);
  const isRewardReady = stamps >= 3;

  const beautyPhotoUrl = '/images/IMG-20260826-WA0021.jpg';

  return (
    <div className="min-h-screen bg-[#f8f5f1] py-10 px-4">
      <div className="max-w-[1240px] mx-auto">
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <p className="text-[0.65rem] tracking-[3px] uppercase text-gold font-medium">Extreme Beauty Rewards</p>
            <h1 className="font-cormorant font-bold text-3xl text-black">My Loyalty Card</h1>
            <p className="text-gray-500 text-sm mt-1">Welcome, {m.firstName}. Your premium rewards card is ready.</p>
          </div>
          <button onClick={handleLogout} className="text-gray-400 hover:text-gold text-sm flex items-center gap-1 bg-transparent border-none cursor-pointer shrink-0 mt-1">
            <FiLogOut size={15} /> Sign out
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-gray-300 border-t-gold rounded-full animate-spin" /></div>
        ) : (
          <div className="space-y-6">
            <div ref={cardRef} style={cardStyles.cardContainer} id="loyalty-card-capture">
              {/* HEADER */}
              <div style={cardStyles.header}>
                <div style={cardStyles.headerLeft}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <img src="/logo/removebg-preview.png" alt="Extreme Beauty" style={cardStyles.logo} />
                    <div style={cardStyles.brandName}>
                      <span style={cardStyles.brandExtreme}>EXTREME</span>
                      <span style={cardStyles.brandBeauty}>BEAUTY</span>
                      <span style={cardStyles.brandRwanda}>RWANDA</span>
                    </div>
                  </div>
                  <div style={cardStyles.taglineContainer}>
                    <div style={cardStyles.divider} />
                    <div>
                      <span style={cardStyles.taglineText}>"Your beauty journey deserves a reward."</span>
                      <div style={cardStyles.taglineUnderline} />
                    </div>
                  </div>
                </div>
                <div style={cardStyles.headerRight}>
                  <img src={beautyPhotoUrl} alt="Extreme Beauty" style={cardStyles.beautyPhoto} />
                </div>
              </div>

              {/* CUSTOMER INFO STRIP */}
              <div style={cardStyles.customerStrip}>
                <FiMail style={cardStyles.customerIcon} />
                <div>
                  <div style={cardStyles.customerLabel}>Customer Name</div>
                  <div style={cardStyles.customerName}>{fullName || 'Valued Client'}</div>
                </div>
              </div>

              {/* MAIN CONTENT */}
              <div style={cardStyles.mainContent}>
                {/* QR CODE SECTION - LEFT */}
                <div style={cardStyles.qrSection}>
                  <div style={cardStyles.qrCode}>
                    {card?.qrCode ? (
                      <img src={card.qrCode} alt="Loyalty QR Code" style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: '8px' }} />
                    ) : (
                      <div className="w-full h-full bg-gray-100 rounded animate-pulse" />
                    )}
                  </div>
                  <div style={cardStyles.scanLabel}>
                    <FiStar size={18} />
                    <span>Scan Me for Loyalty Benefits</span>
                  </div>
                </div>

                {/* VERTICAL DIVIDER */}
                <div style={cardStyles.verticalDivider} />

                {/* VISIT PROGRESS - CENTER */}
                <div style={cardStyles.centerSection}>
                  <div style={cardStyles.visitsHeader}>
                    <span style={cardStyles.visitsLabel}>VISITS</span>
                    <span style={cardStyles.visitsProgress}>{stamps} / 3</span>
                  </div>
                  <div style={cardStyles.circlesContainer}>
                    {[1, 2, 3].map((i) => {
                      const completed = i <= stamps;
                      return (
                        <div key={i} style={cardStyles.circleWrapper}>
                          <div style={{ ...cardStyles.progressCircle, ...(completed ? cardStyles.circleCompleted : cardStyles.circleEmpty) }}>
                            {completed ? (
                              <FiCheck style={cardStyles.checkmark} />
                            ) : (
                              <span style={cardStyles.circleNumber}>{i}</span>
                            )}
                          </div>
                          <span style={cardStyles.circleLabel}>Visit {i}</span>
                        </div>
                      );
                    })}
                    <div style={cardStyles.circleConnector} />
                    <div style={cardStyles.circleConnector} />
                  </div>
                </div>

                {/* FREE REWARD SECTION - RIGHT */}
                <div style={cardStyles.rewardSection}>
                  <svg style={cardStyles.giftBox} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect x="15" y="35" width="70" height="55" rx="4" fill="#D4A017" />
                    <rect x="15" y="35" width="70" height="12" rx="4" fill="#F5C542" />
                    <rect x="45" y="20" width="10" height="30" fill="#F5C542" rx="2" />
                    <path d="M15 47h70" stroke="#F5C542" strokeWidth="2" />
                    <path d="M50 35v20" stroke="#F5C542" strokeWidth="2" />
                    <ellipse cx="50" cy="20" rx="18" ry="8" fill="#D4A017" />
                    <ellipse cx="50" cy="20" rx="14" ry="5" fill="#F5C542" />
                    <path d="M50 12 Q55 8 50 12 Q45 8 50 12" stroke="#B8860B" strokeWidth="2" fill="none" />
                  </svg>
                  <div style={cardStyles.rewardBanner}>
                    <div style={cardStyles.rewardText}>{rewardMessage}</div>
                    <div style={cardStyles.rewardSubtext}>
                      {isRewardReady ? (
                        <span style={cardStyles.freeHighlight}>Your FREE reward is ready!</span>
                      ) : (
                        <>until your <span style={cardStyles.freeHighlight}>FREE</span> reward!</>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* BLACK PROMOTIONAL BANNER */}
              <div style={cardStyles.blackBanner}>
                <FiAward style={cardStyles.crownIcon} />
                <span style={cardStyles.bannerText}>
                  VISIT 3 TIMES. YOUR 4TH VISIT IS <span style={cardStyles.freeHighlightBanner}>FREE!</span>
                </span>
              </div>

              {/* GOLD FOOTER */}
              <div style={cardStyles.goldFooter}>
                <div style={cardStyles.footerSection}>
                  <FiStar style={cardStyles.footerIcon} />
                  <span style={cardStyles.footerTitle}>Beauty Services</span>
                </div>
                <div style={cardStyles.footerDivider} />
                <div style={cardStyles.footerSection}>
                  <FiDiamond style={cardStyles.footerIcon} />
                  <span style={cardStyles.footerTitle}>Premium Care</span>
                </div>
                <div style={cardStyles.footerDivider} />
                <div style={cardStyles.footerSection}>
                  <FiHeart style={cardStyles.footerIcon} />
                  <span style={cardStyles.footerTitle}>Customer Loyalty</span>
                </div>
                <div style={cardStyles.thankYouArea}>
                  <div style={cardStyles.thankYouCurve} />
                  <div style={{ textAlign: 'center' }}>
                    <span style={cardStyles.thankYouText}>Thank you for choosing us!</span>
                    <div style={cardStyles.thankYouUnderline} />
                  </div>
                </div>
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div style={cardStyles.actionButtons}>
              <button onClick={handleDownload} disabled={saving} style={cardStyles.saveButton}>
                <FiDownload size={16} /> {saving ? 'Saving...' : 'SAVE CARD'}
              </button>
              <button onClick={handleRefresh} disabled={refreshing} style={cardStyles.refreshButton}>
                <FiRefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /> REFRESH
              </button>
            </div>

            {/* SUMMARY CARDS */}
            <div className="grid grid-cols-3 gap-3">
              <div className="glass-card rounded-xl p-4 text-center">
                <p className="font-cormorant font-bold text-2xl text-black">{visitCount}</p>
                <p className="text-[0.6rem] uppercase tracking-[1.5px] text-gray-400 mt-1">Total Visits</p>
              </div>
              <div className="glass-card rounded-xl p-4 text-center">
                <p className="font-cormorant font-bold text-2xl text-black">{stamps}/3</p>
                <p className="text-[0.6rem] uppercase tracking-[1.5px] text-gray-400 mt-1">Stamps</p>
              </div>
              <div className="glass-card rounded-xl p-4 text-center">
                <p className="font-cormorant font-bold text-2xl text-gold">{freeRewards}</p>
                <p className="text-[0.6rem] uppercase tracking-[1.5px] text-gray-400 mt-1">Free Rewards</p>
              </div>
            </div>

            {/* HOW IT WORKS */}
            <div className="glass-card rounded-xl p-5">
              <h2 className="font-cormorant font-semibold text-xl text-black mb-3">How it works</h2>
              <div className="space-y-3">
                {[
                  ['Show your QR code', 'When you visit, our team scans your card.'],
                  ['Collect 3 stamps', 'Each completed service visit earns 1 stamp.'],
                  ['Enjoy a free service', 'After 3 visits, your 4th service is on us.'],
                ].map((item, i) => (
                  <div key={i} className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-gold/10 text-gold text-[0.65rem] font-bold flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                    <div>
                      <p className="text-sm font-medium text-black">{item[0]}</p>
                      <p className="text-xs text-gray-500">{item[1]}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* VISIT HISTORY */}
            <div className="glass-card rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-black/5 flex items-center gap-2">
                <FiCalendar size={16} className="text-gold" />
                <h2 className="font-cormorant font-semibold text-xl text-black">Visit History</h2>
              </div>
              {profile?.recentVisits?.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-gray-400">No visits yet. Your visits will appear here after your first scan.</p>
              ) : (
                <div className="divide-y divide-black/5">
                  {profile.recentVisits.map((v) => (
                    <div key={v._id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-black">{v.service}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{formatDate(v.visitedAt)}</p>
                      </div>
                      {v.rewardEarned && <span className="text-[0.6rem] font-semibold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-1 rounded-full">Free reward earned</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyRewards;