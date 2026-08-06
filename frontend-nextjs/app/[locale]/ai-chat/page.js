'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowUpRight, Bot, Leaf, LoaderCircle, Search, Send, Sparkles, User } from 'lucide-react';
import { aiChat as aiChatApi, mediaUrl } from '../../../lib/api';
import { localizedProductName, localizedUnit } from '../../../lib/localization';

const copy = {
  en: {
    access: 'No account required',
    confirmCorrection: 'Yes, search', dismissCorrection: "No, I'll rewrite it",
    greeting: "Hi! I'm Bağımdan's marketplace assistant. Tell me what you need, your budget, location, or whether you want retail or wholesale, and I'll find matching listings.",
    error: "I couldn't process that request. Please try again.",
    loginMessage: 'Sign in to use the AI marketplace assistant and keep your conversations private.',
    login: 'Sign in', title: 'Bağımdan AI Assistant', powered: 'Searches the live Bağımdan catalogue',
    placeholder: 'Example: Find organic honey under 20 ₼...',
    suggestions: ['Find organic vegetables under 10 ₼', 'Show wholesale dairy products', 'Which seasonal products are available?', 'I need fresh honey', 'Show the newest farm products'],
    matching: 'Matching listings', view: 'View listing', browse: 'Browse all listings', noPrice: 'Open to offers',
    retail: 'Retail', wholesale: 'Wholesale', both: 'Retail + wholesale', send: 'Send message',
  },
  az: {
    access: 'Hesab tələb olunmur',
    confirmCorrection: 'Bəli, axtar', dismissCorrection: 'Xeyr, yenidən yazacağam',
    greeting: 'Salam! Mən Bağımdanın bazar köməkçisiyəm. Məhsulu, büdcəni, məkanı və ya pərakəndə/topdan istəyinizi yazın, uyğun elanları tapım.',
    error: 'Sorğunu emal etmək mümkün olmadı. Yenidən cəhd edin.',
    loginMessage: 'AI bazar köməkçisindən istifadə etmək və söhbətlərinizi məxfi saxlamaq üçün daxil olun.',
    login: 'Daxil ol', title: 'Bağımdan AI köməkçisi', powered: 'Bağımdanın canlı elan kataloqunda axtarır',
    placeholder: 'Məsələn: 20 ₼-dək orqanik bal tap...',
    suggestions: ['10 ₼-dək orqanik tərəvəz tap', 'Topdan süd məhsullarını göstər', 'Hansı mövsümi məhsullar mövcuddur?', 'Mənə təzə bal lazımdır', 'Ən yeni ferma məhsullarını göstər'],
    matching: 'Uyğun elanlar', view: 'Elana bax', browse: 'Bütün elanlara bax', noPrice: 'Təkliflərə açıq',
    retail: 'Pərakəndə', wholesale: 'Topdan', both: 'Pərakəndə + topdan', send: 'Mesajı göndər',
  },
  ru: {
    access: 'Регистрация не требуется',
    confirmCorrection: 'Да, искать', dismissCorrection: 'Нет, я напишу заново',
    greeting: 'Здравствуйте! Я маркетплейс-помощник Bağımdan. Укажите товар, бюджет, местоположение или розничный/оптовый формат — я найду подходящие объявления.',
    error: 'Не удалось обработать запрос. Попробуйте ещё раз.',
    loginMessage: 'Войдите, чтобы использовать ИИ-помощника и сохранять конфиденциальность переписки.',
    login: 'Войти', title: 'ИИ-помощник Bağımdan', powered: 'Ищет в актуальном каталоге Bağımdan',
    placeholder: 'Например: найди органический мёд до 20 ₼...',
    suggestions: ['Найди органические овощи до 10 ₼', 'Покажи молочные продукты оптом', 'Какие сезонные продукты доступны?', 'Мне нужен свежий мёд', 'Покажи новейшие фермерские продукты'],
    matching: 'Подходящие объявления', view: 'Открыть объявление', browse: 'Все объявления', noPrice: 'Открыт к предложениям',
    retail: 'Розница', wholesale: 'Опт', both: 'Розница + опт', send: 'Отправить сообщение',
  },
};

export default function AIChatPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const [messages, setMessages] = useState([{ role: 'model', content: text.greeting }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async preset => {
    const message = typeof preset === 'string' ? preset.trim() : input.trim();
    if (!message || loading) return;

    const history = messages.slice(1).map(item => ({ role: item.role, content: item.content }));
    setInput('');
    setMessages(previous => [...previous, { role: 'user', content: message }]);
    setLoading(true);

    try {
      const { data } = await aiChatApi.send(message, history, locale);
      setMessages(previous => [...previous, {
        role: 'model',
        content: data.response,
        products: Array.isArray(data.products) ? data.products : [],
        catalogLink: data.catalogLink,
        clarification: data.clarification || null,
      }]);
    } catch (error) {
      setMessages(previous => [...previous, {
        role: 'model',
        content: error.response?.data?.error || text.error,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const dismissClarification = index => {
    setMessages(previous => previous.map((message, messageIndex) => (
      messageIndex === index ? { ...message, clarification: null } : message
    )));
    inputRef.current?.focus();
  };

  const confirmClarification = (index, query) => {
    dismissClarification(index);
    sendMessage(query);
  };

  return (
    <main className="mx-auto max-w-[1040px] px-4 py-6 sm:px-6 lg:py-8">
      <section className="flex min-h-[620px] flex-col overflow-hidden rounded-3xl border border-[#cad6ca] bg-[#fffefa] shadow-[0_18px_55px_rgba(23,63,53,0.10)] lg:h-[calc(100vh-136px)]">
        <header className="flex items-center gap-3 border-b border-[#d6dfd5] bg-[#e6eee6] px-4 py-4 sm:px-6">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#173f35] text-[#e6b857]"><Sparkles className="h-5 w-5" /></span>
          <div className="min-w-0">
            <h1 className="truncate font-black text-[#25342f]">{text.title}</h1>
            <p className="flex items-center gap-1.5 truncate text-xs font-semibold text-[#65736c]"><Search className="h-3.5 w-3.5" /> {text.powered}</p>
          </div>
          <span className="ml-auto hidden shrink-0 rounded-full border border-[#b8cab9] bg-white/70 px-3 py-1.5 text-xs font-bold text-[#35634e] sm:inline-flex">
            {text.access}
          </span>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto bg-[#f8f5ed] p-4 sm:p-6" aria-live="polite">
          {messages.map((message, index) => (
            <ChatMessage
              key={`${message.role}-${index}`}
              message={message}
              locale={locale}
              text={text}
              onConfirm={() => confirmClarification(index, message.clarification?.query)}
              onDismiss={() => dismissClarification(index)}
            />
          ))}

          {loading && (
            <div className="flex items-start gap-3">
              <Avatar role="model" />
              <div className="rounded-2xl rounded-tl-sm border border-[#d9dfd6] bg-white px-4 py-3 text-[#65736c] shadow-sm">
                <LoaderCircle className="h-5 w-5 animate-spin" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {messages.length === 1 && (
          <div className="flex gap-2 overflow-x-auto border-t border-[#e2e6df] bg-[#fffefa] px-4 py-3 sm:flex-wrap sm:px-6">
            {text.suggestions.map(suggestion => (
              <button
                key={suggestion}
                type="button"
                onClick={() => sendMessage(suggestion)}
                className="shrink-0 rounded-full border border-[#cad6ca] bg-[#edf3ea] px-3 py-2 text-xs font-bold text-[#285247] transition hover:border-[#8fa397] hover:bg-[#e1ece0]"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={event => { event.preventDefault(); sendMessage(); }}
          className="flex gap-2 border-t border-[#d6dfd5] bg-[#fffefa] p-4 sm:px-6"
        >
          <input
            ref={inputRef}
            value={input}
            onChange={event => setInput(event.target.value)}
            placeholder={text.placeholder}
            maxLength={1500}
            className="h-12 min-w-0 flex-1 rounded-xl border border-[#cad4c8] bg-white px-4 text-sm text-[#25342f] outline-none placeholder:text-[#929c96] focus:border-[#173f35] focus:ring-2 focus:ring-[#173f35]/10"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#173f35] text-white transition hover:bg-[#0f3129] disabled:cursor-not-allowed disabled:opacity-45"
            aria-label={text.send}
          >
            <Send className="h-5 w-5" />
          </button>
        </form>
      </section>
    </main>
  );
}

function ChatMessage({ message, locale, text, onConfirm, onDismiss }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <Avatar role={message.role} />
      <div className={`max-w-[88%] ${isUser ? 'sm:max-w-[70%]' : 'w-full sm:max-w-[86%]'}`}>
        <div className={`rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm ${isUser ? 'rounded-tr-sm bg-[#173f35] text-white' : 'rounded-tl-sm border border-[#d9dfd6] bg-white text-[#33443c]'}`}>
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>

        {!isUser && message.clarification && (
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={onConfirm} className="rounded-xl bg-[#173f35] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#0f3129]">
              {text.confirmCorrection}
            </button>
            <button type="button" onClick={onDismiss} className="rounded-xl border border-[#cad6ca] bg-white px-4 py-2 text-xs font-bold text-[#4f5f57] transition hover:border-[#8fa397]">
              {text.dismissCorrection}
            </button>
          </div>
        )}

        {!isUser && message.products?.length > 0 && (
          <div className="mt-3 rounded-2xl border border-[#d9dfd6] bg-white p-3 shadow-sm sm:p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-sm font-black text-[#25342f]"><Leaf className="h-4 w-4 text-[#35634e]" /> {text.matching}</h2>
              {message.catalogLink && <Link href={message.catalogLink} className="shrink-0 text-xs font-bold text-[#35634e] hover:underline">{text.browse}</Link>}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {message.products.map(product => (
                <RecommendationCard key={product.id} product={product} locale={locale} text={text} />
              ))}
            </div>
          </div>
        )}

        {!isUser && !message.products?.length && message.catalogLink && (
          <Link href={message.catalogLink} className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#35634e] hover:underline">
            {text.browse} <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}

function Avatar({ role }) {
  const isUser = role === 'user';
  return (
    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${isUser ? 'bg-[#e6b857] text-[#173f35]' : 'bg-[#dfe9df] text-[#285247]'}`}>
      {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
    </span>
  );
}

function RecommendationCard({ product, locale, text }) {
  const productName = localizedProductName(product, locale);
  const price = product.price == null
    ? text.noPrice
    : `${new Intl.NumberFormat(locale === 'az' ? 'az-AZ' : locale === 'ru' ? 'ru-RU' : 'en-US', { maximumFractionDigits: 2 }).format(Number(product.price))} ₼`;
  const mode = product.sale_mode === 'WHOLESALE'
    ? text.wholesale
    : product.sale_mode === 'BOTH'
      ? text.both
      : text.retail;

  return (
    <Link href={product.link || `/${locale}/products/${product.id}`} className="group flex min-w-0 gap-3 rounded-xl border border-[#e0e5dd] bg-[#fffefa] p-2 transition hover:border-[#9daf9f] hover:shadow-sm">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#dfe9df]">
        {product.image_url ? (
          <Image src={mediaUrl(product.image_url)} alt={productName} fill sizes="80px" className="object-cover transition group-hover:scale-105" />
        ) : (
          <span className="grid h-full place-items-center text-[#35634e]"><Leaf className="h-7 w-7" /></span>
        )}
      </div>
      <div className="min-w-0 flex-1 py-0.5">
        <span className="inline-flex rounded-md bg-[#edf3ea] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-[#35634e]">{mode}</span>
        <h3 className="mt-1 line-clamp-2 text-xs font-bold leading-4 text-[#25342f]">{productName}</h3>
        <div className="mt-1 flex items-end justify-between gap-2">
          <p className="truncate text-sm font-black text-[#173f35]">{price}{product.price != null && <span className="text-[10px] font-semibold text-[#7a8780]"> / {localizedUnit(product.unit, locale)}</span>}</p>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-[#6f7e76] transition group-hover:text-[#173f35]" aria-label={text.view} />
        </div>
      </div>
    </Link>
  );
}
