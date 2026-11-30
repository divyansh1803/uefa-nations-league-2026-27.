import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  History,
  Trophy,
} from 'lucide-react';
import { InternationalStadium } from '../../types/competition';
import {
  getTimelineForStadium,
  StadiumTimelineEvent,
  TimelineCategory,
} from '../../data/stadiumTimelineData';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { NationalFlag } from '../shared/NationalFlag';

interface HistoricalTimelineProps {
  stadium: InternationalStadium;
}

const CATEGORIES: Array<'All' | TimelineCategory> = [
  'All',
  'Historic international matches',
  'Nations League milestones',
  'Stadium architectural history',
];

function getCategoryStyle(cat: TimelineCategory): {
  badgeClass: string;
  dotColor: string;
  glowShadow: string;
  shortLabel: string;
} {
  switch (cat) {
    case 'Historic international matches':
      return {
        badgeClass: 'bg-[#E52B2B]/20 text-rose-200 border-[#E52B2B]/40',
        dotColor: '#FB7185',
        glowShadow: '0 0 12px rgba(251, 113, 133, 0.75)',
        shortLabel: 'Historic Match',
      };
    case 'Stadium architectural history':
      return {
        badgeClass: 'bg-[#2B8CE5]/20 text-sky-200 border-[#2B8CE5]/40',
        dotColor: '#38BDF8',
        glowShadow: '0 0 12px rgba(56, 189, 248, 0.75)',
        shortLabel: 'Architecture',
      };
    case 'Nations League milestones':
      return {
        badgeClass: 'bg-[#F5B800]/20 text-amber-200 border-[#F5B800]/40',
        dotColor: '#F5B800',
        glowShadow: '0 0 12px rgba(245, 184, 0, 0.8)',
        shortLabel: 'UNL Milestone',
      };
  }
}

export const HistoricalTimeline: React.FC<HistoricalTimelineProps> = ({ stadium }) => {
  const [activeCategory, setActiveCategory] = useState<'All' | TimelineCategory>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedYearId, setSelectedYearId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  const events = useMemo(() => getTimelineForStadium(stadium), [stadium]);

  const categoryCounts = useMemo(() => {
    const counts: Record<'All' | TimelineCategory, number> = {
      All: events.length,
      'Historic international matches': 0,
      'Nations League milestones': 0,
      'Stadium architectural history': 0,
    };
    for (const ev of events) {
      counts[ev.category] = (counts[ev.category] ?? 0) + 1;
    }
    return counts;
  }, [events]);

  const filteredEvents = useMemo(
    () =>
      activeCategory === 'All'
        ? events
        : events.filter((e) => e.category === activeCategory),
    [events, activeCategory]
  );

  const hostColors = getNationalTeamColors(stadium.teamId);

  const jumpToEvent = (ev: StadiumTimelineEvent) => {
    setSelectedYearId(ev.id);
    setExpandedId(ev.id);
    const el = document.getElementById(`timeline-card-${ev.id}`);
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  const scrollRailBy = (deltaX: number) => {
    scrollRef.current?.scrollBy({ left: deltaX, behavior: 'smooth' });
  };

  return (
    <section
      data-testid="historical-timeline-section"
      className="relative overflow-hidden rounded-2xl border border-slate-700/40 dark:border-white/15 bg-[#080f24]/95 dark:bg-[#080f24]/88 backdrop-blur-md p-5 sm:p-6 space-y-5 shadow-[0_24px_60px_-24px_rgba(8,15,36,0.9)]"
    >
      {/* Subtle Ambient Host Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-20"
        style={{ background: hostColors.accent }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-15"
        style={{ background: hostColors.primary }}
      />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-300">
            <History className="w-3.5 h-3.5 text-[#F5B800]" />
            <span>Chronological Stadium Heritage</span>
            <span className="text-slate-500">·</span>
            <span className="font-mono text-slate-300 tabular-nums">
              {events.length} milestones
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-white mt-0.5">
            Historical Timeline — {stadium.name} ({stadium.opened}–2027)
          </h2>
          <p className="text-xs text-slate-400">
            Dark glassmorphism archive of historic international matches, architectural upgrades, and UEFA Nations League milestones
          </p>
        </div>

        {/* Category Filter Tabs + Horizontal Scroll Arrows */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0a1024]/80 border border-white/12 backdrop-blur-md">
            {CATEGORIES.map((cat) => {
              const selected = activeCategory === cat;
              const shortLabel =
                cat === 'All'
                  ? 'All Eras'
                  : cat === 'Historic international matches'
                  ? 'Historic Matches'
                  : cat === 'Nations League milestones'
                  ? 'UNL Milestones'
                  : 'Architecture';
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    selected
                      ? 'unl-active-tab text-white shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {shortLabel} ({categoryCounts[cat]})
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => scrollRailBy(-360)}
              aria-label="Scroll timeline left"
              className="p-2 rounded-lg bg-[#0a1024]/85 border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRailBy(360)}
              aria-label="Scroll timeline right"
              className="p-2 rounded-lg bg-[#0a1024]/85 border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Luminous Timeline Spine + Year Jump Nodes */}
      <div className="relative z-10 overflow-x-auto pb-2">
        <div className="relative inline-flex items-center gap-3 min-w-full px-1 py-2">
          <div
            aria-hidden="true"
            className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] bg-gradient-to-r from-sky-400/20 via-sky-400/55 to-amber-400/30"
          />
          {filteredEvents.map((ev) => {
            const style = getCategoryStyle(ev.category);
            const isCurrent = selectedYearId === ev.id;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => jumpToEvent(ev)}
                className={`relative z-10 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl font-mono text-xs border backdrop-blur-md transition-all shrink-0 cursor-pointer ${
                  isCurrent
                    ? 'bg-[#101c42]/95 border-sky-400 text-white font-bold shadow-[0_0_20px_rgba(56,189,248,0.35)]'
                    : 'bg-[#0a1024]/90 border-white/15 text-slate-300 hover:border-white/35 hover:text-white'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: style.dotColor,
                    boxShadow: style.glowShadow,
                  }}
                />
                <span className="tabular-nums">{ev.year}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Horizontally Scrollable Dark Glassmorphism Milestone Rail */}
      <div
        ref={scrollRef}
        className="relative z-10 flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory"
      >
        <AnimatePresence mode="popLayout">
          {filteredEvents.map((ev, index) => {
            const catStyle = getCategoryStyle(ev.category);
            const isExpanded = expandedId === ev.id;
            const photo = ev.imageUrl;
            const photoBroken = !photo || brokenImages[ev.id];

            return (
              <motion.article
                key={ev.id}
                id={`timeline-card-${ev.id}`}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.25, delay: index * 0.04 }}
                className="snap-start shrink-0 w-80 sm:w-96 rounded-2xl border border-white/15 bg-[#0c1430]/90 overflow-hidden flex flex-col shadow-[0_14px_38px_-18px_rgba(0,0,0,0.85)] hover:border-sky-400/40 transition-colors"
              >
                <div className="relative h-36 overflow-hidden bg-[#080f24]">
                  {!photoBroken ? (
                    <img
                      src={photo}
                      alt={ev.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [ev.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center"
                      style={{ background: hostColors.gradient }}
                    >
                      <NationalFlag code={stadium.teamCode} shape="diamond" size="md" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#080f24] via-black/35 to-transparent" />
                  <div className="absolute top-3 left-3 font-mono text-sm font-bold px-2.5 py-1 rounded-lg bg-[#080f24]/85 backdrop-blur-md border border-white/20 text-white tabular-nums">
                    {ev.year}
                  </div>
                  <span
                    className={`absolute top-3 right-3 px-2 py-0.5 rounded-md border text-[10px] font-semibold backdrop-blur-md ${catStyle.badgeClass}`}
                  >
                    {catStyle.shortLabel}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-sky-300">
                      {ev.category === 'Nations League milestones' ? (
                        <Trophy className="w-3 h-3 text-[#F5B800]" />
                      ) : (
                        <Building2 className="w-3 h-3 text-sky-300" />
                      )}
                      <span>{ev.badgeText}</span>
                    </div>
                    <h3 className="text-sm font-bold text-white leading-snug">{ev.title}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{ev.summary}</p>

                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="pt-2 border-t border-white/10 text-xs text-slate-300/90 leading-relaxed"
                      >
                        {ev.detail}
                      </motion.div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : ev.id)}
                    className="inline-flex items-center justify-between w-full px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] font-semibold text-sky-200 cursor-pointer transition-colors"
                  >
                    <span>{isExpanded ? 'Hide Historical Context' : 'Expand Milestone Details'}</span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </div>
    </section>
  );
};
