import { cn } from '../../lib/utils'

const lines = 'linear-gradient(to right, var(--sc-border) 1px, transparent 1px), linear-gradient(to bottom, var(--sc-border) 1px, transparent 1px)'
const fade = 'radial-gradient(ellipse at center, transparent 20%, black)'

export function GridBackground({ className = '', containerClassName = '', children }) {
    return (
        <div className={cn('relative w-full overflow-hidden', className)} style={{ background: 'var(--sc-bg)' }}>
            <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: lines, backgroundSize: '40px 40px' }} />
            <div className="pointer-events-none absolute inset-0" style={{ background: 'var(--sc-bg)', maskImage: fade, WebkitMaskImage: fade }} />
            <div className={cn('relative z-10', containerClassName)}>{children}</div>
        </div>
    );
}

export default GridBackground;