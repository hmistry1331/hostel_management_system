import React, { useRef, useState } from 'react';
import { useMotionValueEvent, useScroll, motion as Motion, AnimatePresence } from 'motion/react';
import { cn } from '../../lib/utils';

export const StickyScroll = ({ content, contentClassName }) => {
  const [activeCard, setActiveCard] = useState(0);
  const ref = useRef(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
  });

  const cardLength = content.length;

  useMotionValueEvent(scrollYProgress, 'change', latest => {
    const cardsBreakpoints = content.map((_, i) => i / cardLength);
    const closest = cardsBreakpoints.reduce((acc, bp, i) =>
      Math.abs(latest - bp) < Math.abs(latest - cardsBreakpoints[acc]) ? i : acc
    , 0);
    setActiveCard(closest);
  });

  return (
    <div ref={ref} className="relative flex gap-16 justify-center px-4 md:px-12">
      <div className="flex flex-col flex-1 max-w-xl">
        {content.map((item, index) => {
          const on = activeCard === index;
          return (
            <div key={item.title + index} className="min-h-[60vh] flex flex-col justify-center py-20">
              <Motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: on ? 1 : 0.25 }}
                transition={{ duration: 0.4 }}
                style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}
              >
                <span style={{
                  width: 32, height: 32, borderRadius: 9, flexShrink: 0,
                  background: on ? 'var(--sc-accent-soft)' : 'var(--sc-fill-1)',
                  border: `1px solid ${on ? 'var(--sc-accent-line)' : 'var(--sc-border)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 700,
                  color: on ? 'var(--sc-accent-text)' : 'var(--sc-subtle)',
                  transition: 'all 0.4s ease',
                }}>
                  {String(index + 1).padStart(2, '0')}
                </span>

                <div style={{ flex: 1, height: 1, background: 'var(--sc-border)', position: 'relative', overflow: 'hidden' }}>
                  <Motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: on ? 1 : 0 }}
                    transition={{ duration: 0.5, ease: 'easeInOut' }}
                    style={{
                      position: 'absolute', inset: 0,
                      background: 'linear-gradient(to right, var(--sc-accent), transparent)',
                      transformOrigin: 'left',
                    }}
                  />
                </div>
              </Motion.div>

              <Motion.h3
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: on ? 1 : 0.25, y: 0 }}
                transition={{ duration: 0.4 }}
                style={{
                  fontSize: 'clamp(26px, 3.5vw, 38px)',
                  fontWeight: 600, color: 'var(--sc-text)',
                  letterSpacing: '-0.02em', lineHeight: 1.15,
                  marginBottom: 16,
                }}
              >
                {item.title}
              </Motion.h3>

              <Motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: on ? 1 : 0.25 }}
                transition={{ duration: 0.4, delay: 0.05 }}
                style={{ fontSize: 15, color: 'var(--sc-muted)', lineHeight: 1.75, maxWidth: 440, marginBottom: 24 }}
              >
                {item.description}
              </Motion.p>

              {item.tag && (
                <Motion.div
                  animate={{ opacity: on ? 1 : 0 }}
                  transition={{ duration: 0.3 }}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    background: 'var(--sc-accent-soft)',
                    border: '1px solid var(--sc-accent-line)',
                    color: 'var(--sc-accent-text)',
                    borderRadius: 8, padding: '6px 12px', width: 'fit-content',
                  }}
                >
                  {item.tagIcon && <item.tagIcon size={13} />}
                  <span style={{ fontSize: 12, fontWeight: 600 }}>{item.tag}</span>
                </Motion.div>
              )}
            </div>
          );
        })}
        <div style={{ height: '30vh' }} />
      </div>

      <div
        className={cn('hidden lg:block sticky top-28 self-start', contentClassName)}
        style={{ width: 420, flexShrink: 0 }}
      >
        <AnimatePresence mode="wait">
          <Motion.div
            key={activeCard}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            style={{
              borderRadius: 20, overflow: 'hidden',
              border: '1px solid var(--sc-border)',
              background: 'var(--sc-card)',
              boxShadow: '0 24px 64px -32px var(--sc-accent-line)',
              minHeight: 360,
            }}
          >
            <div style={{
              padding: '14px 18px',
              borderBottom: '1px solid var(--sc-border)',
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--sc-fill-1)',
            }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{
                  width: 8, height: 8, borderRadius: '50%',
                  background: i === 0 ? 'var(--sc-accent)' : 'var(--sc-border-strong)',
                }} />
              ))}
              <div style={{ flex: 1 }} />
              <span style={{ fontSize: 11, color: 'var(--sc-subtle)', fontWeight: 600 }}>
                {String(activeCard + 1).padStart(2, '0')} / {String(cardLength).padStart(2, '0')}
              </span>
            </div>

            <div style={{ padding: 28 }}>{content[activeCard]?.content}</div>

            <div style={{ padding: '0 28px 20px', display: 'flex', gap: 6 }}>
              {content.map((_, i) => (
                <div key={i} style={{
                  height: 3, borderRadius: 2,
                  background: i === activeCard ? 'var(--sc-accent)' : 'var(--sc-border-strong)',
                  flex: i === activeCard ? 2 : 1,
                  transition: 'flex 0.35s ease, background 0.35s ease',
                }} />
              ))}
            </div>
          </Motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};