import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { geoGraticule10, geoOrthographic, geoPath } from 'd3';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import countriesAtlas from 'world-atlas/countries-50m.json';
import {
  Cloud,
  Compass,
  Eye,
  ExternalLink,
  FilterX,
  Globe,
  MapPin,
  Moon,
  Navigation,
  Plane,
  RotateCcw,
  Search,
  Sun,
  Tag,
  Users,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  GroupId,
  GroupStandingRow,
  InternationalStadium,
  LeagueId,
} from '../../types/competition';
import {
  calculateHaversineKm,
  findNearestStadiums,
  projectEuropePoint,
  projectOrthographicPoint,
} from '../../engine/geoUtils';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { getNationalCaptain } from '../../data/nationalCaptains';
import { getCoachNationality } from '../../data/coachNationalities';
import { WorldCupBadge } from './WorldCupBadge';
import {
  createGibraltarFeature,
  getEuropeNaturalEarthData,
  splitUnitedKingdomFeature,
} from '../../data/europeNaturalEarth';
import {
  buildNationalMapEntries,
  clusterNationalMapNodes,
  filterNationalMapEntries,
  NationalMapEntry,
} from '../../data/nationalTeamMap';
import { NationalFlag } from './NationalFlag';
import { PersonPortrait } from './PersonPortrait';
import { NationalHeaderBanner } from './NationalHeaderBanner';
import { LEAGUE_BRAND_META, NationsLeagueLogo } from './NationsBrand';

interface MapProps {
  stadiums: InternationalStadium[];
  selectedStadiumId: string;
  onSelectStadium: (stadiumId: string) => void;
  standings?: Record<GroupId, GroupStandingRow[]>;
  onSelectNation?: (teamId: string) => void;
  hoveredStadiumId?: string | null;
}

const ALL_GROUPS: GroupId[] = [
  'A1', 'A2', 'A3', 'A4',
  'B1', 'B2', 'B3', 'B4',
  'C1', 'C2', 'C3', 'C4',
  'D1', 'D2',
];

interface RegionJump {
  id: string;
  label: string;
  zoom: number;
  lat: number;
  lon: number;
}

const REGION_QUICK_JUMPS: RegionJump[] = [
  { id: 'all', label: 'All Europe', zoom: 1.0, lat: 50, lon: 16 },
  { id: 'uk-benelux', label: 'UK & Benelux', zoom: 2.6, lat: 52.0, lon: 1.5 },
  { id: 'iberia', label: 'Iberia', zoom: 2.5, lat: 40.2, lon: -4.2 },
  { id: 'central-italy', label: 'Central & Italy', zoom: 2.35, lat: 47.2, lon: 12.2 },
  { id: 'nordics', label: 'Nordics', zoom: 2.0, lat: 60.5, lon: 14.5 },
  { id: 'east-caucasus', label: 'East & Caucasus', zoom: 1.85, lat: 44.5, lon: 42.0 },
];

const SEA_LABELS: Array<{ label: string; lat: number; lon: number }> = [
  { label: 'ATLANTIC OCEAN', lat: 48.0, lon: -14.5 },
  { label: 'NORTH SEA', lat: 56.2, lon: 3.2 },
  { label: 'NORWEGIAN SEA', lat: 64.5, lon: 3.0 },
  { label: 'BALTIC SEA', lat: 57.6, lon: 19.2 },
  { label: 'MEDITERRANEAN SEA', lat: 35.8, lon: 17.5 },
  { label: 'BLACK SEA', lat: 43.3, lon: 34.5 },
];

export const EuropeanNationalVenueMap: React.FC<MapProps> = ({
  stadiums,
  selectedStadiumId,
  onSelectStadium,
  standings,
  onSelectNation,
  hoveredStadiumId = null,
}) => {
  const [zoom, setZoom] = useState(1.0);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [activeRegionId, setActiveRegionId] = useState<string>('all');
  const [mapTheme, setMapTheme] = useState<'night' | 'light'>('night');
  const [mapDisplayMode, setMapDisplayMode] = useState<'atlas' | 'broadcast'>('atlas');
  const [revealMode, setRevealMode] = useState<'all' | 'spot'>('all');
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | LeagueId>('ALL');
  const [groupFilter, setGroupFilter] = useState<'ALL' | GroupId>('ALL');
  const [countryQuery, setCountryQuery] = useState('');
  const [coachQuery, setCoachQuery] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('esp');
  const [hoveredTeamId, setHoveredTeamId] = useState<string | null>(null);
  const [hoveredCountryKey, setHoveredCountryKey] = useState<string | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [showWeatherLayer, setShowWeatherLayer] = useState(false);
  const [showFlightArc, setShowFlightArc] = useState(true);
  const [destinationStadiumId, setDestinationStadiumId] = useState<string>('munich-arena');
  const [isDragging, setIsDragging] = useState(false);
  const dragOrigin = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const allEntries = useMemo(() => buildNationalMapEntries(), []);
  const europeGeo = useMemo(() => getEuropeNaturalEarthData(), []);
  const seaLabelPositions = useMemo(
    () => SEA_LABELS.map((s) => ({ ...s, ...projectEuropePoint(s.lat, s.lon) })),
    []
  );

  const standingByTeamId = useMemo(() => {
    const map = new Map<string, GroupStandingRow>();
    if (!standings) return map;
    for (const rows of Object.values(standings)) {
      for (const row of rows) {
        map.set(row.team.id, row);
      }
    }
    return map;
  }, [standings]);

  const filteredEntries = useMemo(
    () =>
      filterNationalMapEntries(allEntries, {
        league: leagueFilter,
        group: groupFilter,
        countryQuery,
        coachQuery,
      }),
    [allEntries, leagueFilter, groupFilter, countryQuery, coachQuery]
  );

  const clusters = useMemo(
    () => clusterNationalMapNodes(filteredEntries, zoom, 34),
    [filteredEntries, zoom]
  );

  const activeEntry: NationalMapEntry =
    allEntries.find((e) => e.team.id === selectedTeamId) ??
    filteredEntries[0] ??
    allEntries[0];

  const activeStadium =
    stadiums.find((s) => s.teamId === activeEntry.team.id) ??
    stadiums.find((s) => s.id === selectedStadiumId) ??
    stadiums[0];
  const destinationStadium =
    stadiums.find((s) => s.id === destinationStadiumId) ??
    stadiums.find((s) => s.id !== activeStadium?.id) ??
    stadiums[0];
  const nearest = activeStadium ? findNearestStadiums(activeStadium, stadiums, 3) : [];
  const activeStanding = standingByTeamId.get(activeEntry.team.id);

  const stadiumByTeamId = useMemo(
    () => new Map(stadiums.map((s) => [s.teamId, s])),
    [stadiums]
  );

  const hoveredGalleryStadium = hoveredStadiumId
    ? stadiums.find((s) => s.id === hoveredStadiumId)
    : undefined;

  const charterFlight = useMemo(() => {
    if (!activeStadium || !destinationStadium || activeStadium.id === destinationStadium.id) {
      return null;
    }
    const distanceKm = calculateHaversineKm(
      activeStadium.lat,
      activeStadium.lon,
      destinationStadium.lat,
      destinationStadium.lon
    );
    const totalMinutes = Math.round((distanceKm / 780) * 60 + 25);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    const fromPt = projectEuropePoint(activeStadium.lat, activeStadium.lon);
    const toPt = projectEuropePoint(destinationStadium.lat, destinationStadium.lon);
    const midX = (fromPt.x + toPt.x) / 2;
    const midY = (fromPt.y + toPt.y) / 2 - Math.min(75, Math.hypot(toPt.x - fromPt.x, toPt.y - fromPt.y) * 0.25);

    return {
      distanceKm,
      durationLabel: hours > 0 ? `${hours}h ${mins}m` : `${mins}m`,
      fromPt,
      toPt,
      pathD: `M ${fromPt.x.toFixed(1)} ${fromPt.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${toPt.x.toFixed(1)} ${toPt.y.toFixed(1)}`,
    };
  }, [activeStadium, destinationStadium]);

  const flyToStadium = (stId: string) => {
    const st = stadiums.find((s) => s.id === stId);
    if (!st) return;
    onSelectStadium(st.id);
    setSelectedTeamId(st.teamId);
    const pt = projectEuropePoint(st.lat, st.lon);
    setZoom(2.25);
    setPanX(Math.max(-320, Math.min(320, 360 - pt.x)));
    setPanY(Math.max(-220, Math.min(220, 230 - pt.y)));
  };

  const handleSelectEntry = (entry: NationalMapEntry) => {
    setSelectedTeamId(entry.team.id);
    const matchingStadium = stadiums.find((s) => s.teamId === entry.team.id);
    if (matchingStadium) {
      onSelectStadium(matchingStadium.id);
    }
  };

  const hasActiveFilters =
    leagueFilter !== 'ALL' ||
    groupFilter !== 'ALL' ||
    countryQuery.trim().length > 0 ||
    coachQuery.trim().length > 0;

  // Preserves active filters and selected nation inspection dossier
  const handleResetZoom = () => {
    setZoom(1.0);
    setPanX(0);
    setPanY(0);
    setActiveRegionId('all');
  };

  const handleClearFilters = () => {
    setLeagueFilter('ALL');
    setGroupFilter('ALL');
    setCountryQuery('');
    setCoachQuery('');
  };

  const handleRegionJump = (region: RegionJump) => {
    setActiveRegionId(region.id);
    setZoom(region.zoom);
    if (region.id === 'all') {
      setPanX(0);
      setPanY(0);
      return;
    }
    const pt = projectEuropePoint(region.lat, region.lon);
    setPanX(Math.max(-320, Math.min(320, 360 - pt.x)));
    setPanY(Math.max(-220, Math.min(220, 230 - pt.y)));
  };

  const handleCountryClick = (teamIds: string[]) => {
    if (teamIds.length === 0) return;
    // If UK is clicked again, cycle Home Nations; otherwise pick first
    const idx = teamIds.indexOf(activeEntry.team.id);
    const targetId = idx >= 0 ? teamIds[(idx + 1) % teamIds.length] : teamIds[0];
    const targetEntry = allEntries.find((e) => e.team.id === targetId);
    if (targetEntry) handleSelectEntry(targetEntry);
  };

  const handleClusterClick = (clusterX: number, clusterY: number) => {
    const targetZoom = Math.min(3.6, Math.max(1.95, Number((zoom + 0.65).toFixed(2))));
    setZoom(targetZoom);
    setPanX(360 - clusterX);
    setPanY(230 - clusterY);
  };

  const handleMapDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * 720;
    const relY = ((e.clientY - rect.top) / rect.height) * 460;
    const nextZoom = zoom >= 3.3 ? 1.25 : Math.min(3.6, Number((zoom + 0.6).toFixed(2)));
    setZoom(nextZoom);
    if (nextZoom === 1.25) {
      setPanX(0);
      setPanY(0);
    } else {
      setPanX(Math.max(-320, Math.min(320, 360 - relX)));
      setPanY(Math.max(-220, Math.min(220, 230 - relY)));
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragOrigin.current = { x: e.clientX, y: e.clientY, panX, panY };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOrigin.current) return;
    const dx = (e.clientX - dragOrigin.current.x) / zoom;
    const dy = (e.clientY - dragOrigin.current.y) / zoom;
    setPanX(Math.max(-320, Math.min(320, dragOrigin.current.panX + dx)));
    setPanY(Math.max(-220, Math.min(220, dragOrigin.current.panY + dy)));
  };

  const onPointerUp = () => {
    setIsDragging(false);
    dragOrigin.current = null;
  };

  const scaleKmLabel = zoom >= 3.2 ? '100 km' : zoom >= 2.0 ? '250 km' : '500 km';
  const scaleBarWidthPx = zoom >= 3.2 ? 38 : zoom >= 2.0 ? 46 : 56;

  return (
    <div className="unl-glass rounded-2xl border border-sky-400/20 p-5 space-y-4">
      {/* Header + Fly-To Selector + Mode & Theme Toggles */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            European Venue Geo-Atlas (Natural Earth 50m · All 54 Associations)
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Conic conformal coastlines, clickable national territories, charter flight arcs &amp; precision zoom (90%–360%)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-[#0d142c] border border-slate-200 dark:border-white/15 rounded-lg px-2 py-1">
            <Navigation className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300 shrink-0" />
            <select
              aria-label="Fly to UEFA stadium"
              value={activeStadium?.id ?? ''}
              onChange={(e) => flyToStadium(e.target.value)}
              className="bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none max-w-[170px]"
            >
              {stadiums.map((st) => (
                <option key={st.id} value={st.id} className="bg-white dark:bg-[#0b132b] text-slate-900 dark:text-white">
                  Fly to: {st.name} ({st.teamCode})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setRevealMode((m) => (m === 'all' ? 'spot' : 'all'))}
            className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
              revealMode === 'spot'
                ? 'bg-amber-500/20 border-amber-500 text-amber-800 dark:text-amber-200'
                : 'bg-slate-100 dark:bg-[#0d142c] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{revealMode === 'all' ? 'All 54 Map' : 'Spot → Reveal'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMapTheme((t) => (t === 'night' ? 'light' : 'night'))}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer bg-slate-100 dark:bg-[#0d142c] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200"
          >
            {mapTheme === 'night' ? <Sun className="w-3.5 h-3.5 text-amber-500" /> : <Moon className="w-3.5 h-3.5 text-sky-600" />}
            <span>{mapTheme === 'night' ? 'Night Radar' : 'Atlas Light'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
              showLabels
                ? 'unl-active-tab text-white border-sky-400'
                : 'bg-slate-100 dark:bg-[#0d142c] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Labels</span>
          </button>

          <button
            type="button"
            data-testid="map-broadcast-focus-btn"
            onClick={() => setMapDisplayMode((m) => (m === 'atlas' ? 'broadcast' : 'atlas'))}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
              mapDisplayMode === 'broadcast'
                ? 'unl-active-tab text-white border-sky-400 shadow-sm'
                : 'bg-slate-100 dark:bg-[#0d142c] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:border-sky-400'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{mapDisplayMode === 'broadcast' ? 'Interactive Geo-Atlas' : 'Country Focus Map'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowWeatherLayer((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
              showWeatherLayer
                ? 'bg-sky-500/20 border-sky-500 text-sky-900 dark:text-sky-100'
                : 'bg-slate-100 dark:bg-[#0d142c] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>Weather</span>
          </button>
        </div>
      </div>

      {/* Region Quick-Jumps + Precision 90%–360% Zoom Bar & Reset Zoom */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-100/80 dark:bg-[#0b1228] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-1">
          {REGION_QUICK_JUMPS.map((region) => {
            const isRegionActive = activeRegionId === region.id;
            return (
              <button
                key={region.id}
                type="button"
                onClick={() => handleRegionJump(region)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  isRegionActive
                    ? 'unl-active-tab text-white'
                    : 'bg-white dark:bg-[#121b3a] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {region.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-label="Zoom out European map"
            onClick={() => setZoom((z) => Math.max(0.9, Number((z - 0.25).toFixed(2))))}
            className="p-1.5 rounded-lg bg-white dark:bg-[#121b3a] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <input
            type="range"
            aria-label="Map zoom slider (90% to 360%)"
            min={0.9}
            max={3.6}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-24 sm:w-28 accent-sky-500 cursor-pointer"
          />

          <button
            type="button"
            aria-label="Zoom in European map"
            onClick={() => setZoom((z) => Math.min(3.6, Number((z + 0.25).toFixed(2))))}
            className="p-1.5 rounded-lg bg-white dark:bg-[#121b3a] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          {([3.4, 3.5, 3.6] as const).map((presetZoom) => (
            <button
              key={presetZoom}
              type="button"
              onClick={() => setZoom(presetZoom)}
              className={`px-2 py-1 rounded-md font-mono text-[10px] font-bold border cursor-pointer ${
                Math.abs(zoom - presetZoom) < 0.03
                  ? 'bg-sky-600 text-white border-sky-400'
                  : 'bg-white dark:bg-[#121b3a] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
              }`}
            >
              {Math.round(presetZoom * 100)}%
            </button>
          ))}

          <span className="px-2 py-1 rounded-md bg-white dark:bg-[#121b3a] border border-slate-200 dark:border-white/10 text-[11px] font-mono text-sky-700 dark:text-sky-300 tabular-nums">
            {Math.round(zoom * 100)}% · {filteredEntries.length}/54
          </span>

          <button
            type="button"
            onClick={handleResetZoom}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#121b3a] border border-slate-300 dark:border-white/15 text-[11px] font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Zoom</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/35 text-[11px] font-semibold text-rose-700 dark:text-rose-200 cursor-pointer"
            >
              <FilterX className="w-3 h-3" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 bg-slate-100 dark:bg-[#0b1228] border border-slate-200 dark:border-white/10 rounded-xl p-3">
        <div className="md:col-span-4 flex flex-wrap items-center gap-1">
          {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => {
            const active = leagueFilter === lg;
            const meta = lg === 'ALL' ? null : LEAGUE_BRAND_META[lg];
            return (
              <button
                key={lg}
                type="button"
                onClick={() => setLeagueFilter(lg)}
                style={active && meta ? { backgroundColor: meta.color } : undefined}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'unl-active-tab text-white'
                    : 'bg-white dark:bg-[#121b3a] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-white/10'
                }`}
              >
                {lg === 'ALL' ? 'All 54' : `League ${lg}`}
              </button>
            );
          })}
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Filter map by Nations League group"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value as 'ALL' | GroupId)}
            className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121b3a] border border-slate-200 dark:border-white/12 text-xs text-slate-900 dark:text-white"
          >
            <option value="ALL">All 14 Groups</option>
            {ALL_GROUPS.map((g) => (
              <option key={g} value={g}>
                Group {g}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 flex items-center">
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={countryQuery}
              onChange={(e) => setCountryQuery(e.target.value)}
              placeholder="Search country or city..."
              aria-label="Search country on European map"
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121b3a] border border-slate-200 dark:border-white/12 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
            />
          </div>
        </div>

        <div className="md:col-span-3 flex items-center">
          <div className="relative w-full">
            <Users className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={coachQuery}
              onChange={(e) => setCoachQuery(e.target.value)}
              placeholder="Search head coach..."
              aria-label="Search head coach on European map"
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121b3a] border border-slate-200 dark:border-white/12 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
            />
          </div>
        </div>
      </div>

      {/* Broadcast Country Focus Map Representation (Single-Nation Highlight + Red Host City Dot + Diamond Flag) */}
      {mapDisplayMode === 'broadcast' && (() => {
        const focusPt = projectEuropePoint(activeEntry.lat, activeEntry.lon);
        const focusCountry = europeGeo.countries.find((c) => c.teamIds.includes(activeEntry.team.id));
        const focusDim = focusCountry?.maxDim ?? 24;
        const focusScale =
          focusDim < 3.5 ? 5.5 : focusDim < 9 ? 4.5 : focusDim < 16 ? 3.5 : 2.75;
        const viewW = 720 / focusScale;
        const viewH = 460 / focusScale;
        const vbX = Math.max(0, Math.min(720 - viewW, focusPt.x - viewW / 2));
        const vbY = Math.max(0, Math.min(460 - viewH, focusPt.y - viewH / 2));
        const scaleRatio = 2.75 / focusScale;
        const isMicrostate = focusDim < 5;
        const isSmallTerritory = focusDim < 14;
        const dotR = isMicrostate
          ? Math.max(0.85, 2.2 * scaleRatio)
          : Math.max(1.4, 3.5 * scaleRatio);
        const labelFontSize = Math.max(2.3, 5.4 * scaleRatio);
        const labelOffsetX = -(dotR + 1.8 * scaleRatio);
        const insetCx = focusCountry?.centroid[0] ?? focusPt.x;
        const insetCy = focusCountry?.centroid[1] ?? focusPt.y;
        const insetPad = Math.max(2.8, focusDim * 1.15);
        const insetSize = insetPad * 2;
        const insetVbX = insetCx - insetPad;
        const insetVbY = insetCy - insetPad;
        const insetMagnification = Math.max(4, Math.round(viewW / insetSize));

        return (
          <div
            data-testid="broadcast-country-focus-map"
            className="rounded-2xl border border-sky-400/30 bg-[#111938] text-white overflow-hidden shadow-2xl p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-sky-300">
                  UEFA BROADCAST HOST COUNTRY REPRESENTATION
                </div>
                <div className="font-display text-xl font-black uppercase tracking-wider">
                  {activeEntry.team.name} · {activeEntry.city.toUpperCase()}
                </div>
              </div>
              <select
                aria-label="Choose nation for Country Focus Map"
                value={activeEntry.team.id}
                onChange={(e) => {
                  const found = allEntries.find((item) => item.team.id === e.target.value);
                  if (found) handleSelectEntry(found);
                }}
                className="bg-[#0a1026] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
              >
                {allEntries.map((entry) => (
                  <option key={entry.team.id} value={entry.team.id}>
                    {entry.team.name} ({entry.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="relative rounded-xl overflow-hidden border border-white/15 bg-[#121c3f] h-[340px] sm:h-[420px]">
              <svg
                viewBox={`${vbX.toFixed(1)} ${vbY.toFixed(1)} ${viewW.toFixed(1)} ${viewH.toFixed(1)}`}
                className="w-full h-full block"
                role="img"
                aria-label={`${activeEntry.team.name} broadcast country focus map`}
              >
                <rect x={vbX} y={vbY} width={viewW} height={viewH} fill="#141e44" />
                {europeGeo.countries.map((country) => {
                  const isFocus = country.teamIds.includes(activeEntry.team.id);
                  return (
                    <path
                      key={country.key}
                      d={country.pathD}
                      fill={isFocus ? '#cbd5e1' : 'transparent'}
                      stroke={isFocus ? '#ffffff' : 'rgba(255,255,255,0.42)'}
                      strokeWidth={(isFocus ? 0.65 : 0.35) * scaleRatio}
                      className={country.isUefaMember ? 'cursor-pointer transition-colors duration-150 hover:fill-white/15' : ''}
                      onClick={() => {
                        if (country.isUefaMember) handleCountryClick(country.teamIds);
                      }}
                    >
                      <title>{country.name}</title>
                    </path>
                  );
                })}
                <path
                  d={europeGeo.sharedBordersPathD}
                  fill="none"
                  stroke="rgba(255,255,255,0.38)"
                  strokeWidth={0.32 * scaleRatio}
                  pointerEvents="none"
                />
                {isMicrostate && (
                  <circle
                    cx={insetCx}
                    cy={insetCy}
                    r={6.5 * scaleRatio}
                    fill="rgba(56,189,248,0.14)"
                    stroke="#38BDF8"
                    strokeWidth={0.75 * scaleRatio}
                    strokeDasharray={`${1.6 * scaleRatio} ${1.2 * scaleRatio}`}
                    pointerEvents="none"
                  />
                )}
                {/* Glowing Red City Dot & Uppercase City Label */}
                <g transform={`translate(${focusPt.x}, ${focusPt.y})`}>
                  <circle
                    cx="0"
                    cy="0"
                    r={dotR}
                    fill="#E52B2B"
                    stroke="#0f172a"
                    strokeWidth={Math.max(0.35, 0.85 * scaleRatio)}
                  />
                  <text
                    x={labelOffsetX}
                    y={labelFontSize * 0.3}
                    textAnchor="end"
                    fill="#FFFFFF"
                    fontSize={labelFontSize}
                    fontWeight="800"
                    fontFamily="sans-serif"
                    style={{
                      paintOrder: 'stroke',
                      stroke: '#0b132b',
                      strokeWidth: `${Math.max(0.45, 1.15 * scaleRatio)}px`,
                    }}
                  >
                    {activeEntry.city.toUpperCase()}
                  </text>
                </g>
              </svg>

              {/* Top-Left UEFA Nations League Brand Badge */}
              <div className="absolute top-3 left-3 bg-[#0c132d]/85 backdrop-blur-sm border border-white/15 rounded-xl px-3 py-2">
                <NationsLeagueLogo compact inverted />
              </div>

              {/* Top-Right Broadcast Microstate Zoom Detail Inset for Small Countries */}
              {isSmallTerritory && focusCountry && (
                <div
                  data-testid="microstate-detail-inset"
                  className="absolute top-3 right-3 w-[124px] sm:w-[146px] rounded-xl overflow-hidden border border-sky-400/50 bg-[#0b132b]/95 shadow-[0_12px_30px_rgba(0,0,0,0.65)] backdrop-blur-md"
                >
                  <div className="flex items-center justify-between px-2 py-1 bg-[#13204a] border-b border-white/10 text-[9px] font-mono uppercase tracking-wider text-sky-300">
                    <span className="truncate font-bold text-white">{activeEntry.team.code} DETAIL</span>
                    <span>{insetMagnification}×</span>
                  </div>
                  <div className="aspect-square w-full bg-[#141e44]">
                    <svg
                      viewBox={`${insetVbX.toFixed(2)} ${insetVbY.toFixed(2)} ${insetSize.toFixed(2)} ${insetSize.toFixed(2)}`}
                      className="w-full h-full block"
                      role="img"
                      aria-label={`${activeEntry.team.name} magnified territory inset`}
                    >
                      <rect x={insetVbX} y={insetVbY} width={insetSize} height={insetSize} fill="#141e44" />
                      {europeGeo.countries.map((country) => {
                        const isFocus = country.teamIds.includes(activeEntry.team.id);
                        return (
                          <path
                            key={`inset-${country.key}`}
                            d={country.pathD}
                            fill={isFocus ? '#cbd5e1' : 'rgba(255,255,255,0.05)'}
                            stroke={isFocus ? '#ffffff' : 'rgba(255,255,255,0.38)'}
                            strokeWidth={insetSize * (isFocus ? 0.018 : 0.008)}
                          />
                        );
                      })}
                      <path
                        d={europeGeo.sharedBordersPathD}
                        fill="none"
                        stroke="rgba(255,255,255,0.35)"
                        strokeWidth={insetSize * 0.008}
                      />
                      <circle
                        cx={focusPt.x}
                        cy={focusPt.y}
                        r={insetSize * 0.036}
                        fill="#E52B2B"
                        stroke="#0f172a"
                        strokeWidth={insetSize * 0.012}
                      />
                    </svg>
                  </div>
                </div>
              )}

              {/* Positioned Nation Diamond Flag */}
              <div className="absolute bottom-5 left-6 sm:left-10 drop-shadow-[0_10px_25px_rgba(0,0,0,0.65)]">
                <NationalFlag code={activeEntry.team.code} name={activeEntry.team.name} shape="diamond" size="xl" />
              </div>

              {/* Bottom-Right Venue Dossier Strip */}
              <div className="absolute bottom-3 right-3 bg-[#091026]/90 backdrop-blur-md border border-white/15 rounded-xl px-3.5 py-2 text-right">
                <div className="font-display text-xs font-black uppercase tracking-wider text-white">
                  {activeEntry.homeVenueName}
                </div>
                <div className="text-[10px] font-mono text-sky-300">
                  {Math.abs(activeEntry.lat).toFixed(2)}°{activeEntry.lat >= 0 ? 'N' : 'S'} ·{' '}
                  {Math.abs(activeEntry.lon).toFixed(2)}°{activeEntry.lon >= 0 ? 'E' : 'W'} · Group{' '}
                  {activeEntry.team.group}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Main Split: Midnight Navy Interactive Map Canvas + Detailed Nation Dossier Card */}
      <div className={`grid grid-cols-1 xl:grid-cols-12 gap-5 items-start ${mapDisplayMode === 'broadcast' ? 'hidden' : ''}`}>
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          onDoubleClick={handleMapDoubleClick}
          className={`xl:col-span-8 relative rounded-2xl border overflow-hidden h-[460px] sm:h-[540px] select-none transition-colors ${
            mapTheme === 'night'
              ? 'border-sky-400/20 bg-[#080f24]'
              : 'border-slate-300 bg-[#dbeafe]'
          } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        >
          {/* Transformed Continental Layer */}
          <div
            className="absolute inset-0 origin-center transition-transform duration-200 ease-out"
            style={{
              transform: `scale(${zoom}) translate(${panX}px, ${panY}px)`,
            }}
          >
            {/* Natural Earth 50m Conic Conformal SVG Map */}
            <svg
              viewBox="0 0 720 460"
              preserveAspectRatio="none"
              className="w-full h-full block"
              role="img"
              aria-label="European Natural Earth 50m geographical map"
            >
              <defs>
                <radialGradient id="euroNavySea" cx="45%" cy="45%" r="72%">
                  <stop offset="0%" stopColor="#12214b" />
                  <stop offset="100%" stopColor="#070d20" />
                </radialGradient>
                <radialGradient id="euroAtlasSea" cx="45%" cy="45%" r="72%">
                  <stop offset="0%" stopColor="#e0f2fe" />
                  <stop offset="100%" stopColor="#bae6fd" />
                </radialGradient>
                <filter id="euroShelfGlow" x="-8%" y="-8%" width="116%" height="116%">
                  <feDropShadow
                    dx="0"
                    dy="0"
                    stdDeviation="3.2"
                    floodColor={mapTheme === 'night' ? '#38bdf8' : '#0284c7'}
                    floodOpacity={mapTheme === 'night' ? '0.22' : '0.18'}
                  />
                </filter>
              </defs>

              <rect
                width="720"
                height="460"
                fill={mapTheme === 'night' ? 'url(#euroNavySea)' : 'url(#euroAtlasSea)'}
              />

              {/* Curved Latitude / Longitude Graticule */}
              <path
                d={europeGeo.graticulePathD}
                fill="none"
                stroke={mapTheme === 'night' ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.09)'}
                strokeWidth={0.75 / Math.sqrt(zoom)}
              />

              {/* Bathymetric Shelf Glow + Interactive 50m Country Territories */}
              <g filter="url(#euroShelfGlow)">
                {europeGeo.countries.map((country) => {
                  const isCountrySelected = country.teamIds.includes(activeEntry.team.id);
                  const isCountryHovered =
                    hoveredCountryKey === country.key ||
                    (hoveredTeamId !== null && country.teamIds.includes(hoveredTeamId));
                  const isMicrostate = country.isUefaMember && country.maxDim < 9;
                  const baseFill = !country.isUefaMember
                    ? mapTheme === 'night'
                      ? '#0f1834'
                      : '#cbd5e1'
                    : isCountrySelected
                    ? activeEntry.primaryColor
                    : isCountryHovered
                    ? mapTheme === 'night'
                      ? '#253a75'
                      : '#93c5fd'
                    : isMicrostate
                    ? mapTheme === 'night'
                      ? '#2a4180'
                      : '#dbeafe'
                    : mapTheme === 'night'
                    ? '#1b2b58'
                    : '#f1f5f9';

                  return (
                    <g key={country.key}>
                      <path
                        d={country.pathD}
                        fill={baseFill}
                        fillOpacity={isCountrySelected ? 0.72 : 1}
                        stroke={
                          isCountrySelected
                            ? activeEntry.accentColor
                            : isMicrostate
                            ? mapTheme === 'night'
                              ? 'rgba(125,211,252,0.7)'
                              : 'rgba(2,132,199,0.75)'
                            : mapTheme === 'night'
                            ? 'rgba(148,163,184,0.22)'
                            : 'rgba(100,116,139,0.4)'
                        }
                        strokeWidth={(isCountrySelected ? 1.5 : isMicrostate ? 1.05 : 0.65) / Math.sqrt(zoom)}
                        className={country.isUefaMember ? 'cursor-pointer transition-colors duration-150' : ''}
                        onMouseEnter={() => country.isUefaMember && setHoveredCountryKey(country.key)}
                        onMouseLeave={() => setHoveredCountryKey(null)}
                        onClick={(e) => {
                          if (!country.isUefaMember) return;
                          e.stopPropagation();
                          handleCountryClick(country.teamIds);
                        }}
                      >
                        <title>{country.name}</title>
                      </path>
                      {isMicrostate && (
                        <g
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredCountryKey(country.key)}
                          onMouseLeave={() => setHoveredCountryKey(null)}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCountryClick(country.teamIds);
                          }}
                        >
                          <title>{country.name}</title>
                          <circle
                            cx={country.centroid[0]}
                            cy={country.centroid[1]}
                            r={(isCountrySelected || isCountryHovered ? 6.5 : 4.2) / Math.sqrt(zoom)}
                            fill={
                              isCountrySelected
                                ? `${activeEntry.accentColor}38`
                                : isCountryHovered
                                ? 'rgba(56,189,248,0.28)'
                                : 'rgba(56,189,248,0.14)'
                            }
                            stroke={isCountrySelected ? activeEntry.accentColor : 'rgba(125,211,252,0.75)'}
                            strokeWidth={(isCountrySelected ? 1.25 : 0.75) / Math.sqrt(zoom)}
                          />
                          <circle
                            cx={country.centroid[0]}
                            cy={country.centroid[1]}
                            r={1.4 / Math.sqrt(zoom)}
                            fill={isCountrySelected ? '#ffffff' : '#38bdf8'}
                          />
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>

              {/* Topological Shared Country Borders */}
              <path
                d={europeGeo.sharedBordersPathD}
                fill="none"
                stroke={mapTheme === 'night' ? 'rgba(148,163,184,0.32)' : 'rgba(51,65,85,0.42)'}
                strokeWidth={0.6 / Math.sqrt(zoom)}
                pointerEvents="none"
              />

              {/* Sea & Ocean Labels */}
              {seaLabelPositions.map((sea) => (
                <text
                  key={sea.label}
                  x={sea.x}
                  y={sea.y}
                  textAnchor="middle"
                  fontSize={7.2 / Math.sqrt(zoom)}
                  fontFamily="JetBrains Mono, monospace"
                  letterSpacing="1.6"
                  fill={mapTheme === 'night' ? 'rgba(125,211,252,0.42)' : 'rgba(3,105,161,0.55)'}
                  pointerEvents="none"
                >
                  {sea.label}
                </text>
              ))}

              {/* Curved Charter Flight Route Arc */}
              {showFlightArc && charterFlight && (
                <g>
                  <path
                    d={charterFlight.pathD}
                    fill="none"
                    stroke="rgba(245, 184, 0, 0.28)"
                    strokeWidth={3.5 / zoom}
                  />
                  <path
                    d={charterFlight.pathD}
                    fill="none"
                    stroke="#F5B800"
                    strokeWidth={1.8 / zoom}
                    strokeDasharray="5 4"
                  />
                  <circle
                    cx={charterFlight.toPt.x}
                    cy={charterFlight.toPt.y}
                    r={5 / zoom}
                    fill="#F5B800"
                    stroke="#080f24"
                    strokeWidth={1.5 / zoom}
                  />
                </g>
              )}
            </svg>

            {/* Interactive 54 Country Markers + Clusters */}
            {clusters.map((cluster) => {
              const leftPct = (cluster.x / 720) * 100;
              const topPct = (cluster.y / 460) * 100;

              if (cluster.entries.length > 1) {
                const lead = cluster.entries[0];
                const clusterHasHovered = Boolean(
                  hoveredGalleryStadium &&
                    cluster.entries.some((item) => item.team.id === hoveredGalleryStadium.teamId)
                );
                return (
                  <button
                    key={cluster.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClusterClick(cluster.x, cluster.y);
                    }}
                    title={`Cluster of ${cluster.entries.length} nations (${cluster.entries.map((c) => c.team.name).join(', ')}). Click to zoom in.`}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      transform: `translate(-50%, -50%) scale(${1 / zoom})`,
                      borderColor: clusterHasHovered ? '#38BDF8' : lead.accentColor,
                    }}
                    className={`absolute inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#0d1636]/95 border-2 shadow-[0_6px_18px_rgba(0,0,0,0.65)] hover:scale-110 transition-transform cursor-pointer ${
                      clusterHasHovered ? 'z-40' : 'z-20'
                    }`}
                  >
                    <AnimatePresence>
                      {clusterHasHovered && (
                        <>
                          <motion.span
                            key="cluster-pulse-outer"
                            aria-hidden="true"
                            initial={{ scale: 1, opacity: 0.7 }}
                            animate={
                              prefersReducedMotion
                                ? { scale: 1.15, opacity: 0.75 }
                                : { scale: [1, 1.9, 1], opacity: [0.85, 0, 0.85] }
                            }
                            exit={{ scale: 1, opacity: 0 }}
                            transition={
                              prefersReducedMotion
                                ? { duration: 0.15 }
                                : { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
                            }
                            className="absolute inset-0 rounded-full border-2 border-sky-400 pointer-events-none"
                          />
                          <motion.span
                            key="cluster-pulse-inner"
                            aria-hidden="true"
                            initial={{ scale: 1, opacity: 0.5 }}
                            animate={
                              prefersReducedMotion
                                ? { scale: 1.08, opacity: 0.85 }
                                : { scale: [1, 1.32, 1], opacity: [0.95, 0.35, 0.95] }
                            }
                            exit={{ scale: 1, opacity: 0 }}
                            transition={
                              prefersReducedMotion
                                ? { duration: 0.15 }
                                : { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
                            }
                            className="absolute inset-0 rounded-full bg-sky-400/25 border border-sky-300 pointer-events-none"
                          />
                        </>
                      )}
                    </AnimatePresence>
                    <div className="flex -space-x-1.5">
                      {cluster.entries.slice(0, 3).map((item) => (
                        <NationalFlag key={item.team.id} code={item.team.code} shape="diamond" size="xs" />
                      ))}
                    </div>
                    <span className="font-mono text-[10px] font-bold text-white">
                      +{cluster.entries.length}
                    </span>
                  </button>
                );
              }

              const entry = cluster.entries[0];
              const isSelected = entry.team.id === activeEntry.team.id;
              const isHovered = hoveredTeamId === entry.team.id;
              const isGalleryPulsed = hoveredGalleryStadium?.teamId === entry.team.id;
              const leagueMeta = LEAGUE_BRAND_META[entry.team.league];
              const venue = stadiumByTeamId.get(entry.team.id);
              const spotHidden = revealMode === 'spot' && !isSelected && !isHovered && !isGalleryPulsed;
              const revealLabel = !spotHidden && (showLabels || zoom >= 2.0 || isSelected || isHovered || isGalleryPulsed);

              if (spotHidden) {
                return (
                  <button
                    key={entry.team.id}
                    type="button"
                    data-testid={`map-marker-${entry.team.id}`}
                    aria-label={`Reveal ${entry.team.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectEntry(entry);
                    }}
                    onMouseEnter={() => setHoveredTeamId(entry.team.id)}
                    onMouseLeave={() => setHoveredTeamId(null)}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      transform: `translate(-50%, -50%) scale(${1 / zoom})`,
                      backgroundColor: entry.accentColor,
                    }}
                    className="absolute w-3 h-3 rounded-full border-2 border-white shadow-md z-10 hover:scale-125 transition-transform cursor-pointer"
                  />
                );
              }

              return (
                <button
                  key={entry.team.id}
                  type="button"
                  data-testid={`map-marker-${entry.team.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectEntry(entry);
                  }}
                  onMouseEnter={() => setHoveredTeamId(entry.team.id)}
                  onMouseLeave={() => setHoveredTeamId(null)}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    transform: `translate(-50%, -50%) scale(${(isSelected || isHovered || isGalleryPulsed ? 1.12 : 0.96) / zoom})`,
                    borderColor:
                      isGalleryPulsed
                        ? '#38BDF8'
                        : isSelected || isHovered
                        ? entry.accentColor
                        : 'rgba(255,255,255,0.24)',
                    boxShadow:
                      isGalleryPulsed
                        ? '0 0 24px rgba(56, 189, 248, 0.9), 0 8px 22px rgba(0,0,0,0.8)'
                        : isSelected || isHovered
                        ? `0 0 18px ${entry.accentColor}99, 0 8px 22px rgba(0,0,0,0.75)`
                        : '0 4px 12px rgba(0,0,0,0.6)',
                  }}
                  className={`absolute flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full border backdrop-blur-md transition-all duration-150 cursor-pointer ${
                    isGalleryPulsed
                      ? 'z-40 bg-[#15285a]'
                      : isSelected
                      ? 'z-30 bg-[#13204a]/98'
                      : isHovered
                      ? 'z-30 bg-[#111b3d]/96'
                      : 'z-10 bg-[#0b132b]/90 hover:z-30'
                  }`}
                >
                  <AnimatePresence>
                    {isGalleryPulsed && (
                      <>
                        <motion.span
                          key="marker-pulse-outer"
                          aria-hidden="true"
                          initial={{ scale: 1, opacity: 0.75 }}
                          animate={
                            prefersReducedMotion
                              ? { scale: 1.15, opacity: 0.8 }
                              : { scale: [1, 1.95, 1], opacity: [0.9, 0, 0.9] }
                          }
                          exit={{ scale: 1, opacity: 0 }}
                          transition={
                            prefersReducedMotion
                              ? { duration: 0.15 }
                              : { duration: 1.45, repeat: Infinity, ease: 'easeInOut' }
                          }
                          className="absolute inset-0 rounded-full border-2 border-sky-400 pointer-events-none"
                        />
                        <motion.span
                          key="marker-pulse-inner"
                          aria-hidden="true"
                          initial={{ scale: 1, opacity: 0.55 }}
                          animate={
                            prefersReducedMotion
                              ? { scale: 1.08, opacity: 0.85 }
                              : { scale: [1, 1.32, 1], opacity: [0.95, 0.4, 0.95] }
                          }
                          exit={{ scale: 1, opacity: 0 }}
                          transition={
                            prefersReducedMotion
                              ? { duration: 0.15 }
                              : { duration: 1.45, repeat: Infinity, ease: 'easeInOut' }
                          }
                          className="absolute inset-0 rounded-full bg-sky-400/25 border border-sky-300 pointer-events-none"
                        />
                      </>
                    )}
                  </AnimatePresence>
                  {/* Small Circular Head Coach Portrait */}
                  <PersonPortrait
                    name={entry.team.manager}
                    teamId={entry.team.id}
                    size="xs"
                    shape="circle"
                    neutralPlaceholder
                  />

                  {/* National Flag + Country / Weather Badge */}
                  <div className="flex flex-col items-start text-left leading-tight min-w-0">
                    <div className="flex items-center gap-1">
                      <NationalFlag code={entry.team.code} size="xs" />
                      {revealLabel && (
                        <span className="text-[11px] font-bold text-white whitespace-nowrap">
                          {entry.team.name}
                        </span>
                      )}
                      <span
                        className="px-1 py-[1px] rounded text-[9px] font-display font-bold text-white leading-none"
                        style={{ backgroundColor: leagueMeta.color }}
                      >
                        {entry.team.league}
                      </span>
                      {showWeatherLayer && venue && (
                        <span className="font-mono text-[9px] text-sky-200 pl-0.5">
                          {venue.weatherSim.temperatureC}°C
                        </span>
                      )}
                    </div>
                    {revealLabel && (
                      <span className="text-[9px] text-slate-300 truncate max-w-[105px]">
                        {zoom >= 2.0 ? entry.homeVenueName : entry.team.manager}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Responsive Non-Overlapping Top Telemetry & Dynamic 100km/250km/500km Scale Overlay */}
          <div className="absolute top-3 inset-x-3 z-20 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#080f24]/90 backdrop-blur-md border border-white/15">
              <div className="flex items-center gap-1 text-[10px] font-mono font-bold text-sky-300">
                <Compass className="w-3.5 h-3.5 text-[#F5B800]" />
                <span>N</span>
              </div>
              <div className="h-3 w-px bg-white/15" />
              <div className="space-y-0.5">
                <div className="text-[9px] font-mono text-slate-300 tabular-nums">
                  {scaleKmLabel}
                </div>
                <div
                  className="h-1 bg-sky-300 rounded-full border-x border-white transition-all duration-150"
                  style={{ width: `${scaleBarWidthPx}px` }}
                />
              </div>
            </div>

            <AnimatePresence>
              {hoveredGalleryStadium && (
                <motion.div
                  key={hoveredGalleryStadium.id}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0b1940]/95 backdrop-blur-md border border-sky-400/50 shadow-[0_0_20px_rgba(56,189,248,0.45)]"
                >
                  <NationalFlag code={hoveredGalleryStadium.teamCode} shape="diamond" size="xs" />
                  <div className="text-[11px] leading-tight">
                    <div className="font-semibold text-white">{hoveredGalleryStadium.name}</div>
                    <div className="text-[10px] font-mono text-sky-300">
                      {hoveredGalleryStadium.city}, {hoveredGalleryStadium.country}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Floating Zoom/Double-Click Hint */}
          <div className="absolute bottom-3 left-3 z-20 px-2.5 py-1 rounded-lg bg-[#080f24]/90 border border-white/12 text-[10px] text-slate-300 pointer-events-none">
            Drag to pan · Double-click or slide zoom (90%–360%) ·{' '}
            {zoom >= 1.9 ? 'Individual flags visible' : 'Clustered microstates'}
          </div>
        </div>

        {/* Right Compact Country Information Dossier Card */}
        <aside
          data-testid="map-country-card"
          className="xl:col-span-4 rounded-2xl border overflow-hidden bg-white dark:bg-[#0e1736]"
          style={{
            borderColor: activeEntry.borderColor,
            boxShadow: `0 18px 42px -22px ${activeEntry.accentColor}88`,
          }}
        >
          {/* Country-Coloured Header Banner (Portugal/UEFA style!) */}
          <NationalHeaderBanner
            team={activeEntry.team}
            compact
            subtitleExtra={`Group ${activeEntry.team.group}`}
          />

          <div className="p-4 space-y-4">
            {/* Head Coach & Captain with Portraits */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2.5">
              <div className="rounded-xl bg-slate-50 dark:bg-[#091026] border border-slate-200 dark:border-white/10 p-3 flex items-center gap-3">
                <PersonPortrait
                  name={activeEntry.team.manager}
                  teamId={activeEntry.team.id}
                  roleLabel="HC"
                  size="sm"
                  shape="circle"
                  neutralPlaceholder
                />
                <div className="min-w-0">
                  {(() => {
                    const coachNat = getCoachNationality(activeEntry.team.id, activeEntry.team.code, activeEntry.team.name);
                    return (
                      <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <span>Head Coach</span>
                        <span>·</span>
                        <NationalFlag code={coachNat.code} name={coachNat.country} shape="rect" size="xs" />
                        <span className="font-semibold text-slate-700 dark:text-slate-200">{coachNat.demonym}</span>
                      </div>
                    );
                  })()}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {activeEntry.team.manager}
                    </span>
                    <WorldCupBadge person={activeEntry.team.manager} variant="inline" />
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Since {activeEntry.team.managerAppointed} · {activeEntry.team.managerWinPct}% win rate
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-[#091026] border border-slate-200 dark:border-white/10 p-3 flex items-center gap-3">
                {(() => {
                  const capRecord = getNationalCaptain(activeEntry.team.id);
                  if (capRecord?.captain) {
                    return (
                      <>
                        <PersonPortrait
                          name={capRecord.captain}
                          teamId={activeEntry.team.id}
                          shirtNumber={capRecord.shirtNumber ?? undefined}
                          isCaptain
                          size="sm"
                          shape="circle"
                          neutralPlaceholder
                        />
                        <div className="min-w-0">
                          <div className="text-[10px] uppercase tracking-wider text-amber-700 dark:text-[#F5B800]">
                            {capRecord.captaincyStatus === 'verified'
                              ? 'Verified Captain'
                              : 'Match Captain (UEFA Report)'}
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {capRecord.captain}
                            </span>
                            <WorldCupBadge person={capRecord.captain} variant="inline" />
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {capRecord.currentClub ?? activeEntry.team.formation} · FIFA #{activeEntry.team.fifaRank}
                          </div>
                        </div>
                      </>
                    );
                  }
                  return (
                    <>
                      <div
                        className="w-11 h-11 rounded-full border-2 bg-slate-200 dark:bg-[#131C3A] shrink-0 flex items-center justify-center"
                        style={{ borderColor: activeEntry.accentColor }}
                      >
                        <NationalFlag code={activeEntry.team.code} shape="diamond" size="sm" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          National Captain
                        </div>
                        <div className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate">
                          Pending confirmation
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Formation {activeEntry.team.formation} · FIFA #{activeEntry.team.fifaRank}
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Home Venue + League/Standings Summary */}
            <div className="rounded-xl bg-slate-50 dark:bg-[#091026] border border-slate-200 dark:border-white/10 p-3.5 space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300 shrink-0" />
                  <span>Home Venue</span>
                </span>
                <span className="font-semibold text-slate-900 dark:text-white text-right">
                  {activeEntry.homeVenueName}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span>City &amp; Coords</span>
                <span className="font-mono text-slate-700 dark:text-slate-200">
                  {activeEntry.city} ({Math.abs(activeEntry.lat).toFixed(1)}°
                  {activeEntry.lat >= 0 ? 'N' : 'S'}, {Math.abs(activeEntry.lon).toFixed(1)}°
                  {activeEntry.lon >= 0 ? 'E' : 'W'})
                </span>
              </div>
              {activeStanding && (
                <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    UNL 2026–27 (Sim Pos #{activeStanding.position})
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {activeStanding.points} pts · {activeStanding.won}W-{activeStanding.drawn}D-{activeStanding.lost}L
                  </span>
                </div>
              )}
            </div>

            {/* Nearest Venues Radar */}
            {nearest.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  <Compass className="w-3.5 h-3.5 text-amber-600 dark:text-[#F5B800]" />
                  <span>Nearest Featured Venues</span>
                </div>
                <div className="space-y-1.5">
                  {nearest.map((n) => (
                    <button
                      key={n.stadium.id}
                      type="button"
                      onClick={() => {
                        const matchEntry = allEntries.find((e) => e.team.id === n.stadium.teamId);
                        if (matchEntry) handleSelectEntry(matchEntry);
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#091026] hover:bg-slate-100 dark:hover:bg-white/[0.06] border border-slate-200 dark:border-transparent text-xs cursor-pointer"
                    >
                      <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200 truncate">
                        <NationalFlag code={n.stadium.teamCode} size="sm" />
                        <span className="truncate">{n.stadium.country} ({n.stadium.city})</span>
                      </span>
                      <span className="font-mono text-amber-700 dark:text-[#F5B800] shrink-0">{n.distanceKm} km</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Charter Flight Planner */}
            <div className="rounded-xl bg-slate-50 dark:bg-[#091026] border border-slate-200 dark:border-white/10 p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700 dark:text-sky-300">
                  <Plane className="w-3.5 h-3.5 text-amber-600 dark:text-[#F5B800]" />
                  <span>Charter Flight Planner</span>
                </span>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showFlightArc}
                    onChange={(e) => setShowFlightArc(e.target.checked)}
                    className="accent-amber-500"
                  />
                  <span>Route Arc</span>
                </label>
              </div>

              <select
                aria-label="Destination UEFA venue for charter flight"
                value={destinationStadium?.id ?? ''}
                onChange={(e) => setDestinationStadiumId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121b3a] border border-slate-200 dark:border-white/12 text-xs text-slate-900 dark:text-white"
              >
                {stadiums.map((st) => (
                  <option key={st.id} value={st.id}>
                    Dest: {st.name} ({st.city}, {st.teamCode})
                  </option>
                ))}
              </select>

              {charterFlight ? (
                <div className="flex items-center justify-between pt-1 font-mono tabular-nums text-[11px]">
                  <span className="text-slate-700 dark:text-slate-300">
                    {activeStadium.teamCode} → {destinationStadium.teamCode}
                  </span>
                  <span className="text-amber-700 dark:text-[#F5B800] font-bold">
                    {charterFlight.distanceKm.toLocaleString()} km · {charterFlight.durationLabel}
                  </span>
                </div>
              ) : (
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Origin and destination are the same host stadium.
                </div>
              )}
            </div>

            {/* Open Full National Team Profile Button */}
            {onSelectNation && (
              <button
                type="button"
                onClick={() => onSelectNation(activeEntry.team.id)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs text-white transition-all hover:brightness-110 cursor-pointer"
                style={{ background: activeEntry.gradient }}
              >
                <span>Open {activeEntry.team.name} National Profile</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export const InternationalEarthGlobe: React.FC<MapProps> = ({
  stadiums,
  selectedStadiumId,
  onSelectStadium,
}) => {
  const [centerLon, setCenterLon] = useState(12);
  const [centerLat, setCenterLat] = useState(48);
  const [globeZoom, setGlobeZoom] = useState(1.0);
  const [autoSpin, setAutoSpin] = useState(false);

  useEffect(() => {
    if (!autoSpin) return;
    const timer = window.setInterval(() => {
      setCenterLon((lon) => (lon + 2) % 360);
    }, 80);
    return () => window.clearInterval(timer);
  }, [autoSpin]);

  const activeStadium =
    stadiums.find((s) => s.id === selectedStadiumId) ?? stadiums[0];

  const globeRadius = 145 * globeZoom;
  const globeLandAndGraticule = useMemo(() => {
    const proj = geoOrthographic()
      .scale(globeRadius)
      .translate([180, 180])
      .rotate([-centerLon, -centerLat])
      .clipAngle(90);
    const pathGen = geoPath(proj);
    const topo = countriesAtlas as unknown as Topology<{
      countries: GeometryCollection;
    }>;
    const rawFc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<Geometry>;
    const expandedFeatures = rawFc.features.flatMap((f) => {
      const id = f.id !== undefined ? String(f.id).padStart(3, '0') : '';
      if (id === '826') {
        const splitUk = splitUnitedKingdomFeature(f);
        if (splitUk) return splitUk.territories.map((t) => t.feature);
      }
      return [f];
    });
    expandedFeatures.push(createGibraltarFeature());
    const fc: FeatureCollection<Geometry> = {
      type: 'FeatureCollection',
      features: expandedFeatures,
    };
    return {
      landPath: pathGen(fc) ?? '',
      gratPath: pathGen(geoGraticule10()) ?? '',
    };
  }, [centerLon, centerLat, globeRadius]);

  return (
    <div className="unl-glass rounded-xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">3D Orthographic Venue Globe</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Natural Earth 50m hemisphere projection · Rotate longitude, zoom 90%–360%, or toggle auto-spin
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCenterLon((l) => l - 15)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#12182D] border border-slate-200 dark:border-white/10 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
          >
            Rotate West
          </button>
          <button
            type="button"
            onClick={() => setCenterLon((l) => l + 15)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#12182D] border border-slate-200 dark:border-white/10 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
          >
            Rotate East
          </button>
          <button
            type="button"
            onClick={() => setAutoSpin((s) => !s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              autoSpin
                ? 'bg-[#2B8CE5] text-white'
                : 'bg-slate-100 dark:bg-[#12182D] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10'
            }`}
          >
            {autoSpin ? 'Stop Auto-Spin' : 'Auto-Spin'}
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoSpin(false);
              setCenterLat(48);
              setCenterLon(12);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#12182D] border border-slate-200 dark:border-white/10 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
          >
            Focus Europe
          </button>

          <div className="flex items-center gap-1 pl-1">
            <button
              type="button"
              aria-label="Zoom out 3D Earth Globe"
              onClick={() => setGlobeZoom((z) => Math.max(0.9, Number((z - 0.25).toFixed(2))))}
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-[#12182D] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              aria-label="3D Earth Globe zoom slider (90% to 360%)"
              min={0.9}
              max={3.6}
              step={0.05}
              value={globeZoom}
              onChange={(e) => setGlobeZoom(Number(e.target.value))}
              className="w-20 accent-sky-500 cursor-pointer"
            />
            <button
              type="button"
              aria-label="Zoom in 3D Earth Globe"
              onClick={() => setGlobeZoom((z) => Math.min(3.6, Number((z + 0.25).toFixed(2))))}
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-[#12182D] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {([3.4, 3.5, 3.6] as const).map((presetZ) => (
              <button
                key={presetZ}
                type="button"
                onClick={() => setGlobeZoom(presetZ)}
                className={`px-1.5 py-1 rounded font-mono text-[10px] font-bold border cursor-pointer ${
                  Math.abs(globeZoom - presetZ) < 0.03
                    ? 'bg-sky-600 text-white border-sky-400'
                    : 'bg-slate-100 dark:bg-[#12182D] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                }`}
              >
                {Math.round(presetZ * 100)}%
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setGlobeZoom(1.0);
                setCenterLat(48);
                setCenterLon(12);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#12182D] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Zoom</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-6 flex justify-center">
          <svg viewBox="0 0 360 360" className="w-full max-w-[330px] h-auto rounded-full overflow-hidden" role="img" aria-label="3D Orthographic Globe">
            <defs>
              <radialGradient id="globeSphere" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#26335E" />
                <stop offset="65%" stopColor="#141C3A" />
                <stop offset="100%" stopColor="#0C1124" />
              </radialGradient>
              <clipPath id="globeSphereClip">
                <circle cx="180" cy="180" r={Math.min(176, globeRadius)} />
              </clipPath>
            </defs>
            <circle cx="180" cy="180" r={Math.min(176, globeRadius)} fill="url(#globeSphere)" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
            <g clipPath="url(#globeSphereClip)">
              <path d={globeLandAndGraticule.gratPath} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.7" />
              <path d={globeLandAndGraticule.landPath} fill="#1f3164" stroke="rgba(148,163,184,0.35)" strokeWidth="0.75" />

              {stadiums.map((st) => {
                const p = projectOrthographicPoint(st.lat, st.lon, centerLat, centerLon, globeRadius, 180, 180);
                if (!p.visible) return null;
                const isSelected = st.id === activeStadium?.id;
                const teamColors = getNationalTeamColors(st.teamId);
                return (
                  <g
                    key={st.id}
                    onClick={() => onSelectStadium(st.id)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle cx={p.x} cy={p.y} r="10.5" fill={`${teamColors.accent}4D`} />
                    )}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isSelected ? 6.5 : 4.2}
                      fill={teamColors.accent}
                      stroke="#FFFFFF"
                      strokeWidth={isSelected ? 1.8 : 1.1}
                    />
                    {isSelected && (
                      <text
                        x={p.x}
                        y={p.y - 10}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {st.teamCode} · {st.city}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        <div className="md:col-span-6 space-y-3 text-xs">
          {activeStadium && (
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#12182D] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900 dark:text-white">{activeStadium.name}</span>
                <NationalFlag code={activeStadium.teamCode} size="md" />
              </div>
              <div className="text-slate-600 dark:text-slate-400">
                {activeStadium.city}, {activeStadium.country} · Capacity{' '}
                <span className="font-mono text-slate-900 dark:text-white">{activeStadium.capacity.toLocaleString()}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-white/10 font-mono tabular-nums">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Simulated Weather</div>
                  <div className="text-slate-900 dark:text-slate-100">{activeStadium.weatherSim.condition} ({activeStadium.weatherSim.temperatureC}°C)</div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Pitch Surface</div>
                  <div className="text-slate-900 dark:text-slate-100">{activeStadium.weatherSim.pitchCondition}</div>
                </div>
              </div>
            </div>
          )}
          <div className="text-slate-600 dark:text-slate-400 leading-relaxed">
            Click any illuminated host marker on the globe or European map to synchronize the stadium dossier, weather conditions, and nearest-3 venue distances.
          </div>
        </div>
      </div>
    </div>
  );
};
