import React from 'react';
import { Heart, Home, MessageSquare, PlusCircle, User } from 'lucide-react';
import { AppView, Language } from '../types';
import { TRANSLATIONS } from '../i18n';

interface BottomNavProps {
  lang: Language;
  view: AppView;
  unreadCount: number;
  favoriteCount: number;
  onNavigate: (view: AppView) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  lang,
  view,
  unreadCount,
  favoriteCount,
  onNavigate,
}) => {
  const t = TRANSLATIONS[lang];

  const items: { id: AppView; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'explore', label: t.navExplore, icon: <Home className="w-5 h-5" /> },
    { id: 'favorites', label: t.navFavorites, icon: <Heart className="w-5 h-5" />, count: favoriteCount },
    { id: 'publish', label: t.navPublish, icon: <PlusCircle className="w-5 h-5" /> },
    { id: 'messages', label: t.navMessages, icon: <MessageSquare className="w-5 h-5" />, count: unreadCount },
    { id: 'dashboard', label: t.navAccount, icon: <User className="w-5 h-5" /> },
  ];

  return (
    <nav
      aria-label="Navigation principale mobile"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#DDE4DD] pb-safe"
    >
      <div className="grid grid-cols-5 h-14 items-center">
        {items.map((item) => {
          const isActive =
            view === item.id ||
            (item.id === 'explore' && view === 'detail') ||
            (item.id === 'dashboard' && (view === 'auth' || view === 'roadmap'));
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`relative flex flex-col items-center justify-center min-h-[44px] h-full px-1 transition-colors cursor-pointer ${
                isActive ? 'text-[#146C43]' : 'text-[#4A5D52] hover:text-[#14221A]'
              }`}
            >
              <span className="relative">
                {item.icon}
                {item.count && item.count > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#146C43] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {item.count > 9 ? '9+' : item.count}
                  </span>
                ) : null}
              </span>
              <span className="text-[11px] leading-tight font-medium mt-0.5 truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
