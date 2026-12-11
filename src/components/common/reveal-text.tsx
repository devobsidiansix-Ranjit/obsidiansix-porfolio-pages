'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

type RevealMode = 'block' | 'words' | 'chars';

type RevealTextProps = {
  children: React.ReactNode;
  mode?: RevealMode;
  as?: 'div' | 'p' | 'span' | 'h1' | 'h2' | 'h3';
  className?: string;
  delay?: number;
  duration?: number;
  stagger?: number;
  scrollTrigger?: boolean;
  start?: string;
  onComplete?: () => void;
};

export default function RevealText({
  children,
  mode = 'block',
  as: Tag = 'div',
  className = '',
  delay = 0,
  duration = 0.95,
  stagger = 0.06,
  scrollTrigger = true,
  start = 'top 88%',
  onComplete,
}: RevealTextProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const targets = el.querySelectorAll('.reveal-item');
    if (!targets.length) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        targets,
        { yPercent: 108, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration,
          stagger,
          delay,
          ease: 'power3.out',
          onComplete,
          ...(scrollTrigger
            ? {
                scrollTrigger: {
                  trigger: el,
                  start,
                  once: true,
                },
              }
            : {}),
        }
      );
    }, el);

    return () => ctx.revert();
  }, [delay, duration, stagger, scrollTrigger, start, onComplete]);

  if (typeof children === 'string' && mode === 'chars') {
    return (
      <Tag ref={rootRef as never} className={className}>
        {children.split('').map((ch, idx) => (
          <span key={idx} className="inline-block overflow-hidden align-top">
            <span className="reveal-item inline-block opacity-0">
              {ch === ' ' ? '\u00A0' : ch}
            </span>
          </span>
        ))}
      </Tag>
    );
  }

  if (typeof children === 'string' && mode === 'words') {
    const words = children.split(' ');
    return (
      <Tag ref={rootRef as never} className={className}>
        {words.map((word, idx) => (
          <span key={idx} className="inline-block overflow-hidden align-top">
            <span className="reveal-item inline-block opacity-0">
              {word}
              {idx < words.length - 1 ? '\u00A0' : ''}
            </span>
          </span>
        ))}
      </Tag>
    );
  }

  return (
    <Tag ref={rootRef as never} className={`overflow-hidden ${className}`}>
      <span className="reveal-item block opacity-0">{children}</span>
    </Tag>
  );
}
