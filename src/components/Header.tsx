import React from 'react';
import { AppView, Language } from '../types';
import { TRANSLATIONS } from '../i18n';

interface HeaderProps {
  lang: Language;
  view: AppView;
  favoriteCount: number;
  unreadCount: number;
  onNavigate: (view: AppView) => void;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  view,
  favoriteCount,
  unreadCount,
  onNavigate,
}) => {
  const t = TRANSLATIONS[lang];

  const navLinkClass = (target: AppView) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors py-1 border-b-2 ${
      view === target
        ? 'text-[#146C43] border-[#146C43]'
        : 'text-[#4A5D52] border-transparent hover:text-[#14221A]'
    }`;

  return (
    <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/95 backdrop-blur-md border-b border-[#DDE4DD]">
      <div className="max-w-7xl mx-auto h-full px-4 md:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className="font-display text-xl md:text-2xl font-bold tracking-tight text-[#146C43] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#146C43] rounded-md"
        >
          Dagaba
        </button>

        {/* Zone 2: Clean single-line text navigation (desktop) */}
        <nav className="hidden md:flex items-center gap-6">
          <button type="button" onClick={() => onNavigate('explore')} className={navLinkClass('explore')}>
            {t.navExplore}
          </button>
          <button type="button" onClick={() => onNavigate('favorites')} className={navLinkClass('favorites')}>
            {t.navFavorites}
            {favoriteCount > 0 ? ` (${favoriteCount})` : ''}
          </button>
          <button type="button" onClick={() => onNavigate('messages')} className={navLinkClass('messages')}>
            {t.navMessages}
            {unreadCount > 0 ? ` (${unreadCount})` : ''}
          </button>
          <button type="button" onClick={() => onNavigate('dashboard')} className={navLinkClass('dashboard')}>
            {t.navDashboard}
          </button>
          <button type="button" onClick={() => onNavigate('roadmap')} className={navLinkClass('roadmap')}>
            {t.roadmapLink}
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={() => onNavigate('publish')}
          className="shrink-0 whitespace-nowrap min-h-[40px] md:min-h-[44px] px-4 md:px-5 rounded-xl bg-[#146C43] text-white text-sm font-semibold hover:bg-[#0F5333] active:scale-[0.98] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#146C43]"
        >
          {t.navPublish}
        </button>
      </div>
    </header>
  );
};
