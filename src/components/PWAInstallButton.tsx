import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Language } from '../types';
import { TRANSLATIONS } from '../i18n';

interface PWAInstallButtonProps {
  lang: Language;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ lang, className = '' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const t = TRANSLATIONS[lang];

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-[#146C43]/25 bg-[#E7F3EC] text-[#146C43] text-sm font-semibold hover:bg-[#d5ebde] active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer ${className}`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{t.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-[#146C43]/25 bg-[#E7F3EC] text-[#146C43] text-sm font-semibold hover:bg-[#d5ebde] active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer ${className}`}
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{t.installApp}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 border border-[#DDE4DD] shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-display text-lg font-bold text-[#14221A]">
                  {lang === 'bm' ? 'Dagaba sigi iPhone kan' : 'Installer Dagaba sur iPhone'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#4A5D52] hover:bg-[#F6F8F5] cursor-pointer"
                  aria-label="Fermer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-[#4A5D52] leading-relaxed">
                <li className="flex items-center gap-2">
                  <span className="font-semibold text-[#14221A]">1.</span>
                  <span>
                    {lang === 'bm' ? 'Bouton « Tila » digi Safari la' : 'Touchez le bouton Partager dans Safari'}
                  </span>
                  <Share className="w-4 h-4 text-[#146C43] shrink-0" />
                </li>
                <li>
                  <span className="font-semibold text-[#14221A]">2. </span>
                  {lang === 'bm'
                    ? '« Sur l’écran d’accueil » sugandi.'
                    : 'Sélectionnez « Sur l’écran d’accueil ».'}
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[46px] rounded-xl bg-[#146C43] text-white text-sm font-semibold hover:bg-[#0F5333] cursor-pointer"
              >
                {lang === 'bm' ? 'A datugu' : 'Fermer'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
