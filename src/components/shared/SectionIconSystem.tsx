import React from 'react';
import {
  ArrowLeftRight,
  Award,
  BarChart3,
  Building2,
  Calendar,
  Compass,
  Cpu,
  Crown,
  GitBranch,
  Globe,
  History as HistoryIcon,
  Home,
  LayoutGrid,
  Palette,
  Scale,
  Shield,
  Sparkles,
  Swords,
  Table2,
  TrendingDown,
  Trophy,
  Users,
} from 'lucide-react';
import type { AppSection } from '../views/OverviewView';

export const FootballMicroIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9.5" />
    <polygon points="12,7.2 16.2,10.2 14.6,15 9.4,15 7.8,10.2" />
    <line x1="12" y1="2.5" x2="12" y2="7.2" />
    <line x1="21" y1="9" x2="16.2" y2="10.2" />
    <line x1="17.8" y1="19.6" x2="14.6" y2="15" />
    <line x1="6.2" y1="19.6" x2="9.4" y2="15" />
    <line x1="3" y1="9" x2="7.8" y2="10.2" />
  </svg>
);

export const PitchMicroIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="2.5" y="4.5" width="19" height="15" rx="2" />
    <line x1="12" y1="4.5" x2="12" y2="19.5" />
    <circle cx="12" cy="12" r="2.75" />
    <path d="M2.5 9h2.8v6H2.5" />
    <path d="M21.5 9h-2.8v6h2.8" />
  </svg>
);

export const WhistleMicroIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M9.5 19a5.5 5.5 0 1 1 4.9-8H21l-1.5 3.5H15a5.5 5.5 0 0 1-5.5 4.5Z" />
    <circle cx="9.5" cy="13.5" r="1.5" />
    <path d="M6.5 5.5 5.5 3.5" />
    <path d="M11 4.5V2.5" />
  </svg>
);

export interface SectionIconMeta {
  id: AppSection;
  title: string;
  tagline: string;
  badgeText: string;
  icon: React.ComponentType<{ className?: string }>;
  sportGlyph: 'football' | 'pitch' | 'whistle';
  accentHex: string;
  iconBoxClass: string;
  iconColorClass: string;
  chipClass: string;
  relatedSections: AppSection[];
}

export const SECTION_ICON_META: Record<AppSection, SectionIconMeta> = {
  overview: {
    id: 'overview',
    title: 'Tournament Home',
    tagline: '2026–27 Cycle Command Deck, Calendar, Fan Arcade & Group Matrix',
    badgeText: 'HQ Overview',
    icon: Home,
    sportGlyph: 'football',
    accentHex: '#38BDF8',
    iconBoxClass: 'bg-sky-500/15 border-sky-400/35',
    iconColorClass: 'text-sky-600 dark:text-sky-300',
    chipClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-400/30',
    relatedSections: ['tables', 'fixtures', 'nations', 'knockouts'],
  },
  tables: {
    id: 'tables',
    title: 'League Tables & Groups',
    tagline: 'Live standings across all 14 groups (Leagues A–D) with promotion & play-off zones',
    badgeText: '14 Groups',
    icon: Table2,
    sportGlyph: 'pitch',
    accentHex: '#22C55E',
    iconBoxClass: 'bg-emerald-500/15 border-emerald-400/35',
    iconColorClass: 'text-emerald-600 dark:text-emerald-300',
    chipClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-400/30',
    relatedSections: ['fixtures', 'transition', 'relegation', 'quarterfinals'],
  },
  fixtures: {
    id: 'fixtures',
    title: 'Matches & Live Centre',
    tagline: 'Interactive group stage scorelines, goal events, xG timelines & matchday simulation',
    badgeText: '150+ Matches',
    icon: Calendar,
    sportGlyph: 'whistle',
    accentHex: '#F59E0B',
    iconBoxClass: 'bg-amber-500/15 border-amber-400/35',
    iconColorClass: 'text-amber-600 dark:text-amber-300',
    chipClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-400/30',
    relatedSections: ['tables', 'referees', 'stadiums', 'atlas'],
  },
  nations: {
    id: 'nations',
    title: 'Nations Hub (54 Associations)',
    tagline: 'Tactical dossiers, starting XIs, head coaches, captains & fitness telemetry',
    badgeText: '54 Squads',
    icon: Shield,
    sportGlyph: 'football',
    accentHex: '#6366F1',
    iconBoxClass: 'bg-indigo-500/15 border-indigo-400/35',
    iconColorClass: 'text-indigo-600 dark:text-indigo-300',
    chipClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-400/30',
    relatedSections: ['players', 'colors', 'badges', 'atlas'],
  },
  players: {
    id: 'players',
    title: 'Players, Captains & Coaches',
    tagline: 'International squad rosters, goalscorers, playmakers & coach nationality registry',
    badgeText: 'Squads & Stars',
    icon: Users,
    sportGlyph: 'football',
    accentHex: '#06B6D4',
    iconBoxClass: 'bg-cyan-500/15 border-cyan-400/35',
    iconColorClass: 'text-cyan-600 dark:text-cyan-300',
    chipClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-400/30',
    relatedSections: ['nations', 'stats', 'modules', 'champions'],
  },
  stats: {
    id: 'stats',
    title: 'Analytics, Rankings & Weather Lab',
    tagline: 'Elo trajectory, Monte Carlo projections, venue climate factors & tactical charts',
    badgeText: 'Telemetry Lab',
    icon: BarChart3,
    sportGlyph: 'pitch',
    accentHex: '#8B5CF6',
    iconBoxClass: 'bg-violet-500/15 border-violet-400/35',
    iconColorClass: 'text-violet-600 dark:text-violet-300',
    chipClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-400/30',
    relatedSections: ['modules', 'drawlab', 'referees', 'players'],
  },
  stadiums: {
    id: 'stadiums',
    title: 'European Stadiums & Host Cities',
    tagline: 'Iconic UEFA international arenas, capacities, coordinates & match allocations',
    badgeText: 'Host Venues',
    icon: Building2,
    sportGlyph: 'pitch',
    accentHex: '#14B8A6',
    iconBoxClass: 'bg-teal-500/15 border-teal-400/35',
    iconColorClass: 'text-teal-600 dark:text-teal-300',
    chipClass: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-400/30',
    relatedSections: ['map', 'fixtures', 'atlas', 'nations'],
  },
  modules: {
    id: 'modules',
    title: '27 Advanced UNL Modules',
    tagline: 'Deep football intelligence labs: penalty arena, D3 set-pieces, valuation & trivia',
    badgeText: 'Pro Suite',
    icon: LayoutGrid,
    sportGlyph: 'football',
    accentHex: '#3B82F6',
    iconBoxClass: 'bg-blue-500/15 border-blue-400/35',
    iconColorClass: 'text-blue-600 dark:text-blue-300',
    chipClass: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-400/30',
    relatedSections: ['stats', 'drawlab', 'players', 'history'],
  },
  atlas: {
    id: 'atlas',
    title: 'The Nations League Fixture Atlas',
    tagline: 'Every nation’s complete 2026–27 group & play-off roadmap across Europe',
    badgeText: '54 Roadmaps',
    icon: Compass,
    sportGlyph: 'pitch',
    accentHex: '#0EA5E9',
    iconBoxClass: 'bg-sky-500/15 border-sky-400/35',
    iconColorClass: 'text-sky-600 dark:text-sky-300',
    chipClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-400/30',
    relatedSections: ['fixtures', 'map', 'nations', 'quarterfinals'],
  },
  champions: {
    id: 'champions',
    title: 'Hall of Champions',
    tagline: 'Honouring every UEFA Nations League title winner from 2019 to the modern era',
    badgeText: 'Champions Legacy',
    icon: Crown,
    sportGlyph: 'football',
    accentHex: '#F5B800',
    iconBoxClass: 'bg-amber-500/15 border-amber-400/40',
    iconColorClass: 'text-amber-600 dark:text-amber-300',
    chipClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-400/35',
    relatedSections: ['history', 'knockouts', 'quarterfinals', 'nations'],
  },
  referees: {
    id: 'referees',
    title: 'Referee & Officiating Analytics',
    tagline: 'UEFA Elite referee assignments, card discipline rates & matchday appointments',
    badgeText: 'Match Officials',
    icon: Scale,
    sportGlyph: 'whistle',
    accentHex: '#F97316',
    iconBoxClass: 'bg-orange-500/15 border-orange-400/35',
    iconColorClass: 'text-orange-600 dark:text-orange-300',
    chipClass: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-400/30',
    relatedSections: ['fixtures', 'stats', 'modules', 'stadiums'],
  },
  quarterfinals: {
    id: 'quarterfinals',
    title: 'Road to Finals · Quarter-Finals',
    tagline: 'Two-legged March 2027 Quarter-Finals feeding the June 2027 Finals',
    badgeText: 'March → June 2027',
    icon: Swords,
    sportGlyph: 'pitch',
    accentHex: '#EF4444',
    iconBoxClass: 'bg-rose-500/15 border-rose-400/35',
    iconColorClass: 'text-rose-600 dark:text-rose-300',
    chipClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-400/30',
    relatedSections: ['knockouts', 'champions', 'tables', 'relegation'],
  },
  relegation: {
    id: 'relegation',
    title: 'Relegation Watch & Play-Off Danger',
    tagline: 'Automatic relegation spots and March 2027 A/B & B/C survival play-offs',
    badgeText: 'Survival Zone',
    icon: TrendingDown,
    sportGlyph: 'whistle',
    accentHex: '#E11D48',
    iconBoxClass: 'bg-rose-500/15 border-rose-400/40',
    iconColorClass: 'text-rose-600 dark:text-rose-300',
    chipClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-400/35',
    relatedSections: ['transition', 'tables', 'knockouts', 'atlas'],
  },
  map: {
    id: 'map',
    title: 'Europe Map & 3D International Globe',
    tagline: 'Geospatial venue network & 54 association coordinates across UEFA',
    badgeText: '54 Coordinates',
    icon: Globe,
    sportGlyph: 'pitch',
    accentHex: '#06B6D4',
    iconBoxClass: 'bg-cyan-500/15 border-cyan-400/35',
    iconColorClass: 'text-cyan-600 dark:text-cyan-300',
    chipClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-400/30',
    relatedSections: ['stadiums', 'atlas', 'nations', 'colors'],
  },
  badges: {
    id: 'badges',
    title: '54 Nation Logos & Neon Badges',
    tagline: 'Diamond federation crests, World Cup star distinctions & neon lightboxes',
    badgeText: '54 Crests',
    icon: Award,
    sportGlyph: 'football',
    accentHex: '#EAB308',
    iconBoxClass: 'bg-yellow-500/15 border-yellow-400/40',
    iconColorClass: 'text-yellow-600 dark:text-yellow-300',
    chipClass: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-300 border-yellow-400/35',
    relatedSections: ['colors', 'nations', 'champions', 'overview'],
  },
  colors: {
    id: 'colors',
    title: 'National Identity Colour Gallery',
    tagline: 'Apply any of the 54 national palettes directly to the live dashboard theme',
    badgeText: '54 Palettes',
    icon: Palette,
    sportGlyph: 'football',
    accentHex: '#D946EF',
    iconBoxClass: 'bg-fuchsia-500/15 border-fuchsia-400/35',
    iconColorClass: 'text-fuchsia-600 dark:text-fuchsia-300',
    chipClass: 'bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-400/30',
    relatedSections: ['badges', 'nations', 'map', 'stadiums'],
  },
  knockouts: {
    id: 'knockouts',
    title: 'Knockouts & Title Odds',
    tagline: 'Full Quarter-Finals, Play-offs, Semi-Finals, 3rd-Place & Championship Final',
    badgeText: 'Finals Bracket',
    icon: Trophy,
    sportGlyph: 'football',
    accentHex: '#F59E0B',
    iconBoxClass: 'bg-amber-500/15 border-amber-400/40',
    iconColorClass: 'text-amber-600 dark:text-amber-300',
    chipClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-400/35',
    relatedSections: ['quarterfinals', 'champions', 'drawlab', 'relegation'],
  },
  transition: {
    id: 'transition',
    title: '2028–29 Structural Transition Centre',
    tagline: 'Live projection reorganising 54 nations into 18 League A · 18 League B · 18 League C',
    badgeText: '18 / 18 / 18 Format',
    icon: ArrowLeftRight,
    sportGlyph: 'pitch',
    accentHex: '#10B981',
    iconBoxClass: 'bg-emerald-500/15 border-emerald-400/35',
    iconColorClass: 'text-emerald-600 dark:text-emerald-300',
    chipClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-400/30',
    relatedSections: ['tables', 'relegation', 'knockouts', 'drawlab'],
  },
  drawlab: {
    id: 'drawlab',
    title: 'Draw Simulator & AI Football Lab',
    tagline: 'Custom pot-seeded draws, Elo + weather xG simulations & 6-axis tactical radars',
    badgeText: 'Elo + Pot Draw',
    icon: Cpu,
    sportGlyph: 'pitch',
    accentHex: '#6366F1',
    iconBoxClass: 'bg-indigo-500/15 border-indigo-400/35',
    iconColorClass: 'text-indigo-600 dark:text-indigo-300',
    chipClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-400/30',
    relatedSections: ['stats', 'modules', 'tables', 'knockouts'],
  },
  history: {
    id: 'history',
    title: 'History, Rivalries & Trophy Archive',
    tagline: 'Past editions, iconic international rivalries & simulated cycle trophy cabinet',
    badgeText: 'Since 2018',
    icon: HistoryIcon,
    sportGlyph: 'football',
    accentHex: '#D97706',
    iconBoxClass: 'bg-amber-500/15 border-amber-400/35',
    iconColorClass: 'text-amber-700 dark:text-amber-300',
    chipClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-400/30',
    relatedSections: ['champions', 'badges', 'modules', 'overview'],
  },
};

export const SectionIdentityBanner: React.FC<{
  section: AppSection;
  onNavigate: (section: AppSection) => void;
}> = ({ section, onNavigate }) => {
  const meta = SECTION_ICON_META[section];
  const MainIcon = meta.icon;
  const SportGlyph =
    meta.sportGlyph === 'pitch'
      ? PitchMicroIcon
      : meta.sportGlyph === 'whistle'
      ? WhistleMicroIcon
      : FootballMicroIcon;

  return (
    <div
      data-testid="section-identity-banner"
      className="mb-5 unl-glass rounded-2xl border border-slate-200/90 dark:border-sky-400/20 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 relative overflow-hidden"
    >
      <div
        className="pointer-events-none absolute -right-4 -top-4 opacity-[0.06] dark:opacity-[0.09]"
        style={{ color: meta.accentHex }}
      >
        <SportGlyph className="w-24 h-24" />
      </div>

      <div className="flex items-center gap-3.5 min-w-0 relative z-10">
        <div
          className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 shadow-sm ${meta.iconBoxClass}`}
        >
          <MainIcon className={`w-5 h-5 ${meta.iconColorClass}`} />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider ${meta.chipClass}`}
            >
              <SportGlyph className="w-3 h-3" />
              <span>{meta.badgeText}</span>
            </span>
            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
              {meta.title}
            </span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
            {meta.tagline}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 relative z-10 shrink-0">
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
          <Sparkles className="w-3 h-3 text-amber-500 dark:text-[#F5B800]" />
          <span>Jump:</span>
        </span>
        {meta.relatedSections.map((relId) => {
          const rel = SECTION_ICON_META[relId];
          const RelIcon = rel.icon;
          return (
            <button
              key={relId}
              type="button"
              onClick={() => onNavigate(relId)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/12 bg-slate-50/90 dark:bg-white/[0.05] hover:bg-slate-100 dark:hover:bg-white/[0.12] text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <RelIcon className={`w-3.5 h-3.5 ${rel.iconColorClass}`} />
              <span>{rel.title.split(' · ')[0].split(' (')[0]}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-sky-400/30 bg-sky-500/10 hover:bg-sky-500/20 text-[11px] font-semibold text-blue-700 dark:text-sky-300 transition-colors cursor-pointer"
          title="Return to Home Overview"
        >
          <GitBranch className="w-3 h-3" />
          <span>Home</span>
        </button>
      </div>
    </div>
  );
};
