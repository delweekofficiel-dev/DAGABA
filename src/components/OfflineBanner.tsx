import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { Language } from '../types';
import { TRANSLATIONS } from '../i18n';

interface OfflineBannerProps {
  lang: Language;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({ lang }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="bg-[#92400E] text-white px-4 py-2 text-xs md:text-sm font-medium flex items-center justify-center gap-2">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>{TRANSLATIONS[lang].offlineNotice}</span>
    </div>
  );
};
