import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowLeftRight,
  AudioLines,
  BarChart3,
  BookOpen,
  Calendar,
  Compass,
  Crown,
  Flame,
  Globe,
  LayoutGrid,
  Music,
  Palette,
  Radio,
  Search,
  Shield,
  Sparkles,
  Swords,
  Table2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { AppSection } from '../views/OverviewView';

export type GuideCategory =
  | 'all'
  | 'celebration-audio'
  | 'matches-calendar'
  | 'nations-squads'
  | 'knockouts-playoffs'
  | 'maps-labs';

interface FeatureGuideItem {
  id: string;
  title: string;
  category: Exclude<GuideCategory, 'all'>;
  section?: AppSection;
  whereToFind: string;
  description: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
  actionLabel: string;
  specialAction?: 'simulate-celebrate' | 'broadcast';
}

const GUIDE_CATEGORIES: Array<{ id: GuideCategory; label: string }> = [
  { id: 'all', label: 'All Features' },
  { id: 'celebration-audio', label: 'Celebrations & Audio' },
  { id: 'matches-calendar', label: 'Matches & Calendar' },
  { id: 'nations-squads', label: 'Nations & Squads' },
  { id: 'knockouts-playoffs', label: 'Knockouts & Play-offs' },
  { id: 'maps-labs', label: 'Maps, Stats & Labs' },
];

const FEATURE_GUIDE_ITEMS: FeatureGuideItem[] = [
  {
    id: 'trophy-celebration-fireworks',
    title: 'Trophy Celebration & Nation Color Fireworks',
    category: 'celebration-audio',
    section: 'quarterfinals',
    whereToFind: 'More → Road to Finals (QFs) or Knockouts & Odds → Simulate Knockouts / View Winner',
    description:
      'Every winning nation triggers nation color-coded chrysanthemum, double-ring & willow fireworks with nation celebration & pyrotechnic sounds (France, Portugal & Spain preserve their dedicated grand victory ceremonies).',
    keywords: 'trophy celebration fireworks colors sound winner spain france portugal simulate',
    icon: Flame,
    accentClass: 'text-amber-500 dark:text-[#F5B800] bg-amber-500/15 border-amber-400/35',
    actionLabel: 'Open Road to Finals',
    specialAction: 'simulate-celebrate',
  },
  {
    id: 'anthem-fan-pulse',
    title: 'Anthem & Fan Pulse Library (54 Nations · 60s)',
    category: 'celebration-audio',
    section: 'nations',
    whereToFind: 'Nations → Select any Nation → Anthem & Fan Pulse tab (or Play Anthem 60s in header)',
    description:
      'Fetches authentic recordings for all 54 UEFA nations via Wikimedia Commons & Wikipedia search, capped at 60 seconds and synced in real time with match simulation intensity.',
    keywords: 'anthem fan pulse 54 nations search wikimedia 60s simulation intensity play',
    icon: AudioLines,
    accentClass: 'text-sky-600 dark:text-sky-300 bg-sky-500/15 border-sky-400/35',
    actionLabel: 'Open Nations Hub',
  },
  {
    id: 'fifa26-sounds-songs',
    title: 'FIFA 26 Bowl Sounds & 1–2 Min Stadium Songs',
    category: 'celebration-audio',
    section: 'overview',
    whereToFind: 'Home → Scroll down to Fan Arcade → Stadium Soundboard & Song Player',
    description:
      'Switch between FIFA 26 Bowl and UNL Europe acoustics, trigger nation-specific Stadium Cheer, Goal Horn, Trophy Clap, Flag Wave, and play 78–96s multi-section stadium songs.',
    keywords: 'fifa 26 sounds stadium cheer goal horn trophy clap flag wave songs',
    icon: Music,
    accentClass: 'text-emerald-600 dark:text-emerald-300 bg-emerald-500/15 border-emerald-400/35',
    actionLabel: 'Go to Fan Arcade',
  },
  {
    id: 'uefa-anthem-header',
    title: 'UEFA Nations League Official Anthem Bar',
    category: 'celebration-audio',
    section: 'overview',
    whereToFind: 'Top Header Bar (Right) → Anthem & STOP buttons',
    description:
      'Play or stop the ceremonial UEFA Nations League anthem anytime from the persistent top header bar across every page.',
    keywords: 'uefa anthem play stop header music',
    icon: Sparkles,
    accentClass: 'text-blue-600 dark:text-blue-300 bg-blue-500/15 border-blue-400/35',
    actionLabel: 'Back to Home',
  },
  {
    id: 'matchday-calendar-results',
    title: 'Matchday Calendar & Finished Result Cards',
    category: 'matches-calendar',
    section: 'overview',
    whereToFind: 'Home → UEFA Nations League 2026–27 · Matchday Calendar',
    description:
      'Browse MD1–MD6 international windows and Road to June 13 Final across all 54 nations, with finished matches displaying broadcast-style result scorecards.',
    keywords: 'matchday calendar results finished schedule nov 12 17 june 13 final',
    icon: Calendar,
    accentClass: 'text-amber-600 dark:text-amber-300 bg-amber-500/15 border-amber-400/35',
    actionLabel: 'Open Calendar',
  },
  {
    id: 'matches-centre',
    title: 'Matches & Live Match Centre',
    category: 'matches-calendar',
    section: 'fixtures',
    whereToFind: 'Top Nav → Matches',
    description:
      'Inspect all group stage fixtures, edit or simulate individual matches/matchdays, and explore detailed xG stats, lineups, referees, and goal timelines.',
    keywords: 'matches fixtures live centre score xg goal events simulate matchday',
    icon: Calendar,
    accentClass: 'text-orange-600 dark:text-orange-300 bg-orange-500/15 border-orange-400/35',
    actionLabel: 'Open Matches',
  },
  {
    id: 'league-tables',
    title: 'League Tables & 14 Groups Standings',
    category: 'matches-calendar',
    section: 'tables',
    whereToFind: 'Top Nav → Groups',
    description:
      'Live standings across Leagues A–D with promotion, relegation, QF, and play-off zone indicators plus one-click remaining group stage simulation.',
    keywords: 'league tables groups standings promotion relegation simulate group stage',
    icon: Table2,
    accentClass: 'text-emerald-600 dark:text-emerald-300 bg-emerald-500/15 border-emerald-400/35',
    actionLabel: 'Open Groups',
  },
  {
    id: 'fixture-atlas-playoffs',
    title: 'Fixture Atlas (All 54 Roadmaps + Play-offs)',
    category: 'matches-calendar',
    section: 'atlas',
    whereToFind: 'More → The Nations League Fixture Atlas',
    description:
      'Filter any nation’s complete 2026–27 campaign including League A/B and League B/C Play-off ties, venues, kickoff times, and travel map.',
    keywords: 'fixture atlas playoff play-off league a b c roadmap travel',
    icon: Compass,
    accentClass: 'text-sky-600 dark:text-sky-300 bg-sky-500/15 border-sky-400/35',
    actionLabel: 'Open Fixture Atlas',
  },
  {
    id: 'nations-hub',
    title: 'Nations Hub (54 Squads, Tactical Board & Themes)',
    category: 'nations-squads',
    section: 'nations',
    whereToFind: 'Top Nav → Nations',
    description:
      'Explore all 54 associations with Starting XI graphics, Squad Pose photos, draggable Tactical Board, Head-to-Head compare, Shootout History, 3D Trophy Cabinet, and Apply Theme.',
    keywords: 'nations hub tactical board starting xi compare teams apply theme trophy cabinet',
    icon: Shield,
    accentClass: 'text-indigo-600 dark:text-indigo-300 bg-indigo-500/15 border-indigo-400/35',
    actionLabel: 'Open Nations Hub',
  },
  {
    id: 'players-hub',
    title: 'Players, Captains & Coach Nationality Registry',
    category: 'nations-squads',
    section: 'players',
    whereToFind: 'Top Nav → Players',
    description:
      'Browse international stars, top scorers, playmakers, Player of the Match leaders, verified national captains, and head coach nationalities.',
    keywords: 'players captains coaches scorers potm squads',
    icon: Users,
    accentClass: 'text-cyan-600 dark:text-cyan-300 bg-cyan-500/15 border-cyan-400/35',
    actionLabel: 'Open Players',
  },
  {
    id: 'badges-colors',
    title: '54 Nation Logos & Identity Colours Galleries',
    category: 'nations-squads',
    section: 'badges',
    whereToFind: 'More → Nation Logos (54) or Identity Colours (54)',
    description:
      'Inspect every association crest, home/away kit hex palettes, flag stripes, and apply any nation’s colors as the active site theme.',
    keywords: 'logos crests badges colors kits palette theme',
    icon: Palette,
    accentClass: 'text-pink-600 dark:text-pink-300 bg-pink-500/15 border-pink-400/35',
    actionLabel: 'Open Nation Logos',
  },
  {
    id: 'quarterfinals-road',
    title: 'Road to the Finals (Quarter-Finals & March 2027)',
    category: 'knockouts-playoffs',
    section: 'quarterfinals',
    whereToFind: 'More → Road to Finals (QFs)',
    description:
      'Symmetrical Quarter-Final bracket, March 2027 two-legged schedule, penalty shootouts, Knockout simulation, and Winner Celebration trigger.',
    keywords: 'quarterfinals qf bracket march 2027 road to finals simulate',
    icon: Swords,
    accentClass: 'text-violet-600 dark:text-violet-300 bg-violet-500/15 border-violet-400/35',
    actionLabel: 'Open Quarter-Finals',
  },
  {
    id: 'knockouts-odds',
    title: 'Knockouts, Final Four & Monte Carlo Odds',
    category: 'knockouts-playoffs',
    section: 'knockouts',
    whereToFind: 'More → Knockouts & Odds',
    description:
      'Full Finals Stage bracket (Semi-Finals, 3rd Place, Final), title probabilities across contenders, and tournament scenario simulation.',
    keywords: 'knockouts final four semi final odds monte carlo',
    icon: Trophy,
    accentClass: 'text-amber-600 dark:text-amber-300 bg-amber-500/15 border-amber-400/35',
    actionLabel: 'Open Knockouts',
  },
  {
    id: 'transition-relegation',
    title: '2028–29 Transition & Relegation Zone',
    category: 'knockouts-playoffs',
    section: 'transition',
    whereToFind: 'More → 2028–29 Transition or More → Relegation Zone',
    description:
      'Track automatic promotions, direct relegations, and League A/B and League B/C play-off pairings shaping the next Nations League cycle.',
    keywords: 'transition 2028 relegation promotion play-off',
    icon: ArrowLeftRight,
    accentClass: 'text-rose-600 dark:text-rose-300 bg-rose-500/15 border-rose-400/35',
    actionLabel: 'Open Transition',
  },
  {
    id: 'hall-history',
    title: 'Hall of Champions & History Archive',
    category: 'knockouts-playoffs',
    section: 'champions',
    whereToFind: 'More → Hall of Champions or More → History & Trophy',
    description:
      'Explore past UEFA Nations League winners (2019–2025), historical finals, POTM/POTF awards, and classic rivalries.',
    keywords: 'hall of champions history winners past trophy archive',
    icon: Crown,
    accentClass: 'text-amber-500 dark:text-[#F5B800] bg-amber-500/15 border-amber-400/35',
    actionLabel: 'Open Hall of Champions',
  },
  {
    id: 'pro-modules-20',
    title: '20+ Advanced Pro Modules (Penalty Arena, Quiz & More)',
    category: 'maps-labs',
    section: 'modules',
    whereToFind: 'Top Nav → 20 Modules',
    description:
      'Interactive Penalty Shootout Arena, UEFA Nations Trivia Quiz, D3 Goal Chain Animator, Weather & Climate Impact, Squad Valuation & Tactical Labs.',
    keywords: '20 modules 27 modules penalty shootout quiz trivia d3 goal chain weather',
    icon: LayoutGrid,
    accentClass: 'text-blue-600 dark:text-blue-300 bg-blue-500/15 border-blue-400/35',
    actionLabel: 'Open 20 Modules',
  },
  {
    id: 'stats-referees-draw',
    title: 'Stats Lab, Referee Analytics & Draw / AI Lab',
    category: 'maps-labs',
    section: 'stats',
    whereToFind: 'Top Nav → Stats · More → Referee Analytics · More → Draw & AI Lab',
    description:
      'Analyze Elo rankings, UEFA Elite referee card discipline metrics, and simulate custom group-stage pot draws.',
    keywords: 'stats elo rankings referees officiating draw simulator lab',
    icon: BarChart3,
    accentClass: 'text-purple-600 dark:text-purple-300 bg-purple-500/15 border-purple-400/35',
    actionLabel: 'Open Stats Lab',
  },
  {
    id: 'stadiums-europe-map',
    title: 'European Stadiums & Interactive 54-Nation Map',
    category: 'maps-labs',
    section: 'map',
    whereToFind: 'Top Nav → Stadiums or More → Europe Map (54)',
    description:
      'Explore iconic host venues, capacities, coordinates, and pan/zoom across all 54 European member nations on the interactive vector map & globe.',
    keywords: 'stadiums venues map europe 54 globe coordinates',
    icon: Globe,
    accentClass: 'text-teal-600 dark:text-teal-300 bg-teal-500/15 border-teal-400/35',
    actionLabel: 'Open Europe Map',
  },
  {
    id: 'broadcast-display',
    title: 'Live Broadcast Mode, Light/Dark & Logo Controls',
    category: 'maps-labs',
    whereToFind: 'Top Header Bar (Right) → Broadcast, Light/Dark, Logos, Reset & Search',
    description:
      'Launch full-screen Broadcast Mode for second-screen viewing, toggle Light/Dark themes, hide/show crests, or jump to any nation via global Search.',
    keywords: 'broadcast mode dark light theme logos reset search header',
    icon: Radio,
    accentClass: 'text-rose-600 dark:text-rose-300 bg-rose-500/15 border-rose-400/35',
    actionLabel: 'Launch Broadcast Mode',
    specialAction: 'broadcast',
  },
];

interface FeatureGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (section: AppSection) => void;
  onSimulateKnockoutsCelebration: () => void;
  onOpenBroadcast: () => void;
}

export const FeatureGuideModal: React.FC<FeatureGuideModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onSimulateKnockoutsCelebration,
  onOpenBroadcast,
}) => {
  const [category, setCategory] = useState<GuideCategory>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FEATURE_GUIDE_ITEMS.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.whereToFind.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const handleOpenItem = (item: FeatureGuideItem) => {
    onClose();
    if (item.specialAction === 'broadcast') {
      onOpenBroadcast();
      return;
    }
    if (item.section) {
      onNavigate(item.section);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="feature-guide-heading"
          data-testid="feature-guide-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-6 bg-[#030714]/80 backdrop-blur-md overflow-y-auto"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-5xl rounded-3xl border border-slate-200 dark:border-sky-400/25 bg-white dark:bg-[#081026] text-slate-900 dark:text-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-[#0b1536]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600/15 border border-blue-500/30 text-blue-600 dark:text-sky-300 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="feature-guide-heading"
                    className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white"
                  >
                    UEFA Nations League · Complete Feature Guide
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Find where every tool, soundboard, firework celebration, calendar, and analytics module lives — click any card to jump straight there.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close feature guide"
                className="p-2 rounded-xl bg-slate-200/80 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search & Category Controls */}
            <div className="px-5 sm:px-6 py-3.5 border-b border-slate-200 dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative w-full lg:w-72 shrink-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search features (e.g. fireworks, anthem, playoff)..."
                  aria-label="Search features guide"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-[#0e1733] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 dark:focus:border-sky-400"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {GUIDE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      category === cat.id
                        ? 'unl-active-tab text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Guide Cards Grid */}
            <div className="p-5 sm:p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50/70 dark:bg-[#0c1634] p-4 flex flex-col justify-between gap-3 hover:border-blue-400/60 dark:hover:border-sky-400/45 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.accentClass}`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                            {item.title}
                          </h3>
                          <div className="text-[11px] font-medium text-blue-700 dark:text-sky-300 mt-0.5">
                            Where: {item.whereToFind}
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-white/10">
                      {item.specialAction === 'simulate-celebrate' && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSimulateKnockoutsCelebration();
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Flame className="w-3.5 h-3.5" />
                          <span>Simulate &amp; Celebrate</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenItem(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white/10 hover:bg-slate-800 dark:hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>{item.actionLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredItems.length === 0 && (
                <div className="md:col-span-2 py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                  No features matched &ldquo;{query}&rdquo;. Try searching for fireworks, anthem, calendar, playoff, or modules.
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
