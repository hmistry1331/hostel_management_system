import { cn } from '../../lib/utils';
import React, { useEffect } from 'react';

const fade = 'linear-gradient(to right, transparent, black 12%, black 88%, transparent)';

export const InfiniteMovingCards = ({
    items,
    direction = 'left',
    speed = 'normal',
    pauseOnHover = true,
    className,
}) => {
    const containerRef = React.useRef(null);
    const scrollerRef = React.useRef(null);

    useEffect(() => {
        const scroller = scrollerRef.current;
        if (!scroller || scroller.dataset.cloned) return;
        Array.from(scroller.children).forEach(item => {
            const clone = item.cloneNode(true);
            clone.setAttribute('aria-hidden', 'true');
            scroller.appendChild(clone);
        });
        scroller.dataset.cloned = 'true';
    }, []);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        container.style.setProperty('--animation-direction', direction === 'left' ? 'normal' : 'reverse');
        container.style.setProperty('--animation-duration', speed === 'fast' ? '20s' : speed === 'normal' ? '40s' : '80s');
    }, [direction, speed]);

    return (
        <div
            ref={containerRef}
            className={cn('relative z-20 max-w-7xl overflow-hidden', className)}
            style={{ maskImage: fade, WebkitMaskImage: fade }}
        >
            <ul
                ref={scrollerRef}
                className={cn(
                    'flex w-max min-w-full shrink-0 flex-nowrap gap-4 py-4',
                    'animate-scroll',
                    pauseOnHover && 'hover:[animation-play-state:paused]'
                )}
            >
                {items.map((item, idx) => (
                    <li
                        className="sc-card relative w-[250px] shrink-0 px-5 py-4 sm:w-[290px]"
                        key={`${item.title}-${idx}`}
                    >
                        <div className="sc-avatar grid size-10 place-items-center rounded-xl">
                            <item.icon className="size-5" />
                        </div>
                        <h3 className="sc-text mt-4 text-base font-semibold">{item.title}</h3>
                        <p className="sc-muted mt-1 text-sm leading-relaxed">{item.description}</p>
                    </li>
                ))}
            </ul>
        </div>
    );
};