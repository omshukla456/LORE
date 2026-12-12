import React, { useState } from 'react';
import { Download, RotateCcw, Shield } from 'lucide-react';
import { useLore } from '../context/LoreContext';
import { Visibility } from '../types/lore';
import { exportUniverseJson } from '../services/api';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export const SettingsPage: React.FC = () => {
  const {
    state,
    currentUser,
    updateSettings,
    updateProfile,
    resetDemoUniverse,
    pushToast,
  } = useLore();

  const [displayName, setDisplayName] = useState(currentUser.displayName);
  const [username, setUsername] = useState(currentUser.username);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#9D7CFF]">
          Preferences
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-4xl font-bold">Settings</h1>
      </div>

      <section className="rounded-3xl border border-[#27272F] bg-[#111116] p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Identity</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">Display Name</label>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">Username</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3.5 py-2 text-sm"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => updateProfile({ displayName, username })}
          className="rounded-xl bg-[#9D7CFF] px-4 py-2 text-xs font-semibold text-[#09090B]"
        >
          Save Profile Identity
        </button>
      </section>

      <section className="rounded-3xl border border-[#27272F] bg-[#111116] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#4ADE80]" />
          <h2 className="font-display text-lg font-bold">Privacy & Accessibility</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { key: 'profileVisibility', label: 'Portfolio Visibility' },
            { key: 'defaultCollectionVisibility', label: 'Collection Default' },
            { key: 'defaultRankingVisibility', label: 'Ranking Default' },
          ].map((item) => (
            <div key={item.key}>
              <label className="block text-xs text-[#A1A1AA] mb-1">{item.label}</label>
              <select
                value={state.settings[item.key as 'profileVisibility']}
                onChange={(e) => updateSettings({ [item.key]: e.target.value as Visibility })}
                className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-2 text-xs"
              >
                <option value="public">Public</option>
                <option value="unlisted">Unlisted</option>
                <option value="private">Private</option>
              </select>
            </div>
          ))}
        </div>

        <label className="flex items-center justify-between text-xs cursor-pointer pt-2">
          <span className="text-[#A1A1AA]">Reduce motion & animations</span>
          <input
            type="checkbox"
            checked={state.settings.reducedMotion}
            onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
            className="accent-[#9D7CFF]"
          />
        </label>
      </section>

      <section className="rounded-3xl border border-[#27272F] bg-[#111116] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold">Export & Reset</h2>
          <p className="text-xs text-[#A1A1AA]">Download your Universal Library JSON or restore the scraped catalog.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              exportUniverseJson(state);
              pushToast('Export downloaded', undefined, 'success');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#27272F] bg-[#191920] px-4 py-2 text-xs font-medium"
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </button>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/15 px-4 py-2 text-xs font-semibold text-red-300"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Library
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Reset Universal Library?"
        description="This clears local edits and restores the fresh 131-item scraped catalog."
        confirmLabel="Reset"
        onConfirm={() => {
          resetDemoUniverse();
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
};
