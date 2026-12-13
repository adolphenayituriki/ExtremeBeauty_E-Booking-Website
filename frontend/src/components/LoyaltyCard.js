import React, { forwardRef } from 'react';
import { FaGem, FaHeart, FaUser, FaGift, FaCheck, FaGlobe } from 'react-icons/fa';
import { GiLotus } from 'react-icons/gi';

/*
 * Digital loyalty card.
 * Styles are inline (not Tailwind) so html2canvas reproduces the card exactly when it is saved as an image.
 * html2canvas limits to respect: no object-fit (use background-image), no inset box-shadows, no CSS filter,
 * no inline-flex text boxes. Each of these renders differently in the saved image than on screen.
 * Every size is in cqw (1cqw = 1% of the card width): the card scales as one picture on any screen,
 * and the saved image looks the same everywhere. The card is 3:2, so it is 66.67cqw tall.
 */
const u = (n) => `${n}cqw`;

const GOLD = '#c9962b';
const GOLD_GRAD = 'linear-gradient(135deg, #f7dc7c 0%, #e2b23f 45%, #b9861f 100%)';
const GOLD_SOFT = 'linear-gradient(180deg, #f9e7a4 0%, #edc860 55%, #d9a73a 100%)';
const CREAM = '#fbf6ea';
const INK = '#1b1407';

const SANS = 'Montserrat, Poppins, Arial, sans-serif';
const SCRIPT = '"Great Vibes", "Brush Script MT", cursive';
const SERIF = '"Cormorant Garamond", Georgia, serif';

const abs = (style) => ({ position: 'absolute', ...style });
const LOGO_RATIO = 144 / 374; // public/logo/logo-dark.png height ÷ width

const LoyaltyCard = forwardRef(function LoyaltyCard(
  { fullName, membershipId, qrCodeUrl, stamps, stampsPerReward = 3, freeRewards = 0 },
  ref,
) {
  const rewardReady = freeRewards > 0;
  const completedStamps = rewardReady ? stampsPerReward : Math.min(stamps, stampsPerReward);
  const remaining = stampsPerReward - completedStamps;
  const newCycleStamps = rewardReady ? Math.min(stamps, stampsPerReward) : 0;
  const pillText = rewardReady
    ? (freeRewards > 1 ? `${freeRewards} FREE VISITS` : 'FREE VISIT WAITING')
    : `${remaining} MORE VISIT${remaining === 1 ? '' : 'S'}`;
  const pillSize = Math.min(3.2, 23 / (0.72 * pillText.length)); // shrink to fit the pill
  const nameSize = Math.min(3.2, 23 / (0.62 * Math.max(fullName.length, 1)));

  return (
    <div
      ref={ref}
      role="group"
      aria-label={`Loyalty card for ${fullName}, member ${membershipId}, ${completedStamps} of ${stampsPerReward} visits${rewardReady ? ', free visit waiting for the next visit' : ''}`}
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: '3 / 2',
        containerType: 'inline-size',
        borderRadius: u(3.4),
        overflow: 'hidden',
        background: CREAM,
        color: INK,
        fontFamily: SANS,
        boxShadow: '0 24px 60px rgba(60, 40, 8, 0.25), 0 6px 18px rgba(0,0,0,0.10)',
      }}
    >
      {/* ---------- Background: soft gold waves ---------- */}
      <div aria-hidden="true" style={abs({ left: u(-14), top: u(-20), width: u(48), height: u(40), borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(240,205,110,0.55), rgba(240,205,110,0))' })} />
      <div aria-hidden="true" style={abs({ left: u(-10), top: u(24), width: u(30), height: u(36), borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(240,205,110,0.35), rgba(240,205,110,0))' })} />
      <div aria-hidden="true" style={abs({ right: u(-8), top: u(-6), width: u(50), height: u(52), borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(236,190,70,0.65), rgba(236,190,70,0))' })} />

      {/* ---------- Portrait: hero image on the right, from the top edge down to the black band ---------- */}
      <div aria-hidden="true" style={abs({ right: 0, top: 0, width: u(45), height: u(45) })}>
        {/* background-image (not <img> + object-fit): html2canvas ignores object-fit, so the saved image would be stretched */}
        <div style={{ width: '100%', height: '100%', backgroundImage: 'url(/images/loyalty-portrait.png)', backgroundSize: 'cover', backgroundPosition: '55% 15%', backgroundRepeat: 'no-repeat' }} />
        <div style={abs({ inset: 0, background: `linear-gradient(90deg, ${CREAM} 0%, rgba(251,246,234,0.45) 8%, rgba(251,246,234,0) 18%)` })} />
        <div style={abs({ inset: 0, background: `linear-gradient(0deg, ${CREAM} 0%, rgba(251,246,234,0.6) 10%, rgba(251,246,234,0) 30%)` })} />
      </div>

      {/* ---------- Brand (top left) ---------- */}
      {/* Studio logo (cropped PNG; background-image so html2canvas keeps its proportions) */}
      <div role="img" aria-label="Extreme Beauty Lashes & Brows" style={abs({ left: u(4.5), top: u(5), width: u(31), height: u(31 * LOGO_RATIO), backgroundImage: 'url(/logo/logo-dark.png)', backgroundSize: '100% 100%', backgroundRepeat: 'no-repeat' })} />

      {/* Divider + tagline */}
      <div aria-hidden="true" style={abs({ left: u(38.5), top: u(5), width: '2px', height: u(13), background: GOLD_GRAD })} />
      <div style={abs({ left: u(41), top: u(5), width: u(20) })}>
        <p style={{ margin: 0, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: u(2.7), lineHeight: 1.1, color: INK }}>
          Your beauty journey<br />deserves a reward.
        </p>
        <div aria-hidden="true" style={{ marginTop: u(0.2), marginLeft: u(4), width: u(12), height: u(1.4), borderBottom: `${u(0.3)} solid ${GOLD}`, borderRadius: '0 0 50% 50%' }} />
        {/* Website */}
        <div style={{ marginTop: u(1.3), display: 'flex', width: 'max-content', alignItems: 'center', gap: u(0.8), padding: `${u(0.55)} ${u(1.3)}`, borderRadius: '999px', background: INK, color: '#f6d873' }}>
          <FaGlobe aria-hidden="true" style={{ width: u(1.5), height: u(1.5), flexShrink: 0 }} />
          <span style={{ fontSize: u(1.45), fontWeight: 700, letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>extremebeautyrw.com</span>
        </div>
      </div>

      {/* ---------- QR code (left) ---------- */}
      <div style={abs({ left: u(4.6), top: u(20.5), width: u(22.5), borderRadius: u(1.8), background: GOLD_GRAD, padding: u(0.45), boxShadow: '0 8px 22px rgba(120,80,10,0.22)' })}>
        <div style={{ background: '#fff', borderRadius: `${u(1.4)} ${u(1.4)} 0 0`, padding: `${u(1.4)} ${u(1.4)} ${u(0.6)}`, textAlign: 'center' }}>
          {qrCodeUrl ? (
            <img src={qrCodeUrl} alt="Membership QR code" crossOrigin="anonymous" style={{ width: '100%', aspectRatio: '1', display: 'block' }} />
          ) : (
            <div style={{ width: '100%', aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: u(1.4), color: '#8a6628' }}>{'Loading…'}</div>
          )}
          <p style={{ margin: `${u(0.5)} 0 0`, fontSize: u(1.2), fontWeight: 700, letterSpacing: '0.12em', color: '#6b5020', fontVariantNumeric: 'tabular-nums' }}>ID {membershipId}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: u(1.2), padding: `${u(0.9)} ${u(1.4)}`, background: GOLD_SOFT, borderRadius: `0 0 ${u(1.4)} ${u(1.4)}` }}>
          {/* scan-frame icon */}
          <div aria-hidden="true" style={{ position: 'relative', width: u(3), height: u(3), flexShrink: 0 }}>
            {[{ top: 0, left: 0, borderTop: 1, borderLeft: 1 }, { top: 0, right: 0, borderTop: 1, borderRight: 1 }, { bottom: 0, left: 0, borderBottom: 1, borderLeft: 1 }, { bottom: 0, right: 0, borderBottom: 1, borderRight: 1 }].map((c, i) => {
              const { borderTop, borderLeft, borderRight, borderBottom, ...pos } = c;
              const line = `${u(0.35)} solid ${INK}`;
              return <span key={i} style={{ position: 'absolute', ...pos, width: u(0.9), height: u(0.9), borderTop: borderTop && line, borderLeft: borderLeft && line, borderRight: borderRight && line, borderBottom: borderBottom && line }} />;
            })}
            <span style={abs({ left: '20%', right: '20%', top: '50%', height: u(0.3), background: INK, transform: 'translateY(-50%)' })} />
          </div>
          <div style={{ lineHeight: 1.1 }}>
            <p style={{ margin: 0, fontSize: u(2.1), fontWeight: 800, color: INK }}>Scan Me</p>
            <p style={{ margin: 0, fontSize: u(1.25), fontWeight: 600, color: '#3a2a0d' }}>for Loyalty Benefits</p>
          </div>
        </div>
      </div>

      {/* ---------- Customer name banner ---------- */}
      <div style={abs({ left: u(29.5), top: u(22.5), width: u(35.5), height: u(8.6), borderRadius: `${u(1.6)} ${u(6)} ${u(6)} ${u(1.6)}`, background: 'linear-gradient(90deg, #b9861f 0%, #d8a93a 60%, #e9c25a 100%)', boxShadow: '0 6px 16px rgba(120,80,10,0.22)', display: 'flex', alignItems: 'center', gap: u(2), padding: `0 ${u(3)}` })}>
        <FaUser aria-hidden="true" style={{ width: u(3.6), height: u(3.6), color: '#fff', flexShrink: 0 }} />
        <div style={{ minWidth: 0, lineHeight: 1.1 }}>
          <p style={{ margin: 0, fontSize: u(1.75), fontWeight: 600, color: '#fff8e4' }}>Customer Name:</p>
          <p style={{ margin: `${u(0.3)} 0 0`, fontSize: u(nameSize), fontWeight: 800, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textShadow: '0 1px 2px rgba(90,60,5,0.35)' }}>{fullName}</p>
        </div>
      </div>

      {/* ---------- Visit progress ---------- */}
      <div style={abs({ left: u(29.5), top: u(33), width: u(34), textAlign: 'center' })}>
        <p style={{ margin: 0, fontSize: u(3.3), fontWeight: 800, color: INK, letterSpacing: '0.01em' }}>
          VISITS:&nbsp; <span style={{ color: GOLD }}>{completedStamps} / {stampsPerReward}</span>
        </p>
        <div style={{ position: 'relative', marginTop: u(1.6), display: 'flex', justifyContent: 'space-between' }}>
          <div aria-hidden="true" style={abs({ left: u(3.6), right: u(3.6), top: u(3.3), height: u(0.45), background: GOLD })} />
          {Array.from({ length: stampsPerReward + 1 }, (_, i) => {
            const isFree = i === stampsPerReward;
            const filled = !isFree && i < completedStamps;
            const freeActive = isFree && rewardReady;
            return (
              <div key={i} style={{ position: 'relative', width: u(7.2), flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: u(1) }}>
                <div style={{
                  width: u(6.6), height: u(6.6), borderRadius: '50%', boxSizing: 'border-box',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: freeActive
                    ? 'linear-gradient(180deg, #2a1d08 0%, #120c03 100%)'
                    : isFree ? '#fbf7ec' : filled ? 'linear-gradient(180deg, #f2c94c 0%, #d99a1b 100%)' : '#fbfaf6',
                  border: freeActive
                    ? `${u(0.5)} solid #e9b93d`
                    : isFree ? `${u(0.5)} solid #c9a35a` : filled ? `${u(0.5)} solid #e9b93d` : `${u(0.5)} solid #9a9a9a`,
                  boxShadow: freeActive
                    ? '0 0 0 3px rgba(245,215,120,0.45), 0 4px 10px rgba(0,0,0,0.25)'
                    : filled ? '0 4px 10px rgba(150,100,10,0.3)' : 'none',
                  color: freeActive ? '#f6d873' : isFree ? GOLD : '#fff',
                }}>
                  {isFree
                    ? <FaGift style={{ width: '50%', height: '50%' }} />
                    : filled && <FaCheck style={{ width: '46%', height: '46%' }} />}
                </div>
                <span style={{ fontSize: u(1.5), fontWeight: isFree ? 800 : 500, color: freeActive ? GOLD : isFree ? '#8a6a2f' : INK, whiteSpace: 'nowrap' }}>
                  {isFree ? '4th Free' : `Visit ${i + 1}`}
                </span>
              </div>
            );
          })}
        </div>
        {rewardReady && newCycleStamps > 0 && (
          <p style={{ margin: `${u(0.9)} 0 0`, fontSize: u(1.4), fontWeight: 600, color: '#6b5020' }}>
            Next card: <span style={{ color: GOLD, fontWeight: 800 }}>{newCycleStamps} / {stampsPerReward}</span> stamps
          </p>
        )}
      </div>


      {/* ---------- Reward status ---------- */}
      <div style={abs({ left: u(67), top: u(32), width: u(29.5), textAlign: 'center', padding: `${u(1.2)} ${u(0.5)} ${u(1.4)}`, borderRadius: u(2), background: 'rgba(251,246,234,0.9)', border: '1px solid rgba(201,150,43,0.55)', boxShadow: '0 8px 22px rgba(90,60,10,0.22)' })}>
        <div aria-hidden="true" style={{ width: u(4.8), height: u(4.8), margin: '0 auto', color: rewardReady ? '#e0a92a' : '#d6a43a' }}>
          <FaGift style={{ width: '100%', height: '100%', display: 'block' }} />
        </div>
        <div style={{ marginTop: u(0.8), padding: `${u(1)} ${u(1.6)}`, borderRadius: u(1.6), background: rewardReady ? 'linear-gradient(180deg, #2a1d08 0%, #120c03 100%)' : GOLD_SOFT, border: rewardReady ? `${u(0.3)} solid #e9b93d` : 'none', boxShadow: rewardReady ? '0 0 0 4px rgba(245,215,120,0.45), 0 6px 14px rgba(0,0,0,0.2)' : '0 5px 12px rgba(150,100,10,0.25)' }}>
          <p style={{ margin: 0, fontSize: u(pillSize), fontWeight: 800, whiteSpace: 'nowrap', color: rewardReady ? '#f6d873' : INK }}>{pillText}</p>
        </div>
        <p style={{ margin: `${u(1)} 0 0`, fontSize: u(1.85), fontWeight: 500, color: INK, whiteSpace: 'nowrap' }}>
          {rewardReady
            ? <>Redeem on your <span style={{ color: GOLD, fontWeight: 800 }}>next visit!</span></>
            : <>until your <span style={{ color: GOLD, fontWeight: 800 }}>FREE</span> reward on visit 4!</>}
        </p>
      </div>

      {/* ---------- Black promise band ---------- */}
      <div style={abs({ left: 0, top: u(51), width: u(80), height: u(7), background: 'linear-gradient(90deg, #0d0a05 0%, #1e1709 70%, #2b200b 100%)', borderTop: `${u(0.35)} solid #e2b23f`, borderRadius: `0 ${u(4)} 0 0`, display: 'flex', alignItems: 'center', padding: `0 ${u(5.5)}` })}>
        <p style={{ margin: 0, fontSize: u(2.9), fontWeight: 900, fontStyle: 'italic', color: '#fff', whiteSpace: 'nowrap', letterSpacing: '0.01em' }}>
          VISIT 3 TIMES. YOUR 4TH VISIT IS <span style={{ color: '#f5c842', fontSize: u(3.5) }}>FREE!</span>
        </p>
      </div>

      {/* ---------- Gold footer ---------- */}
      <div style={abs({ left: 0, right: 0, bottom: 0, height: u(8.7), background: 'linear-gradient(90deg, #f3d77e 0%, #e7bf55 50%, #d9a93c 100%)' })} />
      <div style={abs({ left: u(5), bottom: u(2.3), display: 'flex', alignItems: 'center', gap: u(2.2) })}>
        {[[GiLotus, 'Beauty Services'], [FaGem, 'Premium Care'], [FaHeart, 'Customer Loyalty']].map(([Icon, text], i) => (
          <React.Fragment key={text}>
            {i > 0 && <span aria-hidden="true" style={{ width: '2px', height: u(3.2), background: INK, opacity: 0.6 }} />}
            <span style={{ display: 'flex', alignItems: 'center', gap: u(1) }}>
              <Icon aria-hidden="true" style={{ width: u(2.9), height: u(2.9), color: INK }} />
              <span style={{ fontSize: u(1.9), fontWeight: 600, color: INK, whiteSpace: 'nowrap' }}>{text}</span>
            </span>
          </React.Fragment>
        ))}
      </div>

      {/* Thank-you corner */}
      <div aria-hidden="true" style={abs({ right: u(-9), bottom: u(-14), width: u(36), height: u(30), borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #fff5cf 0%, #f3d77e 45%, #d9a93c 100%)', boxShadow: '-4px -4px 14px rgba(120,80,10,0.25)' })} />
      <p style={abs({ right: u(3), bottom: u(2.2), margin: 0, fontFamily: SCRIPT, fontSize: u(3.6), lineHeight: 1, color: INK, textAlign: 'center', transform: 'rotate(-12deg)', transformOrigin: 'center' })}>
        Thank you<br />for choosing us!
      </p>
    </div>
  );
});

export default LoyaltyCard;
