import React, { useEffect, useState } from 'react';
import { ChevronRight, ShieldCheck, Sparkles, X } from 'lucide-react';
import { NationalTeam } from '../../types/competition';
import { NationalCaptain } from '../../data/nationalCaptains';
import {
  getAccessibleTextOn,
  getNationalTeamColors,
} from '../../data/nationalTeamColors';
import { getNationColors } from '../../data/NationColors';
import { getCoachNationality } from '../../data/coachNationalities';
import {
  getPlayerPortraitUrl,
  resolvePlayerPortraitWithFallback,
} from '../../services/playerImageService';
import { NationalFlag } from '../shared/NationalFlag';
import { NationCrest } from '../shared/NationCrest';
import { PersonPortrait } from '../shared/PersonPortrait';
import { WorldCupBadge } from '../shared/WorldCupBadge';

interface ShowcasePortraitProps {
  name: string | null;
  teamId: string;
  teamCode: string;
  roleBadge: string;
  accentColor: string;
  nationalityCode?: string;
  nationalityLabel?: string;
  onClick: () => void;
}

const ShowcasePortrait: React.FC<ShowcasePortraitProps> = ({
  name,
  teamId,
  teamCode,
  roleBadge,
  accentColor,
  nationalityCode,
  nationalityLabel,
  onClick,
}) => {
  const staticUrl = name ? getPlayerPortraitUrl(name) : undefined;
  const [resolvedUrl, setResolvedUrl] = useState<string | undefined>(staticUrl);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setImgFailed(false);
    setResolvedUrl(staticUrl);

    if (!staticUrl && name) {
      resolvePlayerPortraitWithFallback(name).then((url) => {
        if (active && url) setResolvedUrl(url);
      });
    }
    return () => {
      active = false;
    };
  }, [name, staticUrl]);

  const handleImageError = () => {
    if (resolvedUrl === staticUrl && name) {
      resolvePlayerPortraitWithFallback(name, { bypassStatic: true }).then((url) => {
        if (url && url !== resolvedUrl) {
          setResolvedUrl(url);
          setImgFailed(false);
        } else {
          setImgFailed(true);
        }
      });
    } else {
      setImgFailed(true);
    }
  };

  const colors = getNationalTeamColors(teamId);

  return (
    <button
      type="button"
      onClick={onClick}
      className="relative w-full h-44 rounded-xl overflow-hidden border border-slate-200 dark:border-white/12 bg-[#070d20] group cursor-pointer text-left block"
    >
      {resolvedUrl && !imgFailed ? (
        <img
          src={resolvedUrl}
          alt={name ?? teamCode}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={handleImageError}
          className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center gap-2"
          style={{
            background: `radial-gradient(circle at 50% 35%, ${accentColor}33 0%, #091026 75%)`,
          }}
        >
          <NationCrest code={teamCode} size="lg" neonColor={accentColor} neonIntensity="vivid" />
          <span className="font-mono text-[10px] tracking-widest uppercase text-slate-400">
            {name ? 'Portrait Registry Pending' : 'Pending Designation'}
          </span>
        </div>
      )}

      {/* Top-right glowing Nation Logo badge */}
      <div className="absolute top-2.5 right-2.5 z-10 w-9 h-9 rounded-xl bg-[#070d20]/85 border border-white/15 backdrop-blur-sm flex items-center justify-center p-1 shadow-lg">
        <NationCrest code={teamCode} size="xs" neonColor={accentColor} neonIntensity="soft" />
      </div>

      {/* Bottom dark broadcast vignette */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#050814] via-[#050814]/45 to-transparent" />

      {/* Bottom-left identity + bottom-right circular chevron */}
      <div className="absolute inset-x-0 bottom-0 p-3 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[9px] font-mono uppercase tracking-[0.18em] text-slate-300">
            {nationalityCode && (
              <NationalFlag
                code={nationalityCode}
                name={nationalityLabel}
                shape="rect"
                size="xs"
              />
            )}
            <span className="truncate">
              {roleBadge}
              {nationalityLabel ? ` · ${nationalityLabel}` : ''}
            </span>
          </div>
          <div className="text-sm font-bold text-white truncate drop-shadow">
            {name ?? `${teamCode} Captaincy Pending`}
          </div>
        </div>
        <span
          className="w-7 h-7 rounded-full border border-white/25 bg-black/55 flex items-center justify-center text-white shrink-0 transition-transform group-hover:translate-x-0.5"
          style={{ boxShadow: `0 0 12px ${colors.accent}40` }}
        >
          <ChevronRight className="w-4 h-4" />
        </span>
      </div>
    </button>
  );
};

function buildCoachPhilosophyCopy(team: NationalTeam): string {
  const strengths: string[] = [];
  if (team.tactical.pressing >= 82) strengths.push('high-intensity pressing traps');
  if (team.tactical.possession >= 82) strengths.push('structured territorial possession');
  if (team.tactical.attack >= 84) strengths.push('vertical final-third rotations');
  if (team.tactical.defense >= 82) strengths.push('compact mid-block discipline');
  const trait = strengths[0] ?? 'balanced international structure';

  return `${team.playingStyle}. Deploys a ${team.formation} framework anchored on ${trait}, guiding ${team.name} through Group ${team.group} (${team.allTimeUnlRecord}).`;
}

export interface CoachRosterCardProps {
  team: NationalTeam;
  captainName: string | null;
  onOpenDossier: (team: NationalTeam) => void;
}

export const CoachRosterCard: React.FC<CoachRosterCardProps> = ({
  team,
  onOpenDossier,
}) => {
  const nc = getNationColors(team.id);
  const colors = getNationalTeamColors(team.id);
  const coachNat = getCoachNationality(team.id, team.code, team.name);
  const isForeignCoach = coachNat.code !== team.code;
  const ctaPrimary = nc.primary === '#FFFFFF' ? nc.secondary : nc.primary;
  const ctaText = getAccessibleTextOn(ctaPrimary);
  const appointedYear = team.managerAppointed.slice(0, 4);
  const shortStyleTag = team.playingStyle.split('&')[0].trim();

  return (
    <article
      style={{
        borderColor: `${nc.accent}55`,
        boxShadow: `0 18px 42px -24px ${nc.accent}70`,
      }}
      className="rounded-2xl border bg-gradient-to-b from-white via-slate-50 to-slate-100/95 dark:from-[#0b1022] dark:via-[#080c1b] dark:to-[#050814] overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 shadow-sm dark:shadow-none"
    >
      {/* Top glowing nation ribbon */}
      <div className="h-1.5 w-full" style={{ background: nc.gradient }} />

      <div className="p-4 space-y-3.5 flex-1 flex flex-col justify-between">
        <div className="space-y-3.5">
          {/* Header Block */}
          <div className="flex items-start gap-3">
            <div
              className="w-16 h-16 rounded-xl bg-[#10162b] border border-slate-700/60 dark:border-white/15 flex items-center justify-center p-1.5 shrink-0"
              style={{ boxShadow: `inset 0 0 16px ${nc.accent}28, 0 0 12px ${nc.accent}22` }}
              title={`${team.name} Association Crest`}
            >
              <NationCrest
                code={team.code}
                name={team.name}
                size="md"
                neonColor={nc.accent}
                neonIntensity="vivid"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <NationalFlag code={team.code} shape="rect" size="xs" />
                <span className="truncate">{team.name}</span>
                <span>·</span>
                <span className="text-slate-800 dark:text-slate-200 font-semibold">GRP {team.group}</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight truncate">
                  {team.manager}
                </h3>
                <WorldCupBadge person={team.manager} variant="inline" />
              </div>
              <div
                className="flex items-center gap-1.5 text-[11px] mt-0.5 text-slate-700 dark:text-slate-200 font-medium truncate"
                title={`Coach Nationality: ${coachNat.country}`}
              >
                <NationalFlag
                  code={coachNat.code}
                  name={coachNat.country}
                  shape="rect"
                  size="xs"
                />
                <span className="truncate">
                  {coachNat.demonym}
                  {isForeignCoach ? ` · Coaches ${team.name}` : ` · ${team.association}`}
                </span>
              </div>

              {/* Dual-color dot + horizontal color bar swatch */}
              <div className="flex items-center gap-1.5 mt-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full border border-slate-900/20 dark:border-white/30"
                  style={{ backgroundColor: colors.kitColors.homePrimary }}
                />
                <span
                  className="w-2.5 h-2.5 rounded-full border border-slate-900/20 dark:border-white/30"
                  style={{ backgroundColor: colors.kitColors.homeSecondary }}
                />
                <span
                  className="w-9 h-1.5 rounded-full ml-0.5"
                  style={{ background: nc.gradient }}
                />
              </div>
            </div>
          </div>

          {/* 2 Compact Tactical Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="px-2.5 py-0.5 rounded-md text-[10px] font-semibold border truncate max-w-full bg-slate-900 text-white dark:bg-transparent"
              style={{
                borderColor: `${nc.accent}55`,
              }}
            >
              <span
                className="dark:hidden"
                style={{ color: '#FFFFFF' }}
              >
                {team.formation} {shortStyleTag}
              </span>
              <span
                className="hidden dark:inline"
                style={{ color: nc.accent === '#FFFFFF' ? '#93C5FD' : nc.accent }}
              >
                {team.formation} {shortStyleTag}
              </span>
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 dark:bg-[#121a36] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300">
              League {team.league} · Press {team.tactical.pressing}
            </span>
          </div>

          {/* Inset Philosophy & Legacy Box */}
          <div
            className="rounded-xl bg-white dark:bg-[#050814]/90 border p-3 space-y-1.5"
            style={{ borderColor: `${nc.accent}45` }}
          >
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider">
              <span className="text-slate-500 dark:text-slate-400">Philosophy &amp; Legacy</span>
              <span className="font-bold shrink-0 text-blue-700 dark:text-sky-300">
                {appointedYear} APPOINTED
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-4 min-h-[4.6rem]">
              {buildCoachPhilosophyCopy(team)}
            </p>
          </div>

          {/* Win Rate Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider">
              <span className="text-slate-500 dark:text-slate-400">Int&apos;l Win Rate</span>
              <span className="font-bold text-emerald-600 dark:text-[#2FC85D]">{team.managerWinPct}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, Math.max(12, team.managerWinPct))}%`,
                  background: nc.gradient,
                }}
              />
            </div>
          </div>

          {/* 3-Column Mini Stat Strip */}
          <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums pt-0.5">
            <div>
              <div className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400">Elo</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">{team.eloRating}</div>
            </div>
            <div>
              <div className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400">FIFA Rank</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">#{team.fifaRank}</div>
            </div>
            <div>
              <div className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400">UNL Rank</div>
              <div className="text-sm font-bold text-blue-700 dark:text-sky-300">#{team.unlRank}</div>
            </div>
          </div>
        </div>

        {/* Portrait Showcase + Full-width CTA */}
        <div className="space-y-3 pt-1">
          <ShowcasePortrait
            name={team.manager}
            teamId={team.id}
            teamCode={team.code}
            roleBadge="Official Head Coach"
            accentColor={nc.accent}
            nationalityCode={coachNat.code}
            nationalityLabel={coachNat.demonym}
            onClick={() => onOpenDossier(team)}
          />

          <button
            type="button"
            onClick={() => onOpenDossier(team)}
            style={{
              background: `linear-gradient(90deg, ${ctaPrimary} 0%, ${nc.accent} 100%)`,
              color: ctaText,
            }}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-between shadow-lg hover:brightness-110 transition-all cursor-pointer"
          >
            <span>View Tactical Dossier &amp; Bio</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
};

export interface CaptainRosterCardProps {
  cap: NationalCaptain;
  team?: NationalTeam;
  onOpenDossier: (cap: NationalCaptain) => void;
}

export const CaptainRosterCard: React.FC<CaptainRosterCardProps> = ({
  cap,
  team,
  onOpenDossier,
}) => {
  const nc = getNationColors(cap.countryId);
  const colors = getNationalTeamColors(cap.countryId);
  const ctaPrimary = nc.primary === '#FFFFFF' ? nc.secondary : nc.primary;
  const ctaText = getAccessibleTextOn(ctaPrimary);
  const teamCode = team?.code ?? cap.countryId.toUpperCase();
  const isVerified = cap.captaincyStatus === 'verified';
  const isMatchOnly = cap.captaincyStatus === 'match-captain-only';

  const unlSharePct = cap.internationalCaps
    ? Math.min(100, Math.round(((cap.unlAppearances ?? 0) / Math.max(1, cap.internationalCaps)) * 100))
    : 0;

  return (
    <article
      style={{
        borderColor: `${nc.accent}55`,
        boxShadow: `0 18px 42px -24px ${nc.accent}70`,
      }}
      className="rounded-2xl border bg-gradient-to-b from-white via-slate-50 to-slate-100/95 dark:from-[#0b1022] dark:via-[#080c1b] dark:to-[#050814] overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 shadow-sm dark:shadow-none"
    >
      {/* Top glowing nation ribbon */}
      <div className="h-1.5 w-full" style={{ background: nc.gradient }} />

      <div className="p-4 space-y-3.5 flex-1 flex flex-col justify-between">
        <div className="space-y-3.5">
          {/* Header Block */}
          <div className="flex items-start gap-3">
            <div
              className="w-16 h-16 rounded-xl bg-[#10162b] border border-slate-700/60 dark:border-white/15 flex items-center justify-center p-1.5 shrink-0"
              style={{ boxShadow: `inset 0 0 16px ${nc.accent}28, 0 0 12px ${nc.accent}22` }}
            >
              <NationCrest
                code={teamCode}
                name={cap.country}
                size="md"
                neonColor={nc.accent}
                neonIntensity="vivid"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <NationalFlag code={teamCode} shape="rect" size="xs" />
                <span className="truncate">{cap.country}</span>
                <span>·</span>
                <span className="text-slate-800 dark:text-slate-200 font-semibold">
                  {cap.position ? `${cap.position} #${cap.shirtNumber ?? '—'}` : `GRP ${cap.group}`}
                </span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight truncate">
                  {cap.captain ?? 'Captaincy Pending'}
                </h3>
                <WorldCupBadge person={cap.captain} variant="inline" />
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {cap.currentClub ?? team?.association ?? `UEFA Group ${cap.group}`}
              </div>

              {/* Dual-color dot + horizontal color bar swatch */}
              <div className="flex items-center gap-1.5 mt-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full border border-slate-900/20 dark:border-white/30"
                  style={{ backgroundColor: colors.kitColors.homePrimary }}
                />
                <span
                  className="w-2.5 h-2.5 rounded-full border border-slate-900/20 dark:border-white/30"
                  style={{ backgroundColor: colors.kitColors.homeSecondary }}
                />
                <span
                  className="w-9 h-1.5 rounded-full ml-0.5"
                  style={{ background: nc.gradient }}
                />
              </div>
            </div>
          </div>

          {/* 2 Compact Status & Group Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`px-2.5 py-0.5 rounded-md text-[10px] font-semibold border ${
                isVerified
                  ? 'bg-emerald-500/12 dark:bg-[#2FC85D]/15 text-emerald-700 dark:text-[#2FC85D] border-emerald-600/35 dark:border-[#2FC85D]/40'
                  : isMatchOnly
                  ? 'bg-amber-500/15 text-amber-700 dark:text-[#F5B800] border-amber-600/35 dark:border-[#F5B800]/40'
                  : 'bg-slate-200/70 dark:bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-white/15'
              }`}
            >
              {isVerified
                ? 'Verified Regular Captain'
                : isMatchOnly
                ? 'Match Captain (UEFA)'
                : 'Pending Confirmation'}
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 dark:bg-[#121a36] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300">
              League {cap.league} · {cap.group}
            </span>
          </div>

          {/* Inset Leadership & Legacy Box */}
          <div
            className="rounded-xl bg-white dark:bg-[#050814]/90 border p-3 space-y-1.5"
            style={{ borderColor: `${nc.accent}45` }}
          >
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider">
              <span className="text-slate-500 dark:text-slate-400">Captaincy &amp; Legacy</span>
              <span className="font-bold shrink-0 text-amber-700 dark:text-[#F5B800]">
                {cap.lastVerified ? `VERIFIED ${cap.lastVerified.slice(0, 4)}` : 'PENDING'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3 min-h-[3.5rem]">
              {cap.appointmentNote ??
                `Official 2026–27 UEFA Nations League Group ${cap.group} participant. Permanent national captain designation has not yet been confirmed from federation records.`}
            </p>
            {cap.matchdayCaptain && (
              <div className="pt-2 border-t border-slate-200/80 dark:border-white/10 text-[10px] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {cap.captain &&
                    cap.matchdayCaptain.toLowerCase() !== cap.captain.toLowerCase() && (
                      <PersonPortrait
                        name={cap.matchdayCaptain}
                        teamId={cap.countryId}
                        isCaptain
                        size="xs"
                      />
                    )}
                  <div className="min-w-0">
                    <div className="text-slate-500 dark:text-slate-400 truncate">
                      Nov MD5–6:{' '}
                      <strong className="text-slate-800 dark:text-white">{cap.matchdayCaptain}</strong>
                    </div>
                    {cap.matchdayCaptainNote && (
                      <div className="text-[9px] text-slate-500 dark:text-slate-400 truncate">
                        {cap.matchdayCaptainNote}
                      </div>
                    )}
                  </div>
                </div>
                <span
                  className={`font-mono font-bold shrink-0 ${
                    cap.matchdayCaptainStatus === 'Stand-in'
                      ? 'text-amber-700 dark:text-[#F5B800]'
                      : 'text-emerald-700 dark:text-[#2FC85D]'
                  }`}
                >
                  {cap.matchdayCaptainStatus ?? 'Matchday'}
                </span>
              </div>
            )}
          </div>

          {/* UNL Experience Ratio Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider">
              <span className="text-slate-500 dark:text-slate-400">UNL / Int&apos;l Cap Share</span>
              <span className="font-bold text-emerald-600 dark:text-[#2FC85D]">
                {cap.internationalCaps ? `${unlSharePct}%` : '—'}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(8, unlSharePct)}%`,
                  background: nc.gradient,
                }}
              />
            </div>
          </div>

          {/* 3-Column Mini Stat Strip */}
          <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums pt-0.5">
            <div>
              <div className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400">Int Caps</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">{cap.internationalCaps ?? '—'}</div>
            </div>
            <div>
              <div className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400">Int Goals</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">{cap.internationalGoals ?? '—'}</div>
            </div>
            <div>
              <div className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400">UNL Apps</div>
              <div className="text-sm font-bold text-blue-700 dark:text-sky-300">{cap.unlAppearances ?? '—'}</div>
            </div>
          </div>
        </div>

        {/* Portrait Showcase + Full-width CTA */}
        <div className="space-y-3 pt-1">
          <ShowcasePortrait
            name={cap.captain}
            teamId={cap.countryId}
            teamCode={teamCode}
            roleBadge={cap.captain ? 'Official Captain' : 'Captaincy Status'}
            accentColor={nc.accent}
            onClick={() => onOpenDossier(cap)}
          />

          <button
            type="button"
            onClick={() => onOpenDossier(cap)}
            style={{
              background: `linear-gradient(90deg, ${ctaPrimary} 0%, ${nc.accent} 100%)`,
              color: ctaText,
            }}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-between shadow-lg hover:brightness-110 transition-all cursor-pointer"
          >
            <span>View Captain Dossier &amp; Bio</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
};

interface RosterDossierModalProps {
  mode: 'coach' | 'captain';
  team?: NationalTeam;
  captain?: NationalCaptain;
  variant?: 'modal' | 'drawer';
  appearance?: 'auto' | 'dark';
  onClose: () => void;
  onOpenNationHub: (teamId: string) => void;
}

export const RosterDossierModal: React.FC<RosterDossierModalProps> = ({
  mode,
  team,
  captain,
  variant = 'modal',
  appearance = 'auto',
  onClose,
  onOpenNationHub,
}) => {
  const teamId = team?.id ?? captain?.countryId ?? 'fra';
  const nc = getNationColors(teamId);
  const teamCode = team?.code ?? teamId.toUpperCase();
  const teamName = team?.name ?? captain?.country ?? teamCode;
  const coachNat = getCoachNationality(teamId, teamCode, teamName);
  const personName =
    mode === 'coach'
      ? team?.manager ?? 'Head Coach'
      : captain?.captain ?? `${teamName} Captaincy Pending`;
  const staticUrl =
    mode === 'coach'
      ? getPlayerPortraitUrl(team?.manager ?? '')
      : captain?.captain
      ? getPlayerPortraitUrl(captain.captain)
      : undefined;
  const [portraitUrl, setPortraitUrl] = useState<string | undefined>(staticUrl);

  useEffect(() => {
    let active = true;
    setPortraitUrl(staticUrl);
    const lookup = mode === 'coach' ? team?.manager : captain?.captain;
    if (!staticUrl && lookup) {
      resolvePlayerPortraitWithFallback(lookup).then((u) => {
        if (active && u) setPortraitUrl(u);
      });
    }
    return () => {
      active = false;
    };
  }, [mode, team?.manager, captain?.captain, staticUrl]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const isDrawer = variant === 'drawer';
  const isForceDark = appearance === 'dark';

  const surfaceCls = isForceDark
    ? 'bg-[#090f22] text-white'
    : 'bg-white dark:bg-[#090f22] text-slate-900 dark:text-white';
  const subTextCls = isForceDark ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300';
  const mutedTextCls = isForceDark ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400';
  const headingTextCls = isForceDark ? 'text-white' : 'text-slate-900 dark:text-white';
  const insetPanelCls = isForceDark
    ? 'bg-[#050814] border-white/10'
    : 'bg-slate-50 dark:bg-[#050814] border-slate-200 dark:border-white/10';
  const metricTileCls = isForceDark
    ? 'bg-[#0d152e] border-white/10'
    : 'bg-slate-50 dark:bg-[#0d152e] border-slate-200 dark:border-white/10';
  const closeBtnCls = isForceDark
    ? 'bg-white/10 hover:bg-white/20 border-white/15 text-slate-200 hover:text-white'
    : 'bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/15 border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white';

  return (
    <div
      data-testid={isDrawer ? 'tactical-dossier-drawer' : 'roster-dossier-modal'}
      className={`fixed inset-0 z-[90] bg-black/75 backdrop-blur-md flex ${
        isDrawer ? 'justify-end items-stretch' : 'items-center justify-center p-4'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${personName} dossier`}
    >
      <div
        className={`${surfaceCls} overflow-hidden shadow-2xl flex flex-col ${
          isDrawer
            ? 'w-full max-w-xl h-full border-l animate-[slideInRight_0.22s_ease-out]'
            : 'w-full max-w-2xl rounded-2xl border'
        }`}
        style={{ borderColor: `${nc.accent}66` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-2 w-full shrink-0" style={{ background: nc.gradient }} />

        <div
          className={`p-6 space-y-5 overflow-y-auto flex-1 ${
            isDrawer ? 'max-h-full' : 'max-h-[88vh]'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              {portraitUrl ? (
                <img
                  src={portraitUrl}
                  alt={personName}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-2xl object-cover object-center border-2 shrink-0"
                  style={{ borderColor: nc.accent }}
                />
              ) : (
                <div
                  className="w-20 h-20 rounded-2xl border-2 bg-[#10162b] flex items-center justify-center p-2 shrink-0"
                  style={{ borderColor: nc.accent }}
                >
                  <NationCrest code={teamCode} name={teamName} size="lg" neonColor={nc.accent} neonIntensity="vivid" />
                </div>
              )}

              <div className="min-w-0">
                <div
                  className={`inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider ${
                    isForceDark ? 'text-sky-300' : 'text-blue-700 dark:text-sky-300'
                  }`}
                >
                  <NationCrest code={teamCode} name={teamName} size="xs" />
                  <NationalFlag code={teamCode} shape="rect" size="xs" />
                  <span>
                    {teamName} · League {team?.league ?? captain?.league} · Group{' '}
                    {team?.group ?? captain?.group}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap mt-0.5">
                  <h2 className={`font-display text-2xl sm:text-3xl font-bold truncate ${headingTextCls}`}>
                    {personName}
                  </h2>
                  <WorldCupBadge person={personName} variant="inline" />
                </div>
                {mode === 'coach' ? (
                  <p className={`text-xs flex flex-wrap items-center gap-1.5 mt-0.5 ${subTextCls}`}>
                    <span>Nationality:</span>
                    <NationalFlag
                      code={coachNat.code}
                      name={coachNat.country}
                      shape="rect"
                      size="xs"
                    />
                    <span className={`font-semibold ${headingTextCls}`}>
                      {coachNat.country}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span>
                      {team?.association ?? ''} · Appointed {team?.managerAppointed ?? ''}
                    </span>
                  </p>
                ) : (
                  <p className={`text-xs ${mutedTextCls}`}>
                    {`${captain?.position ?? 'Squad'} ${
                      captain?.shirtNumber ? `#${capSafeNumber(captain.shirtNumber)}` : ''
                    } · ${captain?.currentClub ?? team?.association ?? ''}`}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:flex w-11 h-11 rounded-xl bg-[#10162b] border border-white/15 items-center justify-center p-1.5">
                <NationCrest code={teamCode} name={teamName} size="sm" neonColor={nc.accent} neonIntensity="vivid" />
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dossier modal"
                className={`p-2 rounded-xl border cursor-pointer transition-colors ${closeBtnCls}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {mode === 'coach' && team && (
            <>
              <WorldCupBadge person={team.manager} variant="banner" />

              <div className={`rounded-xl border p-4 space-y-2 ${insetPanelCls}`}>
                <div
                  className={`flex items-center gap-2 text-xs font-semibold ${
                    isForceDark ? 'text-sky-300' : 'text-blue-700 dark:text-sky-300'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Tactical Philosophy &amp; Cycle Brief</span>
                </div>
                <p className={`text-xs leading-relaxed ${subTextCls}`}>
                  {buildCoachPhilosophyCopy(team)}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                {[
                  { label: 'Attack Rating', val: team.tactical.attack },
                  { label: 'Midfield Control', val: team.tactical.midfield },
                  { label: 'Defensive Shape', val: team.tactical.defense },
                  { label: 'Pressing Intensity', val: team.tactical.pressing },
                  { label: 'Possession Index', val: team.tactical.possession },
                  { label: 'Set-Piece Threat', val: team.tactical.setPieces },
                ].map((m) => (
                  <div
                    key={m.label}
                    className={`rounded-xl border p-3 space-y-1.5 ${metricTileCls}`}
                  >
                    <div className="flex justify-between text-[11px]">
                      <span className={mutedTextCls}>{m.label}</span>
                      <span className={`font-mono font-bold ${headingTextCls}`}>{m.val}</span>
                    </div>
                    <div
                      className={`h-1.5 rounded-full overflow-hidden ${
                        isForceDark ? 'bg-white/10' : 'bg-slate-200 dark:bg-white/10'
                      }`}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${m.val}%`, background: nc.gradient }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {mode === 'captain' && captain && (
            <>
              <WorldCupBadge person={captain.captain} variant="banner" />

              <div className={`rounded-xl border p-4 space-y-2 ${insetPanelCls}`}>
                <div
                  className={`flex items-center gap-2 text-xs font-semibold ${
                    isForceDark ? 'text-[#F5B800]' : 'text-amber-700 dark:text-[#F5B800]'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>National Captaincy Verification &amp; Role</span>
                </div>
                <p className={`text-xs leading-relaxed ${subTextCls}`}>
                  {captain.appointmentNote ??
                    `Official 2026–27 UEFA Nations League Group ${captain.group} participant. Permanent national captain designation has not yet been confirmed from federation records.`}
                </p>
                {captain.matchdayCaptain && (
                  <div className={`rounded-xl border p-3 text-xs flex flex-wrap items-center justify-between gap-3 ${metricTileCls}`}>
                    <div className="flex items-center gap-3 min-w-0">
                      <PersonPortrait
                        name={captain.matchdayCaptain}
                        teamId={teamId}
                        isCaptain
                        size="md"
                      />
                      <div className="min-w-0">
                        <span className={`font-mono text-[10px] uppercase tracking-wider ${mutedTextCls}`}>
                          Nov 2026 Matchday Armband {captain.latestMatchLabel ? `(${captain.latestMatchLabel})` : ''}
                        </span>
                        <div className={`font-bold ${headingTextCls}`}>
                          {captain.matchdayCaptain}
                          {captain.matchdayCaptainNote ? ` — ${captain.matchdayCaptainNote}` : ''}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] font-bold px-2.5 py-1 rounded-md bg-amber-500/15 text-amber-700 dark:text-[#F5B800] border border-amber-500/35 shrink-0">
                      {captain.matchdayCaptainStatus ?? 'Regular captain'}
                    </span>
                  </div>
                )}
                {captain.source && (
                  <div className={`text-[11px] font-mono pt-1 ${mutedTextCls}`}>
                    Registry Source: <span className={headingTextCls}>{captain.source}</span>
                    {captain.lastVerified ? ` · Verified ${captain.lastVerified}` : ''}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 text-center font-mono tabular-nums">
                <div className={`rounded-xl border p-3 ${metricTileCls}`}>
                  <div className={`text-[10px] ${mutedTextCls}`}>INT CAPS</div>
                  <div className={`text-xl font-bold mt-0.5 ${headingTextCls}`}>
                    {captain.internationalCaps ?? '—'}
                  </div>
                </div>
                <div className={`rounded-xl border p-3 ${metricTileCls}`}>
                  <div className={`text-[10px] ${mutedTextCls}`}>INT GOALS</div>
                  <div className="text-xl font-bold text-emerald-600 dark:text-[#2FC85D] mt-0.5">
                    {captain.internationalGoals ?? '—'}
                  </div>
                </div>
                <div className={`rounded-xl border p-3 ${metricTileCls}`}>
                  <div className={`text-[10px] ${mutedTextCls}`}>UNL APPS</div>
                  <div className={`text-xl font-bold mt-0.5 ${isForceDark ? 'text-sky-300' : 'text-blue-700 dark:text-sky-300'}`}>
                    {captain.unlAppearances ?? '—'}
                  </div>
                </div>
              </div>
            </>
          )}

          <div
            className={`flex items-center justify-end gap-3 pt-2 border-t ${
              isForceDark ? 'border-white/10' : 'border-slate-200 dark:border-white/10'
            }`}
          >
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${closeBtnCls}`}
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenNationHub(teamId);
              }}
              style={{
                background: nc.gradient,
                color: getAccessibleTextOn(nc.primary === '#FFFFFF' ? nc.secondary : nc.primary),
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:brightness-110"
            >
              <span>Open {teamName} National Team Dossier</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

function capSafeNumber(num: number): number {
  return num;
}
