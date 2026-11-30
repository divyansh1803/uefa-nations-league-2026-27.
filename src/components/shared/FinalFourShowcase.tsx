import React from 'react';
import { motion } from 'motion/react';
import { Trophy } from 'lucide-react';
import { NationalTeam } from '../../types/competition';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { NationalFlag } from './NationalFlag';
import { MosaicRibbonBar, NationsLeagueLogo } from './NationsBrand';
import { OFFICIAL_TROPHY_IMAGE } from '../../data/teamPhotos';

interface FinalFourShowcaseProps {
  teams: [NationalTeam, NationalTeam, NationalTeam, NationalTeam];
  champion?: NationalTeam;
  subtitle?: string;
  onSelectNation: (teamId: string) => void;
}

export const FinalFourShowcase: React.FC<FinalFourShowcaseProps> = ({
  teams,
  champion,
  subtitle = 'League A Finals · Host & Contenders · June 2027',
  onSelectNation,
}) => {
  const leftTwo = [teams[0], teams[1]];
  const rightTwo = [teams[2], teams[3]];

  const renderFlagSlot = (team: NationalTeam, idx: number) => {
    const colors = getNationalTeamColors(team.id);
    return (
      <motion.button
        key={team.id}
        type="button"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.06 * idx, duration: 0.25 }}
        onClick={() => onSelectNation(team.id)}
        className="group flex flex-col items-center gap-2.5 cursor-pointer"
        title={`Inspect ${team.name} (${team.code})`}
      >
        <div
          className="p-1.5 rounded-2xl transition-all duration-300 group-hover:scale-110"
          style={{
            filter: `drop-shadow(0 0 18px ${colors.accent}88)`,
          }}
        >
          <NationalFlag
            code={team.code}
            name={team.name}
            shape="diamond"
            size="2xl"
            neonColor={champion?.id === team.id ? '#FACC15' : colors.accent}
          />
        </div>
        <div className="text-center">
          <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-sky-300 transition-colors">
            {team.name}
          </div>
          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
            {team.code} · {team.group}
          </div>
        </div>
      </motion.button>
    );
  };

  return (
    <section className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-sky-400/30 bg-white dark:bg-[#0b1126] shadow-[0_18px_45px_-22px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_60px_-20px_rgba(37,99,235,0.45)]">
      <MosaicRibbonBar heightClass="h-2" />

      <div className="relative unl-geo-bg px-4 sm:px-8 py-6 sm:py-8">
        <div className="flex flex-col md:flex-row items-center justify-center gap-3 sm:gap-5 mb-6 text-center">
          <NationsLeagueLogo compact />
          <div className="h-7 w-px bg-slate-900/15 dark:bg-white/20 hidden md:block" />
          <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-wider text-slate-900 dark:text-white uppercase leading-none">
            FINAL FOUR
          </h2>
        </div>

        {/* Iconic Left 2 Diamonds · Central Spiral Trophy · Right 2 Diamonds */}
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-11 gap-6 items-center">
          <div className="lg:col-span-4 flex items-center justify-center gap-6 sm:gap-10">
            {leftTwo.map((t, i) => renderFlagSlot(t, i))}
          </div>

          <div className="lg:col-span-3 flex flex-col items-center justify-center">
            <div className="relative w-40 sm:w-44 h-56 sm:h-60 rounded-2xl overflow-hidden border border-slate-900/15 dark:border-white/25 shadow-[0_14px_35px_rgba(37,99,235,0.22)] dark:shadow-[0_0_45px_rgba(56,189,248,0.45)] bg-[#091026]">
              <img
                src={OFFICIAL_TROPHY_IMAGE}
                alt="UEFA Nations League sterling-silver spiral trophy"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#091026] via-[#091026]/65 to-transparent p-2 text-center">
                {champion ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-[#F5B800]">
                    <Trophy className="w-3 h-3" />
                    <span>{champion.name}</span>
                  </span>
                ) : (
                  <span className="text-[10px] font-mono text-sky-200 uppercase tracking-wider">
                    Final Four Trophy
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 flex items-center justify-center gap-6 sm:gap-10">
            {rightTwo.map((t, i) => renderFlagSlot(t, i + 2))}
          </div>
        </div>

        <div className="mt-5 text-center text-xs text-slate-600 dark:text-slate-300 font-medium">
          {subtitle}
        </div>
      </div>

      <MosaicRibbonBar heightClass="h-2" />
    </section>
  );
};
