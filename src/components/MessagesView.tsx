import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, MessageSquare, Send } from 'lucide-react';
import { Conversation, Language, SellerProfile } from '../types';
import { TRANSLATIONS } from '../i18n';
import { formatRelativeDate } from '../utils/format';

interface MessagesViewProps {
  lang: Language;
  currentUser: SellerProfile;
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string | null) => void;
  onSendMessage: (conversationId: string, text: string) => Promise<boolean>;
  onOpenListing: (listingId: string) => void;
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  lang,
  currentUser,
  conversations,
  activeConversationId,
  onSelectConversation,
  onSendMessage,
  onOpenListing,
}) => {
  const t = TRANSLATIONS[lang];
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const userConversations = conversations
    .filter((c) => c.buyerId === currentUser.id || c.sellerId === currentUser.id)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const active =
    userConversations.find((c) => c.id === activeConversationId) ?? null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [active?.messages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !draft.trim() || sending) return;
    const text = draft.trim();
    setSending(true);
    setSendError(null);
    try {
      const ok = await onSendMessage(active.id, text);
      if (ok) {
        setDraft('');
      } else {
        setSendError(
          lang === 'bm'
            ? 'Bataki ma se ka ci. A lajɛ kokura.'
            : 'Échec de l’envoi du message. Vérifiez votre connexion et réessayez.'
        );
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 pt-6 pb-10">
      <h1 className="font-display text-2xl font-bold text-[#14221A] mb-5">{t.messagesTitle}</h1>

      {userConversations.length === 0 ? (
        <div className="bg-white border border-[#DDE4DD] rounded-2xl p-10 text-center">
          <MessageSquare className="w-8 h-8 text-[#146C43] mx-auto mb-3" />
          <p className="text-sm text-[#4A5D52] max-w-md mx-auto">{t.messagesEmpty}</p>
        </div>
      ) : (
        <div className="bg-white border border-[#DDE4DD] rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[460px]">
          {/* List */}
          <div
            className={`md:col-span-5 border-r border-[#DDE4DD] divide-y divide-[#F0F4F0] ${
              active ? 'hidden md:block' : 'block'
            }`}
          >
            {userConversations.map((conv) => {
              const isBuyer = conv.buyerId === currentUser.id;
              const otherName = isBuyer ? conv.sellerName : conv.buyerName;
              const isUnread = isBuyer ? Boolean(conv.unreadByBuyer) : Boolean(conv.unreadBySeller);
              const lastMsg = conv.messages[conv.messages.length - 1];
              const isSelected = active?.id === conv.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onSelectConversation(conv.id)}
                  className={`w-full p-4 text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#E7F3EC]'
                      : isUnread
                      ? 'bg-[#F3FAF6] hover:bg-[#E7F3EC]/70'
                      : 'hover:bg-[#F6F8F5]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 min-w-0">
                      {isUnread && (
                        <span
                          className="w-2.5 h-2.5 rounded-full bg-[#146C43] shrink-0"
                          aria-label="Message non lu"
                        />
                      )}
                      <span
                        className={`text-sm text-[#14221A] truncate ${
                          isUnread ? 'font-bold' : 'font-semibold'
                        }`}
                      >
                        {otherName}
                      </span>
                    </span>
                    <span className="text-xs text-[#4A5D52] shrink-0">
                      {formatRelativeDate(conv.updatedAt, lang)}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[#146C43] mt-0.5 truncate">
                    {conv.listingTitle}
                  </div>
                  {lastMsg && (
                    <div
                      className={`text-xs mt-1 truncate ${
                        isUnread ? 'font-semibold text-[#14221A]' : 'text-[#4A5D52]'
                      }`}
                    >
                      {lastMsg.text}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Chat */}
          <div
            className={`md:col-span-7 flex flex-col ${
              active ? 'flex' : 'hidden md:flex'
            }`}
          >
            {active ? (
              <>
                <div className="p-4 border-b border-[#DDE4DD] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => onSelectConversation(null)}
                      className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-[#F6F8F5] cursor-pointer"
                      aria-label={t.back}
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#14221A] truncate">
                        {active.buyerId === currentUser.id
                          ? active.sellerName
                          : active.buyerName}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenListing(active.listingId)}
                        className="text-xs font-medium text-[#146C43] hover:underline truncate block max-w-[260px] cursor-pointer"
                      >
                        {active.listingTitle}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[380px] bg-[#F6F8F5]">
                  {active.messages.map((msg) => {
                    const isMine = msg.senderId === currentUser.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[82%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                            isMine
                              ? 'bg-[#146C43] text-white rounded-br-md'
                              : 'bg-white border border-[#DDE4DD] text-[#14221A] rounded-bl-md'
                          }`}
                        >
                          <p>{msg.text}</p>
                          <div
                            className={`text-[10px] mt-1 ${
                              isMine ? 'text-white/75' : 'text-[#4A5D52]'
                            }`}
                          >
                            {new Date(msg.createdAt).toLocaleString('fr-FR', {
                              day: '2-digit',
                              month: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={endRef} />
                </div>

                {sendError && (
                  <div className="px-4 py-2 bg-[#FEF2F2] border-t border-[#FECACA] text-xs font-medium text-[#991B1B]">
                    {sendError}
                  </div>
                )}

                <form
                  onSubmit={(e) => void handleSubmit(e)}
                  className="p-3 bg-white border-t border-[#DDE4DD] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={t.writeMessagePlaceholder}
                    maxLength={2000}
                    className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm text-[#14221A] focus:outline-none focus:ring-2 focus:ring-[#146C43]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="min-h-[46px] px-5 rounded-xl bg-[#146C43] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#0F5333] disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">{sending ? '…' : t.send}</span>
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-8 text-sm text-[#4A5D52]">
                {lang === 'bm'
                  ? 'Bataki dɔ sugandi kɔrɔla.'
                  : 'Sélectionnez une conversation pour lire les messages.'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
