import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { Language, MALI_CITIES, UserRole } from '../types';
import { isSupabaseConfigured, supabaseConfigError } from '../lib/supabase';
import {
  requestPasswordReset,
  signInWithSupabase,
  signUpWithSupabase,
  translateAuthError,
  updatePassword,
} from '../services/supabaseService';
import { cleanMaliPhone } from '../utils/format';

export type AuthMode = 'login' | 'signup' | 'forgot' | 'update-password';

interface AuthViewProps {
  lang: Language;
  initialMode?: AuthMode;
  onAuthenticated: (userId: string) => void;
  onPasswordUpdated?: () => void;
  onCancel: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  lang,
  initialMode = 'login',
  onAuthenticated,
  onPasswordUpdated,
  onCancel,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [farmName, setFarmName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Bamako');
  const [role, setRole] = useState<Exclude<UserRole, 'admin'>>('seller');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!isSupabaseConfigured) {
      setError(supabaseConfigError ?? 'Supabase n’est pas encore configuré.');
      return;
    }

    if (mode === 'forgot') {
      if (!email.trim()) {
        setError(lang === 'bm' ? 'I ka imɛli sɛbɛn.' : 'Veuillez saisir votre adresse e-mail.');
        return;
      }
      setSubmitting(true);
      try {
        await requestPasswordReset(email);
        setInfoMessage(
          lang === 'bm'
            ? 'Dɔnkunfɛn yɛlɛmali liyɛn cira i ka imɛli la.'
            : 'Si un compte correspond à cette adresse, un lien de réinitialisation du mot de passe a été envoyé.'
        );
      } catch (err) {
        const raw = err instanceof Error ? err.message : 'Erreur lors de la demande.';
        setError(translateAuthError(raw, lang));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'update-password') {
      if (password.length < 8) {
        setError(
          lang === 'bm'
            ? 'Dɔnkunfɛn ka kan ka kɛ sigininw 8 ye.'
            : 'Le nouveau mot de passe doit contenir au moins 8 caractères.'
        );
        return;
      }
      if (password !== confirmPassword) {
        setError(
          lang === 'bm'
            ? 'Dɔnkunfɛnw tɛ kelen ye.'
            : 'Les deux mots de passe ne correspondent pas.'
        );
        return;
      }
      setSubmitting(true);
      try {
        await updatePassword(password);
        setPassword('');
        setConfirmPassword('');
        setInfoMessage(
          lang === 'bm'
            ? 'I ka dɔnkunfɛn kura marala.'
            : 'Votre mot de passe a été mis à jour.'
        );
        onPasswordUpdated?.();
      } catch (err) {
        const raw = err instanceof Error ? err.message : 'Erreur lors de la mise à jour.';
        setError(translateAuthError(raw, lang));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!email.trim() || password.length < 8) {
      setError(
        lang === 'bm'
          ? 'Imɛli ani dɔnkunfɛn (sigininw 8) sɛbɛn ka ɲɛ.'
          : 'Veuillez saisir un email valide et un mot de passe d’au moins 8 caractères.'
      );
      return;
    }

    if (mode === 'signup' && phone.trim() && cleanMaliPhone(phone).length !== 8) {
      setError(
        lang === 'bm'
          ? 'Telefɔni nimɔrɔ 8 sɛbɛn (+223 kɔfɛ).'
          : 'Le numéro malien (+223) doit contenir 8 chiffres.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const userId = await signInWithSupabase(email, password);
        onAuthenticated(userId);
      } else {
        const res = await signUpWithSupabase({
          email,
          password,
          name,
          farmName,
          phone,
          city,
          role,
        });
        if (res.hasSession && res.userId) {
          onAuthenticated(res.userId);
        } else {
          setError(
            lang === 'bm'
              ? '« Confirm email » bɛ sen na Supabase kɔnɔ. A datugu Authentication → Providers → Email la.'
              : 'Compte créé, mais aucune session immédiate n’a été ouverte : désactivez « Confirm email » dans Supabase Dashboard → Authentication → Providers → Email.'
          );
        }
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Erreur d’authentification.';
      setError(translateAuthError(raw, lang));
    } finally {
      setSubmitting(false);
    }
  };

  const heading =
    mode === 'login'
      ? lang === 'bm'
        ? 'Don i ka Dagaba kɔnti la'
        : 'Connexion à Dagaba'
      : mode === 'signup'
      ? lang === 'bm'
        ? 'Kɔnti kura da'
        : 'Créer un compte Dagaba'
      : mode === 'forgot'
      ? lang === 'bm'
        ? 'Dɔnkunfɛn ɲinɛna'
        : 'Mot de passe oublié'
      : lang === 'bm'
      ? 'Dɔnkunfɛn kura'
      : 'Nouveau mot de passe';

  return (
    <div className="max-w-md mx-auto px-4 pt-8 pb-16">
      <div className="bg-white border border-[#DDE4DD] rounded-2xl p-6 md:p-8 space-y-5">
        <div className="w-12 h-12 rounded-xl bg-[#E7F3EC] text-[#146C43] flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>

        <div>
          <h1 className="font-display text-2xl font-bold text-[#14221A]">{heading}</h1>
          <p className="mt-2 text-sm text-[#4A5D52] leading-relaxed">
            {mode === 'signup'
              ? lang === 'bm'
                ? 'I ka kɔnti da ni imɛli ni dɔnkunfɛn dɔrɔn ye ka don a kɔnɔ joona.'
                : 'Créez votre compte avec votre e-mail et votre mot de passe pour accéder directement à Dagaba.'
              : mode === 'forgot'
              ? lang === 'bm'
                ? 'I ka imɛli sɛbɛn ka dɔnkunfɛn yɛlɛmali liyɛn sɔrɔ.'
                : 'Indiquez votre adresse e-mail pour recevoir un lien de réinitialisation.'
              : lang === 'bm'
              ? 'Kɔnti lakanalen Supabase Auth fɛ ka baganw bila, ka u mara ani ka batakiw ci.'
              : 'Authentification sécurisée Supabase Auth pour gérer vos annonces, favoris et messages.'}
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="p-4 rounded-xl bg-[#FEF9EC] border border-[#F2DFB3] flex items-start gap-2.5 text-sm text-[#4A3B12]">
            <AlertCircle className="w-5 h-5 text-[#92400E] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">Connexion Supabase non configurée</div>
              <p className="text-xs mt-1 leading-relaxed">
                Ajoutez <code>VITE_SUPABASE_URL</code> et <code>VITE_SUPABASE_ANON_KEY</code> dans{' '}
                <code>.env.local</code> (ou dans les Secrets du projet).
              </p>
            </div>
          </div>
        )}

        {(mode === 'login' || mode === 'signup') && (
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F0F4F0] border border-[#DDE4DD]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setInfoMessage(null);
              }}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#146C43] shadow-sm' : 'text-[#4A5D52]'
              }`}
            >
              {lang === 'bm' ? 'Don' : 'Connexion'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
                setInfoMessage(null);
              }}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition cursor-pointer ${
                mode === 'signup' ? 'bg-white text-[#146C43] shadow-sm' : 'text-[#4A5D52]'
              }`}
            >
              {lang === 'bm' ? 'Kɔnti da' : 'Inscription'}
            </button>
          </div>
        )}

        {infoMessage && (
          <div className="p-3.5 rounded-xl bg-[#E7F3EC] border border-[#146C43]/25 flex items-start gap-2 text-sm text-[#146C43]">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <span className="leading-snug">{infoMessage}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {mode !== 'update-password' && (
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#14221A]">Email *</span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="exemple@domaine.com"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-[15px]"
                required
              />
            </label>
          )}

          {mode !== 'forgot' && (
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#14221A]">
                {mode === 'update-password'
                  ? lang === 'bm'
                    ? 'Dɔnkunfɛn kura *'
                    : 'Nouveau mot de passe *'
                  : lang === 'bm'
                  ? 'Dɔnkunfɛn *'
                  : 'Mot de passe *'}
              </span>
              <input
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                placeholder="Minimum 8 caractères"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-[15px]"
                required
              />
            </label>
          )}

          {mode === 'update-password' && (
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#14221A]">
                {lang === 'bm' ? 'Dɔnkunfɛn sɛgɛsɛgɛ *' : 'Confirmer le mot de passe *'}
              </span>
              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                placeholder="Minimum 8 caractères"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-[15px]"
                required
              />
            </label>
          )}

          {mode === 'signup' && (
            <div className="space-y-4 pt-2 border-t border-[#F0F4F0]">
              <div className="space-y-1.5">
                <span className="text-sm font-semibold text-[#14221A]">
                  {lang === 'bm' ? 'I ka baara' : 'Type de compte'}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('seller')}
                    className={`min-h-[44px] px-3 rounded-xl border text-sm font-semibold transition cursor-pointer ${
                      role === 'seller'
                        ? 'bg-[#146C43] border-[#146C43] text-white'
                        : 'bg-[#F6F8F5] border-[#DDE4DD] text-[#14221A]'
                    }`}
                  >
                    {lang === 'bm' ? 'Feerela' : 'Vendeur'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('buyer')}
                    className={`min-h-[44px] px-3 rounded-xl border text-sm font-semibold transition cursor-pointer ${
                      role === 'buyer'
                        ? 'bg-[#146C43] border-[#146C43] text-white'
                        : 'bg-[#F6F8F5] border-[#DDE4DD] text-[#14221A]'
                    }`}
                  >
                    {lang === 'bm' ? 'San-na' : 'Acheteur'}
                  </button>
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-[#4A5D52]">
                  {lang === 'bm' ? 'I tɔgɔ (n’a b’i fɛ)' : 'Nom complet (optionnel)'}
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={120}
                  placeholder="Ex : Bakary Keïta"
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm"
                />
              </label>

              {role === 'seller' && (
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-[#4A5D52]">
                    {lang === 'bm' ? 'Fɛrɛmi tɔgɔ (n’a b’i fɛ)' : 'Nom de la ferme ou boutique (optionnel)'}
                  </span>
                  <input
                    type="text"
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    maxLength={120}
                    placeholder="Ex : Ferme de Kati"
                    className="w-full min-h-[46px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm"
                  />
                </label>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-[#4A5D52]">
                    {lang === 'bm' ? 'Telefɔni (+223)' : 'Téléphone (+223, optionnel)'}
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="76 00 00 00"
                    className="w-full min-h-[46px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm tabular-nums"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-[#4A5D52]">
                    {lang === 'bm' ? 'Dugu' : 'Ville'}
                  </span>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full min-h-[46px] px-3 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm"
                  >
                    {MALI_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          )}

          {error && <p className="text-sm text-[#991B1B] font-medium leading-snug">{error}</p>}

          <button
            type="submit"
            disabled={submitting || !isSupabaseConfigured}
            className="w-full min-h-[50px] rounded-xl bg-[#146C43] text-white text-base font-semibold hover:bg-[#0F5333] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {submitting
              ? lang === 'bm'
                ? 'A bɛ taa…'
                : 'Chargement…'
              : mode === 'login'
              ? lang === 'bm'
                ? 'Don'
                : 'Se connecter'
              : mode === 'signup'
              ? lang === 'bm'
                ? 'Kɔnti kura da'
                : 'Créer mon compte'
              : mode === 'forgot'
              ? lang === 'bm'
                ? 'Liyɛn ci'
                : 'Envoyer le lien'
              : lang === 'bm'
              ? 'Dɔnkunfɛn mara'
              : 'Enregistrer le mot de passe'}
          </button>

          {mode === 'login' && (
            <button
              type="button"
              onClick={() => {
                setMode('forgot');
                setError(null);
                setInfoMessage(null);
              }}
              className="w-full min-h-[40px] text-sm font-medium text-[#146C43] hover:underline cursor-pointer"
            >
              {lang === 'bm' ? 'Dɔnkunfɛn ɲinɛna wa?' : 'Mot de passe oublié ?'}
            </button>
          )}

          {(mode === 'forgot' || mode === 'update-password') && (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setInfoMessage(null);
              }}
              className="w-full min-h-[40px] text-sm font-medium text-[#146C43] hover:underline cursor-pointer"
            >
              {lang === 'bm' ? 'Segin don yɔrɔ la' : 'Retour à la connexion'}
            </button>
          )}

          <button
            type="button"
            onClick={onCancel}
            className="w-full min-h-[44px] rounded-xl text-sm font-medium text-[#4A5D52] hover:bg-[#F6F8F5] cursor-pointer"
          >
            {lang === 'bm' ? 'Segin' : 'Retour'}
          </button>
        </form>
      </div>
    </div>
  );
};
