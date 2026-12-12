import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useLore } from '../context/LoreContext';
import { PortfolioRenderer } from '../components/portfolio/PortfolioRenderer';

export const PortfolioPage: React.FC = () => {
  const { username } = useParams<{ username?: string }>();
  const { state, currentUser } = useLore();

  const targetProfile = username
    ? state.profiles.find((p) => p.username === username)
    : currentUser;

  if (!targetProfile) {
    return (
      <div className="rounded-3xl border border-[#27272F] bg-[#111116] p-12 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Universe not found</h1>
        <p className="text-sm text-[#A1A1AA]">No curator exists at lore.app/{username}.</p>
        <Link to="/discover" className="inline-block text-sm text-[#9D7CFF] hover:underline">
          Back to Discover →
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick profile switcher strip so reviewers/users can inspect all distinct example personalities in 1 click */}
      <div className="flex items-center justify-between gap-3 overflow-x-auto no-scrollbar rounded-2xl border border-[#27272F] bg-[#111116] p-2.5">
        <div className="flex items-center gap-2 shrink-0 px-2">
          <Sparkles className="h-4 w-4 text-[#9D7CFF]" />
          <span className="text-xs font-semibold text-[#A1A1AA]">Switch Exhibition:</span>
        </div>
        <div className="flex items-center gap-1.5">
          {state.profiles.map((p) => {
            const active = p.username === targetProfile.username;
            return (
              <Link
                key={p.id}
                to={p.username === currentUser.username ? '/portfolio' : `/u/${p.username}`}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium shrink-0 transition-colors ${
                  active
                    ? 'bg-[#9D7CFF] text-[#09090B] font-semibold'
                    : 'bg-[#191920] text-[#A1A1AA] hover:text-[#F5F5F7]'
                }`}
              >
                <span>{p.avatarEmoji}</span>
                <span>@{p.username}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <PortfolioRenderer profile={targetProfile} />
    </div>
  );
};
