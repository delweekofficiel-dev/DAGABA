import React from 'react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Language } from '../types';
import { TRANSLATIONS } from '../i18n';

interface RoadmapViewProps {
  lang: Language;
  onBack: () => void;
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({ lang, onBack }) => {
  const t = TRANSLATIONS[lang];

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 pt-5 pb-12 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-semibold text-[#14221A] hover:bg-white cursor-pointer"
      >
        <ArrowLeft className="w-5 h-5" />
        <span>{t.back}</span>
      </button>

      <div className="bg-white border border-[#DDE4DD] rounded-2xl p-6 md:p-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#14221A]">
            {t.roadmapTitle}
          </h1>
          <p className="mt-2 text-sm text-[#4A5D52] leading-relaxed">
            Dagaba est lancé étape par étape pour rester simple, fiable et rapide sur les réseaux mobiles au Mali.
          </p>
        </div>

        <div className="divide-y divide-[#F0F4F0]">
          <div className="py-5 first:pt-0">
            <div className="text-xs font-semibold text-[#146C43]">Active maintenant</div>
            <h2 className="font-display text-lg font-bold text-[#14221A] mt-1">
              Phase 1 · Version simple et contact direct
            </h2>
            <p className="mt-2 text-sm text-[#4A5D52] leading-relaxed">
              Inscription simple par e-mail et mot de passe (Supabase Auth), publication d’annonces avec photos compressées et prix en FCFA (à l’unité ou par lot), recherche et filtres par ville/race/prix, favoris, messages internes en temps réel, signalements et contact direct par appel ou WhatsApp. Aucun paiement en ligne dans cette phase.
            </p>
            <div className="mt-2 text-xs font-medium text-[#14221A]">
              Catégories ouvertes : Chèvres · Moutons · Bœufs · Poulets · Lapins · Autres animaux
            </div>
          </div>

          <div className="py-5">
            <div className="text-xs font-medium text-[#4A5D52]">À venir</div>
            <h2 className="font-display text-lg font-bold text-[#14221A] mt-1">
              Phase 2 · Paiement mobile sécurisé et séquestre
            </h2>
            <p className="mt-2 text-sm text-[#4A5D52] leading-relaxed">
              Intégration Orange Money et Moov Money via agrégateur sécurisé côté serveur, blocage des fonds jusqu’à confirmation de réception, avis et notes vendeurs, et vérification d’identité officielle pour le badge « Vendeur vérifié ».
            </p>
          </div>

          <div className="py-5 last:pb-0">
            <div className="text-xs font-medium text-[#4A5D52]">À venir</div>
            <h2 className="font-display text-lg font-bold text-[#14221A] mt-1">
              Phase 3 · Livraison, litiges et nouvelles catégories
            </h2>
            <p className="mt-2 text-sm text-[#4A5D52] leading-relaxed">
              Transporteurs partenaires avec suivi de commande, gestion des litiges sous 24 heures, animaux de compagnie, et ouverture éventuelle des reptiles / animaux exotiques uniquement avec permis obligatoire et validation manuelle par un administrateur.
            </p>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-[#FEF9EC] border border-[#F2DFB3] flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#92400E] shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm text-[#4A3B12]">
            <div className="font-bold">{t.citesWarningTitle}</div>
            <p className="leading-relaxed">
              Les espèces protégées ou menacées (liste CITES et lois de la République du Mali), la maltraitance animale, les fausses annonces et le trafic sont strictement interdits sur Dagaba. Tout utilisateur peut signaler une annonce suspecte.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
