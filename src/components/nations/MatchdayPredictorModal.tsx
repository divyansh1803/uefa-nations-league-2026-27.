import React, { useMemo, useState } from 'react';
import { Calendar, Check, Sparkles, X } from 'lucide-react';
import { FixtureMatch, NationalTeam } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { computeMatchProbabilities } from '../../engine/simulationEngine';
import { NationalFlag } from '../shared/NationalFlag';

interface MatchdayPredictorModalProps {
  isOpen: boolean;
  onClose: () => void;
  team: NationalTeam;
  fixtures: FixtureMatch[];
  onSavePrediction?: (fixtureId: string, homeScore: number, awayScore: number) => void;
}

export const MatchdayPredictorModal: React.FC<MatchdayPredictorModalProps> = ({
  isOpen,
  onClose,
  team,
  fixtures,
  onSavePrediction,
}) => {
  const teamFixtures = useMemo(
    () =>
      fixtures
        .filter((f) => f.homeTeamId === team.id || f.awayTeamId === team.id)
        .sort((a, b) => a.matchday - b.matchday),
    [fixtures, team.id]
  );

  const [draftScores, setDraftScores] = useState<Record<string, { h: number; a: number }>>({});
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Predict matchdays for ${team.name}`}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-sky-500/35 dark:border-sky-400/35 bg-white dark:bg-[#0b132b] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <NationalFlag code={team.code} shape="diamond" size="md" />
            <div>
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {team.name} — Matchday Predictor (Group {team.group})
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Adjust scores or run Elo-calibrated simulations; predictions immediately update standings &amp; knockouts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close matchday predictor modal"
            className="p-2 rounded-lg bg-slate-100 dark:bg-white/8 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[65vh] overflow-y-auto space-y-3">
          {teamFixtures.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500 dark:text-slate-400">
              No fixtures found for {team.name}.
            </div>
          ) : (
            teamFixtures.map((fx) => {
              const home = TEAM_BY_ID.get(fx.homeTeamId);
              const away = TEAM_BY_ID.get(fx.awayTeamId);
              if (!home || !away) return null;

              const probs = computeMatchProbabilities(home, away);
              const draft = draftScores[fx.id] ?? {
                h: fx.homeScore ?? Math.round(probs.expectedHomeGoals),
                a: fx.awayScore ?? Math.round(probs.expectedAwayGoals),
              };

              return (
                <div
                  key={fx.id}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#111b3b]/80 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5 font-mono">
                      <Calendar className="w-3 h-3 text-sky-600 dark:text-sky-300" />
                      MD{fx.matchday} · {fx.date}
                    </span>
                    <span className="font-mono text-sky-700 dark:text-sky-300">
                      Model Win %: {home.code} {probs.homeWinPct}% · D {probs.drawPct}% · {away.code}{' '}
                      {probs.awayWinPct}%
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <NationalFlag code={home.code} shape="diamond" size="sm" />
                      <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">{home.name}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="number"
                        min={0}
                        max={12}
                        aria-label={`${home.name} predicted score`}
                        value={draft.h}
                        onChange={(e) =>
                          setDraftScores((prev) => ({
                            ...prev,
                            [fx.id]: {
                              h: Math.max(0, Math.min(12, Number(e.target.value || 0))),
                              a: draft.a,
                            },
                          }))
                        }
                        className="w-11 h-8 text-center rounded-lg bg-white dark:bg-[#080f24] border border-slate-300 dark:border-white/20 font-mono text-sm text-slate-900 dark:text-white"
                      />
                      <span className="text-slate-400 font-mono">:</span>
                      <input
                        type="number"
                        min={0}
                        max={12}
                        aria-label={`${away.name} predicted score`}
                        value={draft.a}
                        onChange={(e) =>
                          setDraftScores((prev) => ({
                            ...prev,
                            [fx.id]: {
                              h: draft.h,
                              a: Math.max(0, Math.min(12, Number(e.target.value || 0))),
                            },
                          }))
                        }
                        className="w-11 h-8 text-center rounded-lg bg-white dark:bg-[#080f24] border border-slate-300 dark:border-white/20 font-mono text-sm text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 min-w-0 flex-1">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">{away.name}</span>
                      <NationalFlag code={away.code} shape="diamond" size="sm" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const simH = Math.max(0, Math.round(probs.expectedHomeGoals));
                        const simA = Math.max(0, Math.round(probs.expectedAwayGoals));
                        setDraftScores((prev) => ({ ...prev, [fx.id]: { h: simH, a: simA } }));
                      }}
                      className="inline-flex items-center gap-1 text-[11px] text-sky-700 dark:text-sky-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Use Elo Forecast ({Math.round(probs.expectedHomeGoals)}–{Math.round(probs.expectedAwayGoals)})</span>
                    </button>

                    {onSavePrediction && (
                      <button
                        type="button"
                        onClick={() => {
                          onSavePrediction(fx.id, draft.h, draft.a);
                          setSavedBanner(`Saved ${home.code} ${draft.h}–${draft.a} ${away.code}`);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#22B14C] hover:bg-[#28c958] text-white text-[11px] font-semibold cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Apply to Table</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080f24] flex items-center justify-between text-xs">
          <span className="text-emerald-700 dark:text-[#2FC85D] font-mono">{savedBanner ?? 'Simulated predictions labeled USER PREDICTION'}</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 text-slate-900 dark:text-white font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
