import React, { useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  PanelsTopLeft,
  Compass,
  FolderHeart,
  Library,
  LogIn,
  LogOut,
  Menu,
  Paintbrush,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useLore } from '../../context/LoreContext';

const CORE_NAV = [
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/board', label: 'My Personal Lore', icon: PanelsTopLeft },
  { to: '/library', label: 'My Library', icon: Library },
  { to: '/collections', label: 'Collections', icon: FolderHeart },
  { to: '/rankings', label: 'Rankings', icon: Trophy },
  { to: '/portfolio', label: 'My Profile', icon: User },
  { to: '/studio', label: 'Customize Profile', icon: Paintbrush },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state, authUser, currentUser, setSearchOpen, openAddModal, signOut } = useLore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F5F5F7] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col border-r border-[#27272F] bg-[#0C0C10] transition-all duration-200 sticky top-0 h-screen shrink-0 z-30 ${
          collapsed ? 'w-[72px]' : 'w-[236px]'
        }`}
      >
        <div className="flex items-center justify-between h-16 px-2.5 border-b border-[#27272F]">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            {collapsed && <img src="/mark.svg" width="20" alt="LORE" />}
            {!collapsed && (
              <div className="min-w-0">
                <span role="img" aria-label="LORE" className="lore-wordmark" />
                <span className="block text-[10px] text-[#A1A1AA] leading-none">Universal Library</span>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-[#A1A1AA] hover:bg-[#191920] hover:text-[#F5F5F7]"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1" aria-label="Primary navigation">
          {CORE_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#9D7CFF]/15 text-[#F5F5F7] border border-[#9D7CFF]/30'
                      : 'text-[#A1A1AA] hover:bg-[#191920] hover:text-[#F5F5F7] border border-transparent'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate flex-1">{item.label}</span>}
                {!collapsed && item.to === '/library' && (
                  <span className="rounded-full bg-[#191920] border border-[#27272F] px-2 py-0.5 text-[10px] text-[#A1A1AA]">
                    {state.library.length}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="p-3 border-t border-[#27272F] space-y-2">
            {!authUser && (
              <Link
                to="/auth"
                className="flex items-center justify-center gap-2 rounded-xl bg-[#F5F5F7] py-2 text-xs font-semibold text-[#09090B] hover:bg-white transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" /> Sign In / Google
              </Link>
            )}
            <Link
              to="/portfolio"
              className="flex items-center gap-2.5 rounded-2xl border border-[#27272F] bg-[#111116] p-2.5 hover:border-[#9D7CFF]/50 transition-colors"
            >
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.displayName}
                  className="h-8 w-8 rounded-lg object-cover shrink-0"
                />
              ) : (
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-[#09090B] shrink-0"
                  style={{ backgroundImage: currentUser.avatarGradient }}
                >
                  {currentUser.avatarEmoji}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{currentUser.displayName}</p>
                <p className="text-[10px] text-[#A1A1AA] truncate">lore.app/{currentUser.username}</p>
              </div>
            </Link>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        <header className="sticky top-0 z-20 h-16 border-b border-[#27272F] bg-[#09090B]/90 backdrop-blur-xl px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden rounded-xl border border-[#27272F] bg-[#111116] p-2 text-[#F5F5F7]"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search pins, creators, collections"
              className="flex items-center justify-between gap-3 min-w-0 w-full rounded-full border border-[#27272F] bg-[#111116] px-4 py-2 text-left text-xs sm:text-sm text-[#A1A1AA] hover:border-[#3F3F4A] transition-colors"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-4 w-4 text-[#9D7CFF] shrink-0" />
                <span className="hidden sm:inline truncate">Search pins, creators, collections...</span>
                <span className="hidden min-[360px]:inline sm:hidden">Search</span>
              </span>
              <kbd className="hidden sm:inline-flex items-center rounded-md border border-[#27272F] bg-[#191920] px-1.5 py-0.5 text-[10px] font-mono text-[#A1A1AA]">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openAddModal()}
              aria-label="Save pin"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#9D7CFF] px-4 py-2 text-xs sm:text-sm font-semibold text-[#09090B] hover:bg-[#8A64FF] transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Save Pin</span>
            </button>

            {!authUser ? (
              <Link
                to="/auth"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#27272F] bg-[#111116] px-3.5 py-2 text-xs font-semibold text-[#F5F5F7] hover:border-[#9D7CFF]"
              >
                <LogIn className="h-3.5 w-3.5 text-[#9D7CFF]" />
                <span>Sign In</span>
              </Link>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-full border border-[#27272F] bg-[#111116] p-1 pr-3 hover:border-[#9D7CFF]/60"
                >
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.displayName}
                      className="h-7 w-7 rounded-full object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-[#09090B]"
                      style={{ backgroundImage: currentUser.avatarGradient }}
                    >
                      {currentUser.avatarEmoji}
                    </div>
                  )}
                  <span className="hidden lg:inline text-xs font-medium">@{currentUser.username}</span>
                </button>
                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-[#27272F] bg-[#111116] p-2 shadow-2xl z-40">
                    <Link
                      to="/portfolio"
                      onClick={() => setAccountMenuOpen(false)}
                      className="block rounded-xl px-3 py-2 text-xs hover:bg-[#191920]"
                    >
                      My Public Profile
                    </Link>
                    <Link
                      to="/studio"
                      onClick={() => setAccountMenuOpen(false)}
                      className="block rounded-xl px-3 py-2 text-xs hover:bg-[#191920]"
                    >
                      Customize Profile
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        setAccountMenuOpen(false);
                        await signOut();
                        navigate('/auth');
                      }}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-red-400 hover:bg-red-500/10"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-[#0C0C10] border-r border-[#27272F] h-full overflow-y-auto p-4 z-10">
            <div className="flex items-center justify-between pb-4 border-b border-[#27272F]">
              <span role="img" aria-label="LORE" className="lore-wordmark" />
              <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-1.5 text-[#A1A1AA]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-4 space-y-1">
              {CORE_NAV.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                      active ? 'bg-[#9D7CFF]/15 text-[#F5F5F7]' : 'text-[#A1A1AA]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
              {!authUser && (
                <Link
                  to="/auth"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#9D7CFF]"
                >
                  <LogIn className="h-4 w-4" /> Sign In / Google
                </Link>
              )}
            </nav>
          </div>
        </div>
      )}

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 border-t border-[#27272F] bg-[#09090B]/95 backdrop-blur-xl px-2 flex items-center justify-around"
      >
        <NavLink
          to="/discover"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-3 py-1 text-[10px] font-medium ${
              isActive ? 'text-[#9D7CFF]' : 'text-[#A1A1AA]'
            }`
          }
        >
          <Compass className="h-5 w-5" />
          Discover
        </NavLink>
        <NavLink
          to="/library"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-3 py-1 text-[10px] font-medium ${
              isActive ? 'text-[#9D7CFF]' : 'text-[#A1A1AA]'
            }`
          }
        >
          <Library className="h-5 w-5" />
          Library
        </NavLink>
        <button
          type="button"
          onClick={() => openAddModal()}
          aria-label="Save new pin"
          className="flex h-11 w-11 -mt-4 items-center justify-center rounded-2xl bg-gradient-to-br from-[#9D7CFF] to-[#E8A0BF] text-[#09090B] shadow-lg"
        >
          <Plus className="h-5 w-5" />
        </button>
        <NavLink
          to="/board"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-3 py-1 text-[10px] font-medium ${
              isActive ? 'text-[#9D7CFF]' : 'text-[#A1A1AA]'
            }`
          }
        >
          <PanelsTopLeft className="h-5 w-5" />
          My Lore
        </NavLink>
        <NavLink
          to="/portfolio"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-3 py-1 text-[10px] font-medium ${
              isActive ? 'text-[#9D7CFF]' : 'text-[#A1A1AA]'
            }`
          }
        >
          <User className="h-5 w-5" />
          Profile
        </NavLink>
      </nav>
    </div>
  );
};
