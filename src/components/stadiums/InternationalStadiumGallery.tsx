import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Building2, MapPin, Shield } from 'lucide-react';
import { InternationalStadium } from '../../types/competition';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { NationalFlag } from '../shared/NationalFlag';

interface InternationalStadiumGalleryProps {
  stadiums: InternationalStadium[];
  selectedStadiumId: string;
  onSelectStadium: (stadiumId: string) => void;
  onHoverStadium?: (stadiumId: string | null) => void;
}

export const InternationalStadiumGallery: React.FC<InternationalStadiumGalleryProps> = ({
  stadiums,
  selectedStadiumId,
  onSelectStadium,
  onHoverStadium,
}) => {
  const [filter, setFilter] = useState<'all' | 'large' | 'roof'>('all');
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const visibleStadiums = useMemo(() => {
    if (filter === 'large') return stadiums.filter((s) => s.capacity >= 50000);
    if (filter === 'roof') return stadiums.filter((s) => /retractable|dome/i.test(s.roof));
    return stadiums;
  }, [stadiums, filter]);

  const handleCardHover = (stadiumId: string | null) => {
    setHoveredCardId(stadiumId);
    onHoverStadium?.(stadiumId);
  };

  return (
    <section
      data-testid="stadium-gallery"
      className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-sky-600 dark:text-sky-300" />
            <span>UEFA Nations League Stadium Gallery ({visibleStadiums.length} Arenas)</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Click any national venue to inspect architectural perspectives, or hover a card to pulse its marker on the European Geo-Atlas
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 self-start">
          {[
            { id: 'all', label: `All (${stadiums.length})` },
            { id: 'large', label: '50,000+ Capacity' },
            { id: 'roof', label: 'Retractable / Dome' },
          ].map((tab) => {
            const isActiveFilter = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as typeof filter)}
                className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  isActiveFilter
                    ? 'text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isActiveFilter && (
                  <motion.span
                    layoutId="stadium-gallery-filter-pill"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 32 }
                    }
                    className="absolute inset-0 rounded-lg unl-active-tab"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <motion.div
        layout={!prefersReducedMotion}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {visibleStadiums.map((s, index) => {
            const active = s.id === selectedStadiumId;
            const isHovered = hoveredCardId === s.id;
            const colors = getNationalTeamColors(s.teamId);
            const photo = s.imageUrl ?? s.aerialUrl;
            const broken = !photo || failedIds[s.id];

            return (
              <motion.button
                key={s.id}
                type="button"
                data-testid={`stadium-card-${s.id}`}
                layout={!prefersReducedMotion}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        duration: 0.2,
                        delay: Math.min(index * 0.018, 0.22),
                        ease: [0.16, 1, 0.3, 1],
                      }
                }
                whileHover={prefersReducedMotion ? undefined : { y: -4, scale: 1.015 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                onClick={() => onSelectStadium(s.id)}
                onHoverStart={() => handleCardHover(s.id)}
                onHoverEnd={() => handleCardHover(null)}
                onMouseEnter={() => handleCardHover(s.id)}
                onMouseLeave={() => handleCardHover(null)}
                onFocus={() => handleCardHover(s.id)}
                onBlur={() => handleCardHover(null)}
                className={`group relative text-left rounded-xl border overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  active
                    ? 'ring-2 ring-sky-500 border-sky-500 bg-sky-50 dark:bg-[#101c40]'
                    : isHovered
                    ? 'border-sky-500/70 dark:border-sky-400/70 bg-white dark:bg-[#0e1736] shadow-lg shadow-sky-500/10'
                    : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#0a1024]/90'
                }`}
              >
                <div className="relative h-28 overflow-hidden bg-[#080f24]">
                  {!broken ? (
                    <img
                      src={photo}
                      alt={`${s.name} in ${s.city}`}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={() => setFailedIds((prev) => ({ ...prev, [s.id]: true }))}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center"
                      style={{ background: colors.gradient }}
                    >
                      <NationalFlag code={s.teamCode} shape="diamond" size="md" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#080f24] via-transparent to-black/25" />
                  <div className="absolute top-2 left-2">
                    <NationalFlag code={s.teamCode} shape="diamond" size="sm" />
                  </div>
                  {/retractable|dome/i.test(s.roof) && (
                    <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-600/85 text-[9px] font-bold text-white">
                      <Shield className="w-2.5 h-2.5" />
                      ROOF
                    </span>
                  )}
                  <div className="absolute bottom-2 right-2 font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/65 text-sky-200">
                    {s.capacity.toLocaleString()}
                  </div>
                </div>

                <div className="p-2.5 space-y-0.5">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{s.name}</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 shrink-0 text-sky-600 dark:text-sky-300" />
                    <span>{s.city}, {s.country}</span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </section>
  );
};
