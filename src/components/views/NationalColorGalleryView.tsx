import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Moon,
  Palette,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react';
import { GroupId, LeagueId, NationalTeam } from '../../types/competition';
import {
  NATIONAL_TEAM_COLORS,
  NationalTeamColorProfile,
  getAccessibleTextOn,
  getNationalFlagColors,
  getNationalGradient,
  getNationalKitColors,
  getNationalTeamColors,
  getNationalTheme,
} from '../../data/nationalTeamColors';
import { NationalFlag } from '../shared/NationalFlag';
import { LeagueDiamondBadge, MosaicRibbonBar } from '../shared/NationsBrand';

interface NationalColorGalleryViewProps {
  teams: NationalTeam[];
  activeThemeTeamId: string | null;
  onApplyTheme: (teamId: string | null) => void;
  onSelectNation: (teamId: string) => void;
}

const ALL_GROUPS: Array<'ALL' | GroupId> = [
  'ALL',
  'A1',
  'A2',
  'A3',
  'A4',
  'B1',
  'B2',
  'B3',
  'B4',
  'C1',
  'C2',
  'C3',
  'C4',
  'D1',
  'D2',
];

const MiniKitPreview: React.FC<{
  primary: string;
  secondary: string;
  trim: string;
  label: string;
}> = ({ primary, secondary, trim, label }) => (
  <div className="flex flex-col items-center gap-1">
    <svg viewBox="0 0 48 48" className="w-11 h-11 drop-shadow-md" aria-label={label}>
      <path
        d="M10 15 L18 9 L30 9 L38 15 L34 24 L31 22 L31 44 L17 44 L17 22 L14 24 Z"
        fill={primary}
        stroke={secondary === primary ? trim : secondary}
        strokeWidth="2"
      />
      <path d="M18 9 Q24 14 30 9" fill="none" stroke={trim} strokeWidth="2.2" />
      <rect x="20" y="21" width="8" height="2.4" rx="1" fill={secondary === primary ? trim : secondary} />
    </svg>
    <span className="text-[10px] font-mono opacity-80">{label}</span>
  </div>
);

export const NationalColorGalleryView: React.FC<NationalColorGalleryViewProps> = ({
  teams,
  activeThemeTeamId,
  onApplyTheme,
  onSelectNation,
}) => {
  const [search, setSearch] = useState('');
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | LeagueId>('ALL');
  const [groupFilter, setGroupFilter] = useState<'ALL' | GroupId>('ALL');
  const [sortBy, setSortBy] = useState<'alpha' | 'league'>('alpha');
  const [previewMode, setPreviewMode] = useState<'dark' | 'light'>('dark');
  const [selectedId, setSelectedId] = useState<string>(activeThemeTeamId ?? 'esp');
  const [compareIds, setCompareIds] = useState<string[]>(['esp', 'fra', 'por']);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const copyText = (value: string, label?: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedToken(label ?? value);
    window.setTimeout(() => {
      setCopiedToken((cur) => (cur === (label ?? value) ? null : cur));
    }, 1500);
  };

  const toggleCompare = (teamId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(teamId)) {
        return prev.length <= 2 ? prev : prev.filter((id) => id !== teamId);
      }
      return [...prev.slice(-3), teamId];
    });
  };

  const filteredProfiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = NATIONAL_TEAM_COLORS.filter((p) => {
      if (leagueFilter !== 'ALL' && p.league !== leagueFilter) return false;
      if (groupFilter !== 'ALL' && p.group !== groupFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.group.toLowerCase().includes(q) ||
        p.primary.toLowerCase().includes(q)
      );
    });

    const leagueRank: Record<LeagueId, number> = { A: 1, B: 2, C: 3, D: 4 };
    return [...list].sort((a, b) =>
      sortBy === 'alpha'
        ? a.name.localeCompare(b.name)
        : leagueRank[a.league] - leagueRank[b.league] ||
          a.group.localeCompare(b.group) ||
          a.name.localeCompare(b.name)
    );
  }, [search, leagueFilter, groupFilter, sortBy]);

  const activeProfile: NationalTeamColorProfile = getNationalTeamColors(selectedId);
  const activeTeam = teamById.get(activeProfile.teamId) ?? teams[0];
  const activeFlagColors = getNationalFlagColors(activeProfile.teamId);
  const activeKit = getNationalKitColors(activeProfile.teamId);
  const activeGradient = getNationalGradient(activeProfile.teamId);
  const previewTheme = getNationalTheme(activeProfile.teamId, previewMode);

  const comparedProfiles = compareIds
    .map((id) => getNationalTeamColors(id))
    .filter((p) => p.teamId !== 'unl');

  return (
    <div className="space-y-6">
      {/* Header & Global Controls */}
      <section className="unl-glass rounded-2xl border border-sky-400/25 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-sky-700 dark:text-sky-300 mb-1">
              <Palette className="w-3.5 h-3.5 text-sky-600 dark:text-[#38BDF8]" />
              <span>54-Nation Identity &amp; Colour Registry</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
              National Team Colour Combinations &amp; Visual Identity
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              Explore verified federation palettes, national kit combinations, light/dark UI previews, live CSS theming, and side-by-side comparison across all 54 nations
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onApplyTheme(activeProfile.teamId)}
              style={{
                background: activeGradient,
                color: '#FFFFFF',
                borderColor: activeProfile.accent,
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold shadow-lg transition-transform hover:scale-[1.02] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {activeThemeTeamId === activeProfile.teamId
                  ? `${activeProfile.name} Theme Active`
                  : `Apply ${activeProfile.name} Live Theme`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onApplyTheme(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 hover:bg-slate-200/70 dark:hover:bg-white/10 text-xs text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Default UNL Theme</span>
            </button>
          </div>
        </div>

        {/* Search, League, Group, Sort, Mode Controls */}
        <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-200 dark:border-white/10">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search 54 nations or HEX..."
              aria-label="Search 54 nations color gallery"
              className="pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 w-52 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
              <button
                key={lg}
                type="button"
                onClick={() => {
                  setLeagueFilter(lg);
                  setGroupFilter('ALL');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  leagueFilter === lg
                    ? 'unl-active-tab text-white'
                    : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lg === 'ALL' ? 'All 54' : `League ${lg}`}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by UEFA group"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value as 'ALL' | GroupId)}
            className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white cursor-pointer"
          >
            {ALL_GROUPS.filter(
              (g) => g === 'ALL' || leagueFilter === 'ALL' || g.startsWith(leagueFilter)
            ).map((g) => (
              <option key={g} value={g}>
                {g === 'ALL' ? 'All Groups (14)' : `Group ${g}`}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSortBy('alpha')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                sortBy === 'alpha' ? 'bg-sky-500/20 text-sky-900 dark:text-white font-semibold' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Sort A–Z
            </button>
            <button
              type="button"
              onClick={() => setSortBy('league')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                sortBy === 'league' ? 'bg-sky-500/20 text-sky-900 dark:text-white font-semibold' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Sort by League
            </button>
          </div>

          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-0.5 text-xs ml-auto">
            <button
              type="button"
              onClick={() => setPreviewMode('dark')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md cursor-pointer ${
                previewMode === 'dark' ? 'bg-sky-500 text-white font-semibold' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('light')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md cursor-pointer ${
                previewMode === 'light' ? 'bg-amber-400 text-[#091026] font-semibold' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light</span>
            </button>
          </div>
        </div>
      </section>

      {/* C. 10-Part National Colour Preview Stage */}
      <motion.section
        key={`${activeProfile.teamId}-${previewMode}`}
        initial={{ opacity: 0.7, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="rounded-2xl border overflow-hidden shadow-2xl"
        style={{
          backgroundColor: previewTheme.surface,
          borderColor: previewTheme.border,
          color: previewTheme.text,
        }}
      >
        <div className="h-2.5 w-full" style={{ background: activeGradient }} />

        <div className="p-5 sm:p-6 space-y-5">
          {/* Preview Banner */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b" style={{ borderColor: previewTheme.border }}>
            <div className="flex items-center gap-4">
              <NationalFlag
                code={activeProfile.code}
                name={activeProfile.name}
                shape="diamond"
                size="xl"
                neonColor={activeProfile.accent}
              />
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-display text-3xl font-bold">{activeProfile.name}</h2>
                  <LeagueDiamondBadge league={activeProfile.league} size="sm" />
                  <span
                    className="text-xs font-mono px-2 py-0.5 rounded"
                    style={{
                      backgroundColor: previewTheme.card,
                      border: `1px solid ${previewTheme.border}`,
                    }}
                  >
                    Group {activeProfile.group}
                  </span>
                </div>
                <p className="text-xs mt-1" style={{ color: previewTheme.mutedText }}>
                  {activeTeam.association} · {activeKit.description}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => copyText(activeGradient, 'CSS Gradient')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono border cursor-pointer"
                style={{
                  backgroundColor: previewTheme.card,
                  borderColor: previewTheme.border,
                  color: previewTheme.text,
                }}
              >
                {copiedToken === 'CSS Gradient' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedToken === 'CSS Gradient' ? 'Copied CSS Gradient' : 'Copy CSS Gradient'}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectNation(activeProfile.teamId)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: previewTheme.buttonBg,
                  color: previewTheme.buttonText,
                }}
              >
                Open Country Dossier →
              </button>
            </div>
          </div>

          {/* 10 Interactive Identity Modules Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5 text-xs">
            {/* 1. Flag Colour Palette */}
            <div className="rounded-xl p-3.5 border space-y-2.5" style={{ backgroundColor: previewTheme.card, borderColor: previewTheme.border }}>
              <div className="font-semibold">1. Flag Colour Palette</div>
              <div className="flex flex-wrap gap-1.5">
                {activeFlagColors.map((hex, i) => (
                  <button
                    key={`${hex}-${i}`}
                    type="button"
                    onClick={() => copyText(hex)}
                    className="flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] font-mono cursor-pointer"
                    style={{ borderColor: previewTheme.border }}
                    title={`Copy ${hex}`}
                  >
                    <span className="w-3.5 h-3.5 rounded-sm border border-white/30" style={{ backgroundColor: hex }} />
                    <span>{copiedToken === hex ? 'Copied' : hex}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. National Football Kit Colours */}
            <div className="rounded-xl p-3.5 border space-y-2" style={{ backgroundColor: previewTheme.card, borderColor: previewTheme.border }}>
              <div className="font-semibold">2. National Kit Colours</div>
              <div className="flex items-center justify-around pt-1">
                <MiniKitPreview
                  primary={activeKit.homePrimary}
                  secondary={activeKit.homeSecondary}
                  trim={activeKit.trim}
                  label="Home"
                />
                <MiniKitPreview
                  primary={activeKit.awayPrimary}
                  secondary={activeKit.awaySecondary}
                  trim={activeKit.trim}
                  label="Away"
                />
              </div>
            </div>

            {/* 3. Primary & Secondary Combinations */}
            <div className="rounded-xl p-3.5 border space-y-2" style={{ backgroundColor: previewTheme.card, borderColor: previewTheme.border }}>
              <div className="font-semibold">3. Primary &amp; Secondary</div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: 'Pri', hex: activeProfile.primary },
                  { label: 'Sec', hex: activeProfile.secondary },
                  { label: 'Ter', hex: activeProfile.tertiary },
                ].map((sw) => (
                  <button
                    key={sw.label}
                    type="button"
                    onClick={() => copyText(sw.hex)}
                    className="rounded-lg p-2 text-center border border-white/15 cursor-pointer"
                    style={{
                      backgroundColor: sw.hex,
                      color: getAccessibleTextOn(sw.hex),
                    }}
                  >
                    <div className="text-[10px] font-bold">{sw.label}</div>
                    <div className="text-[9px] font-mono">{copiedToken === sw.hex ? 'Copied' : sw.hex}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Gradient Combinations */}
            <div className="rounded-xl p-3.5 border space-y-2" style={{ backgroundColor: previewTheme.card, borderColor: previewTheme.border }}>
              <div className="font-semibold">4. Gradient Combination</div>
              <div
                className="h-12 rounded-lg flex items-center justify-center font-mono text-[11px] font-bold text-white shadow-inner px-2 text-center"
                style={{ background: activeGradient }}
              >
                {activeProfile.code} · UNL 2026–27
              </div>
              <div className="text-[10px] font-mono truncate opacity-75">{activeGradient}</div>
            </div>

            {/* 5. Typography Colours */}
            <div className="rounded-xl p-3.5 border space-y-1.5" style={{ backgroundColor: previewTheme.card, borderColor: previewTheme.border }}>
              <div className="font-semibold">5. Typography Specimen</div>
              <div className="font-display text-lg font-bold leading-tight">{activeProfile.name} XI</div>
              <div className="text-[11px]" style={{ color: previewTheme.mutedText }}>
                Accessible contrast on {previewMode} glass surface
              </div>
              <div className="font-mono text-[11px] font-semibold" style={{ color: previewTheme.accent }}>
                Accent {previewTheme.accent}
              </div>
            </div>

            {/* 6. Card Background Combinations */}
            <div className="rounded-xl p-3.5 border space-y-2" style={{ backgroundColor: previewTheme.card, borderColor: previewTheme.border }}>
              <div className="font-semibold">6. Card Background</div>
              <div
                className="rounded-lg p-2.5 border text-[11px]"
                style={{
                  backgroundColor: previewTheme.surface,
                  borderColor: previewTheme.accent,
                }}
              >
                <div className="font-bold">National Card</div>
                <div className="font-mono text-[10px]" style={{ color: previewTheme.mutedText }}>
                  BG {previewTheme.surface}
                </div>
              </div>
            </div>

            {/* 7. Button Combinations */}
            <div className="rounded-xl p-3.5 border space-y-2" style={{ backgroundColor: previewTheme.card, borderColor: previewTheme.border }}>
              <div className="font-semibold">7. Button Combinations</div>
              <div className="flex flex-wrap gap-1.5">
                <span
                  className="px-2.5 py-1 rounded-md text-[11px] font-semibold"
                  style={{ backgroundColor: previewTheme.buttonBg, color: previewTheme.buttonText }}
                >
                  Primary
                </span>
                <span
                  className="px-2.5 py-1 rounded-md text-[11px] font-semibold border"
                  style={{ borderColor: previewTheme.accent, color: previewTheme.accent }}
                >
                  Outline
                </span>
              </div>
            </div>

            {/* 8. Chart Colour Combinations */}
            <div className="rounded-xl p-3.5 border space-y-2" style={{ backgroundColor: previewTheme.card, borderColor: previewTheme.border }}>
              <div className="font-semibold">8. Chart Palette</div>
              <div className="flex items-end gap-1.5 h-10 pt-1">
                {[58, 86, 72, 94, 68].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t"
                    style={{
                      height: `${h}%`,
                      backgroundColor: i % 2 === 0 ? activeProfile.chart : activeProfile.chartSecondary,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* 9. Tactical Pitch Accents */}
            <div className="rounded-xl p-3.5 border space-y-2" style={{ backgroundColor: previewTheme.card, borderColor: previewTheme.border }}>
              <div className="font-semibold">9. Tactical Pitch Nodes</div>
              <div className="h-10 rounded-lg bg-emerald-900/80 border border-white/15 flex items-center justify-around px-2">
                {[1, 4, 8, 10, 9].map((n) => (
                  <span
                    key={n}
                    className="w-5 h-5 rounded-full text-[9px] font-mono font-bold flex items-center justify-center border border-white/80"
                    style={{
                      backgroundColor: activeProfile.primary,
                      color: getAccessibleTextOn(activeProfile.primary),
                    }}
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>

            {/* 10. Match Centre Theme */}
            <div className="rounded-xl p-3.5 border space-y-2" style={{ backgroundColor: previewTheme.card, borderColor: previewTheme.border }}>
              <div className="font-semibold">10. Match Centre Strip</div>
              <div
                className="rounded-lg p-2 text-white flex items-center justify-between text-[11px] font-mono"
                style={{ background: activeGradient }}
              >
                <span className="font-bold">{activeProfile.code} 2</span>
                <span className="opacity-85">FT</span>
                <span className="font-bold">1 OPP</span>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* F. Multi-Country Colour Comparison Side-by-Side */}
      <section className="unl-glass rounded-2xl border border-sky-400/20 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-sky-600 dark:text-sky-300" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              National Colour Combination Comparison ({comparedProfiles.length} Selected)
            </h2>
          </div>
          <span className="text-xs text-slate-600 dark:text-slate-400">
            Click &ldquo;+ Compare&rdquo; on any card below to compare 2–4 national colour systems side by side
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {comparedProfiles.map((cp) => (
            <div
              key={cp.teamId}
              className="rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024]/90 p-4 space-y-3"
              style={{ borderTopColor: cp.accent, borderTopWidth: '3px' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <NationalFlag code={cp.code} name={cp.name} shape="diamond" size="lg" />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{cp.name}</div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      League {cp.league} · {cp.group}
                    </div>
                  </div>
                </div>
                <MiniKitPreview
                  primary={cp.kitColors.homePrimary}
                  secondary={cp.kitColors.homeSecondary}
                  trim={cp.kitColors.trim}
                  label="Kit"
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono text-center">
                {[
                  { label: 'Primary', hex: cp.primary },
                  { label: 'Secondary', hex: cp.secondary },
                  { label: 'Tertiary', hex: cp.tertiary },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-lg p-1.5 border border-slate-300/60 dark:border-white/15"
                    style={{ backgroundColor: s.hex, color: getAccessibleTextOn(s.hex) }}
                  >
                    <div className="font-bold">{s.label}</div>
                    <div>{s.hex}</div>
                  </div>
                ))}
              </div>

              <div className="h-6 rounded-lg border border-slate-200 dark:border-white/10" style={{ background: cp.gradient }} />
            </div>
          ))}
        </div>
      </section>

      {/* B. Complete 54 National Identity Colour Cards Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            All {filteredProfiles.length} National Identity Palettes
          </h2>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Click card to inspect 10-part preview · Click HEX to copy
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredProfiles.map((profile, idx) => {
            const isSelected = profile.teamId === activeProfile.teamId;
            const isCompared = compareIds.includes(profile.teamId);
            const isApplied = activeThemeTeamId === profile.teamId;

            return (
              <motion.div
                key={profile.teamId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.015, 0.25), duration: 0.2 }}
                onClick={() => setSelectedId(profile.teamId)}
                style={{
                  borderColor: isSelected ? profile.accent : undefined,
                  boxShadow: isSelected
                    ? `0 0 24px ${profile.accent}44`
                    : undefined,
                }}
                className={`group rounded-2xl border bg-white dark:bg-[#0c142e]/90 overflow-hidden transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'ring-2 ring-sky-500/60 dark:ring-sky-400/50'
                    : 'border-slate-200 dark:border-white/12 hover:border-slate-400 dark:hover:border-white/30 hover:-translate-y-0.5'
                }`}
              >
                {/* Top National Gradient Banner */}
                <div className="h-3 w-full" style={{ background: profile.gradient }} />

                <div className="p-4 space-y-3.5 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <NationalFlag
                        code={profile.code}
                        name={profile.name}
                        shape="diamond"
                        size="lg"
                        neonColor={isSelected ? profile.accent : undefined}
                      />
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">{profile.name}</h3>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {profile.code} · League {profile.league} · {profile.group}
                        </div>
                      </div>
                    </div>
                    <LeagueDiamondBadge league={profile.league} showLabel={false} size="sm" />
                  </div>

                  {/* Three Large Swatches */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { role: 'Primary', hex: profile.primary },
                      { role: 'Secondary', hex: profile.secondary },
                      { role: 'Tertiary', hex: profile.tertiary },
                    ].map((swatch) => (
                      <button
                        key={swatch.role}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          copyText(swatch.hex);
                        }}
                        title={`Copy ${swatch.role} HEX ${swatch.hex}`}
                        className="rounded-xl p-2 border border-slate-300/60 dark:border-white/15 text-left transition-transform hover:scale-105 cursor-pointer"
                        style={{
                          backgroundColor: swatch.hex,
                          color: getAccessibleTextOn(swatch.hex),
                        }}
                      >
                        <div className="h-5" />
                        <div className="text-[9px] font-bold uppercase opacity-80">{swatch.role}</div>
                        <div className="text-[10px] font-mono font-bold">
                          {copiedToken === swatch.hex ? 'Copied!' : swatch.hex}
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Gradient Preview + Mini Kit Identity */}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex-1 space-y-1">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Gradient &amp; Flag</div>
                      <div className="h-5 rounded-md border border-slate-200 dark:border-white/10" style={{ background: profile.gradient }} />
                    </div>
                    <MiniKitPreview
                      primary={profile.kitColors.homePrimary}
                      secondary={profile.kitColors.homeSecondary}
                      trim={profile.kitColors.trim}
                      label="Kit"
                    />
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="px-4 py-2.5 bg-slate-50 dark:bg-[#080f24]/80 border-t border-slate-200 dark:border-white/8 flex items-center justify-between gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleCompare(profile.teamId);
                    }}
                    className={`px-2.5 py-1 rounded-md border font-medium cursor-pointer ${
                      isCompared
                        ? 'bg-sky-500/20 border-sky-500 text-sky-900 dark:text-white'
                        : 'border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isCompared ? '✓ Comparing' : '+ Compare'}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(profile.teamId);
                      onApplyTheme(isApplied ? null : profile.teamId);
                    }}
                    className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                      isApplied ? '' : 'bg-slate-200/80 dark:bg-white/10 text-slate-800 dark:text-slate-200 hover:bg-slate-300/80 dark:hover:bg-white/20'
                    }`}
                    style={
                      isApplied
                        ? {
                            backgroundColor: profile.accent,
                            color: getAccessibleTextOn(profile.accent),
                          }
                        : undefined
                    }
                  >
                    {isApplied ? 'Theme Active' : 'Apply Theme'}
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>

        <MosaicRibbonBar heightClass="h-1.5" />
      </section>
    </div>
  );
};
