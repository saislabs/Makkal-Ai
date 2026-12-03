"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { ChatMessage } from "@/types/chat";
import { getAIResponse } from "@/data/mock";
import { BrandLoader } from "@/components/shared/BrandLoader";
import { getClientAppCheckHeaders } from "@/lib/firebase/app-check-client";
import { sanitizeUrl } from "@/lib/security/sanitize";
import {
  Send,
  Trash2,
  ExternalLink,
  CheckCircle2,
  ThumbsUp,
  ThumbsDown,
  Copy,
  Check,
  ArrowRight,
  User,
  Lock,
  ShieldCheck,
} from "lucide-react";

interface VerifiedSuggestion {
  id: string;
  slug: string;
  title_en: string;
  title_ta: string;
  text_en: string;
  text_ta: string;
  verified_date: string;
  department_en: string;
}

interface AIChatInterfaceProps {
  initialQuery?: string;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome-msg",
  role: "assistant",
  content:
    "வணக்கம்! தமிழ்நாடு அரசு சேவைகள், சான்றிதழ்கள் மற்றும் நலத்திட்டங்கள் குறித்து உங்கள் கேள்விகளைத் தமிழில் அல்லது ஆங்கிலத்தில் கேட்கலாம். உங்கள் உரையாடல்கள் எதுவும் சேமிக்கப்படாது.",
  content_ta:
    "வணக்கம்! தமிழ்நாடு அரசு சேவைகள், சான்றிதழ்கள் மற்றும் நலத்திட்டங்கள் குறித்து உங்கள் கேள்விகளைத் தமிழில் அல்லது ஆங்கிலத்தில் கேட்கலாம். உங்கள் உரையாடல்கள் எதுவும் சேமிக்கப்படாது.",
  content_en:
    "Welcome! Ask any question in Tamil or English about Tamil Nadu public services, certificates, welfare schemes, fees, or required documents. Nothing you type is stored anywhere.",
  timestamp: "Live",
};

export const AIChatInterface: React.FC<AIChatInterfaceProps> = ({
  initialQuery = "",
}) => {
  const { language } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [inputValue, setInputValue] = useState(initialQuery);
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [verifiedSuggestions, setVerifiedSuggestions] = useState<VerifiedSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);
  const [feedbackState, setFeedbackState] = useState<
    Record<string, "liked" | "disliked">
  >({});

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lastInitialQueryRef = useRef<string>("");
  const uiLangAtSendRef = useRef<"en" | "ta">(language);
  const [userToggledAfterReply, setUserToggledAfterReply] = useState(false);

  useEffect(() => {
    if (uiLangAtSendRef.current !== language) {
      setUserToggledAfterReply(true);
    }
  }, [language]);

  useEffect(() => {
    let active = true;
    fetch("/api/public/suggestions", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (active && json.success && Array.isArray(json.data)) {
          setVerifiedSuggestions(json.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingSuggestions(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    // Scroll only inside the chat message box after a user sends a message (never jump the page on load)
    if ((messages.length > 1 || isTyping) && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, isTyping]);

  useEffect(() => {
    const trimmed = initialQuery.trim();
    if (trimmed && trimmed !== lastInitialQueryRef.current) {
      lastInitialQueryRef.current = trimmed;
      handleSend(trimmed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const handleSend = (textToSend?: string, serviceSlug?: string) => {
    if (isTyping) return;
    const query = (textToSend || inputValue).trim();
    if (!query) return;

    uiLangAtSendRef.current = language;
    setUserToggledAfterReply(false);

    const userMsg: ChatMessage = {
      id: "usr-" + Date.now(),
      role: "user",
      content: query,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsTyping(true);

    (async () => {
      try {
        const appCheckHeaders = await getClientAppCheckHeaders();
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...appCheckHeaders },
          body: JSON.stringify({ message: query, language, serviceSlug }),
        });
        const result = await res.json().catch(() => null);
        if (res.ok && result?.success && result.data?.message) {
          setMessages((prev) => [...prev, result.data.message]);
        } else if (!res.ok) {
          const errorDetail =
            result?.message ||
            (res.status === 429
              ? language === "ta"
                ? "அதிக கோரிக்கைகள் அனுப்பப்பட்டுள்ளன. சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்."
                : "Too many requests. Please wait a moment before asking again."
              : language === "ta"
              ? "தற்போது உங்கள் கேள்வியை செயல்படுத்த முடியவில்லை. மீண்டும் முயற்சிக்கவும்."
              : "Unable to process your question right now. Please try again.");
          setMessages((prev) => [
            ...prev,
            {
              id: "err-" + Date.now(),
              role: "assistant",
              content: errorDetail,
              content_en: errorDetail,
              content_ta: errorDetail,
              timestamp: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
            },
          ]);
        } else {
          const botResponse = getAIResponse(query, language);
          setMessages((prev) => [...prev, botResponse]);
        }
      } catch {
        const botResponse = getAIResponse(query, language);
        setMessages((prev) => [...prev, botResponse]);
      } finally {
        setIsTyping(false);
      }
    })();
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard API unavailable in non-secure / headless context
    }
  };

  // Anonymous aggregate feedback only (no user query or PII ever stored on server)
  const handleFeedback = async (id: string, type: "liked" | "disliked") => {
    setFeedbackState((prev) => ({ ...prev, [id]: type }));
    try {
      const appCheckHeaders = await getClientAppCheckHeaders();
      await fetch("/api/ai/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...appCheckHeaders },
        body: JSON.stringify({ messageId: id, type }),
      });
    } catch {
      // Preserve optimistic UI selection cleanly
    }
  };

  const startNewChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setFeedbackState({});
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[440px] h-[calc(100dvh-13rem)] max-h-[680px]">
      {/* Chat Card Toolbar */}
      <div className="shrink-0 px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0">
            <Image
              src="/assets/icon-192x192.png"
              alt="MAKKAL AI Official Logo"
              width={40}
              height={40}
              className="w-full h-full object-contain rounded-full drop-shadow-[0_2px_6px_rgba(7,21,45,0.2)]"
            />
          </div>
          <div>
            <div className="font-extrabold text-sm text-[#07152D] leading-tight">
              MAKKAL <span className="text-[#008CFF]">AI</span>{" "}
              <span className="font-semibold text-slate-500">• Assistant</span>
            </div>
            <div className="text-[11px] text-slate-500 flex items-center space-x-1">
              <Lock className="w-3 h-3 text-emerald-600" />
              <span>
                {language === "ta"
                  ? "தற்காலிக அமர்வு • எந்தத் தரவும் சேமிக்கப்படாது"
                  : "Ephemeral session • No chat history stored"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={startNewChat}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50/50 text-xs font-semibold flex items-center space-x-1 transition-colors"
            title="Clear current chat"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{language === "ta" ? "அழிக்க" : "Clear"}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Message Stream */}
      <div
        ref={scrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/40 relative"
      >
        {/* Admin-Verified Suggested Questions Only */}
        {(loadingSuggestions || verifiedSuggestions.length > 0) && (
          <div className="space-y-2 max-w-4xl mx-auto">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                {language === "ta"
                  ? "சரிபார்க்கப்பட்ட சேவைகள் – பரிந்துரைக்கப்பட்ட கேள்விகள்:"
                  : "Verified Services – Suggested Questions:"}
              </span>
            </span>

            {loadingSuggestions ? (
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-8 w-44 rounded-xl bg-slate-200/70 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {verifiedSuggestions.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() =>
                      handleSend(language === "ta" ? q.text_ta : q.text_en, q.slug)
                    }
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:border-secondary hover:text-secondary text-xs font-medium shadow-sm transition-colors text-left inline-flex items-center space-x-1.5"
                  >
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                    <span>{language === "ta" ? q.text_ta : q.text_en}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Messages */}
        <div className="max-w-4xl mx-auto space-y-5">
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            const isErrorOrUnverified =
              msg.id.startsWith("err-") ||
              (!msg.verified_date && !(msg.source_citations && msg.source_citations.length > 0));
            const displayText =
              !isUser && (userToggledAfterReply || msg.id === "welcome-msg") && msg.content_ta && msg.content_en
                ? language === "ta"
                  ? msg.content_ta
                  : msg.content_en
                : msg.content;

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${
                  isUser ? "flex-row-reverse" : "flex-row"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    isUser
                      ? "bg-secondary text-white shadow-sm"
                      : ""
                  }`}
                >
                  {isUser ? (
                    <User className="w-4 h-4" />
                  ) : (
                    <Image
                      src="/assets/icon-192x192.png"
                      alt="MAKKAL AI Assistant"
                      width={32}
                      height={32}
                      className="w-full h-full object-contain rounded-full drop-shadow-[0_1px_4px_rgba(7,21,45,0.18)]"
                    />
                  )}
                </div>

                <div
                  className={`rounded-2xl p-4 sm:p-5 shadow-sm ${
                    isUser
                      ? "bg-secondary text-white rounded-tr-sm max-w-[85%] sm:max-w-[70%]"
                      : "bg-white text-slate-800 border border-slate-200/90 rounded-tl-sm max-w-[90%] sm:max-w-[80%]"
                  }`}
                >
                  <div
                    className={`text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                      isUser ? "font-medium" : "text-slate-700"
                    }`}
                  >
                    {displayText}
                  </div>

                  {!isUser &&
                    msg.suggested_actions &&
                    msg.suggested_actions.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {msg.suggested_actions.map((action, idx) => (
                          <Link
                            key={idx}
                            href={
                              action.type === "service_guide" && action.slug
                                ? `/services/${action.slug}`
                                : action.type === "scheme_info" && action.slug
                                ? `/schemes/${action.slug}`
                                : action.url || "/schemes"
                            }
                            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-secondary hover:bg-secondary-dark text-white text-xs font-bold shadow-sm transition-all"
                          >
                            <span>{action.label}</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </Link>
                        ))}
                      </div>
                    )}

                  {!isUser &&
                    msg.source_citations &&
                    msg.source_citations.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                        <span className="font-semibold text-slate-700">
                          {language === "ta"
                            ? "ஆதார இணைப்பு:"
                            : "Official Source:"}
                        </span>
                        {msg.source_citations.map((src, i) => {
                          const safeHref = sanitizeUrl(src.url);
                          if (!safeHref) return null;
                          return (
                            <a
                              key={i}
                              href={safeHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center space-x-1 text-secondary hover:underline font-semibold bg-blue-50/70 px-2 py-0.5 rounded-md border border-blue-100"
                            >
                              <span>{src.title}</span>
                              <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                            </a>
                          );
                        })}
                      </div>
                    )}

                  {!isUser && msg.id !== "welcome-msg" && (
                    <div className="mt-3 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <div
                        className={`flex items-center space-x-1.5 font-medium ${
                          isErrorOrUnverified ? "text-slate-600" : "text-emerald-700"
                        }`}
                      >
                        <CheckCircle2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isErrorOrUnverified ? "text-slate-400" : "text-emerald-600"
                          }`}
                          aria-hidden="true"
                        />
                        <span>
                          {isErrorOrUnverified
                            ? language === "ta"
                              ? "பொது பாதுகாப்பு அறிவிப்பு"
                              : "Civic Safety Notice"
                            : msg.verified_date
                            ? language === "ta"
                              ? `இந்த தகவல் ${msg.verified_date} அன்று சரிபார்க்கப்பட்டது`
                              : `Verified record (${msg.verified_date})`
                            : language === "ta"
                            ? "சரிபார்க்கப்பட்ட பொது சேவை வழிகாட்டி"
                            : "Verified Public Service Guide"}
                        </span>
                      </div>

                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, displayText)}
                          className="p-2 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
                          aria-label={language === "ta" ? "பதிலை நகலெடுக்கவும்" : "Copy response"}
                          title={language === "ta" ? "நகலெடுக்கவும்" : "Copy text"}
                        >
                          {copiedId === msg.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFeedback(msg.id, "liked")}
                          className={`p-2 rounded-md transition-colors ${
                            feedbackState[msg.id] === "liked"
                              ? "text-emerald-600 bg-emerald-50"
                              : "hover:text-emerald-600 hover:bg-slate-100"
                          }`}
                          aria-label={language === "ta" ? "பயனுள்ளதாக இருந்தது" : "Mark response as helpful"}
                          aria-pressed={feedbackState[msg.id] === "liked"}
                          title="Helpful"
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFeedback(msg.id, "disliked")}
                          className={`p-2 rounded-md transition-colors ${
                            feedbackState[msg.id] === "disliked"
                              ? "text-rose-600 bg-rose-50"
                              : "hover:text-rose-600 hover:bg-slate-100"
                          }`}
                          aria-label={language === "ta" ? "துல்லியமற்றது" : "Mark response as inaccurate"}
                          aria-pressed={feedbackState[msg.id] === "disliked"}
                          title="Not accurate"
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isTyping && (
            <div role="status" aria-live="polite" className="flex items-center space-x-3 text-slate-600 text-xs">
              <BrandLoader size="sm" />
              <div className="flex items-center space-x-1 bg-white border border-slate-200 px-4 py-2.5 rounded-2xl shadow-sm">
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce [animation-delay:0.2s]" />
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce [animation-delay:0.4s]" />
                <span className="ml-2 font-medium text-slate-600">
                  {language === "ta"
                    ? "சரிபார்க்கிறது..."
                    : "Checking government records..."}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Pinned Input Bar */}
      <div className="shrink-0 p-3 sm:p-4 bg-white border-t border-slate-200">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="max-w-4xl mx-auto w-full"
        >
          <div className="flex items-center bg-slate-50 border border-slate-300 rounded-2xl px-3.5 py-1.5 focus-within:ring-2 focus-within:ring-secondary focus-within:bg-white transition-all shadow-sm">
            <input
              type="text"
              aria-label={language === "ta" ? "உங்கள் கேள்வியை உள்ளிடவும்" : "Ask your public service question"}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={isTyping}
              placeholder={
                language === "ta"
                  ? "உங்கள் கேள்வியை கேளுங்கள்..."
                  : "Ask your question..."
              }
              className="flex-1 py-2 px-1 bg-transparent text-sm text-slate-800 placeholder-slate-500 outline-none disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={!inputValue.trim() || isTyping}
              aria-label={language === "ta" ? "செய்தி அனுப்பவும்" : "Send message"}
              className="w-9 h-9 rounded-full bg-secondary hover:bg-secondary-dark text-white flex items-center justify-center shadow-sm shrink-0 transition-transform active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
              title="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>

        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-600 mt-2 gap-1 px-1">
          <span>
            {language === "ta"
              ? "உங்கள் கேள்விகள் மற்றும் தனிநபர் விவரங்கள் எங்கும் சேமிக்கப்படுவதில்லை."
              : "Zero-retention privacy: Your queries and personal data are never stored."}
          </span>
          <span className="text-[10px] text-slate-500 font-medium shrink-0 flex items-center space-x-1">
            <span>Powered by</span>
            <strong className="text-slate-700 font-semibold tracking-wide">
              SAISNOVA Technologies
            </strong>
          </span>
        </div>
      </div>
    </div>
  );
};
