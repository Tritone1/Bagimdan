'use client';
import { useState, useRef, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { aiChat as aiChatApi } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import Link from 'next/link';
import { Send, Bot, User, Loader } from 'lucide-react';

const copy = {
  en: { greeting: "Hi! I'm your Bağımdan AI assistant 🌾 I can help you find fresh farm products and answer questions about seasonal availability. What would you like to know?", error: "Sorry, I couldn't process that. Please try again.", loginMessage: 'Please sign in to use the AI assistant', login: 'Sign in', title: 'Bağımdan AI Assistant', powered: 'Powered by Google Gemini', placeholder: 'Ask about products, recipes, farming...', suggestions: ['What dairy products are available?', 'Which products are organic?', "What is in season right now?", 'Tell me about honey varieties', 'How do I store fresh vegetables?'] },
  az: { greeting: 'Salam! Mən Bağımdan AI köməkçisiyəm 🌾 Təzə ferma məhsullarını tapmağa və mövsümi mövcudluq barədə suallara cavab verməyə kömək edə bilərəm. Nə bilmək istəyirsiniz?', error: 'Sorğunuzu emal etmək mümkün olmadı. Yenidən cəhd edin.', loginMessage: 'AI köməkçidən istifadə etmək üçün daxil olun', login: 'Daxil ol', title: 'Bağımdan AI köməkçi', powered: 'Google Gemini ilə işləyir', placeholder: 'Məhsul, resept və əkinçilik barədə soruşun...', suggestions: ['Hansı süd məhsulları mövcuddur?', 'Hansı məhsullar orqanikdir?', 'Hazırda hansı məhsullar mövsümidir?', 'Bal növləri haqqında danış', 'Təzə tərəvəzləri necə saxlamalıyam?'] },
  ru: { greeting: 'Здравствуйте! Я ИИ-помощник Bağımdan 🌾 Помогу найти свежие фермерские продукты и отвечу на вопросы о сезонности. Что вы хотите узнать?', error: 'Не удалось обработать запрос. Попробуйте ещё раз.', loginMessage: 'Войдите, чтобы использовать ИИ-помощника', login: 'Войти', title: 'ИИ-помощник Bağımdan', powered: 'Работает на Google Gemini', placeholder: 'Спросите о продуктах, рецептах или фермерстве...', suggestions: ['Какие молочные продукты доступны?', 'Какие продукты органические?', 'Что сейчас в сезоне?', 'Расскажи о сортах мёда', 'Как хранить свежие овощи?'] },
};

export default function AIChatPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    { role: 'model', content: text.greeting }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text) => {
    const message = text || input.trim();
    if (!message) return;
    setInput('');

    const newMessages = [...messages, { role: 'user', content: message }];
    setMessages(newMessages);
    setLoading(true);

    const history = newMessages.slice(1).map(m => ({ role: m.role, content: m.content }));

    try {
      const { data } = await aiChatApi.send(message, history);
      setMessages(prev => [...prev, { role: 'model', content: data.response }]);
    } catch {
      setMessages(prev => [...prev, { role: 'model', content: text.error }]);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return (
    <div className="text-center py-16">
      <Bot className="w-12 h-12 text-gray-200 mx-auto mb-4" />
      <p className="mb-4">{text.loginMessage}</p>
      <Link href={`/${locale}/login`} className="btn-primary">{text.login}</Link>
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="card overflow-hidden flex flex-col" style={{ height: 'calc(100vh - 180px)', minHeight: 500 }}>
        {/* Header */}
        <div className="flex items-center gap-3 p-4 border-b border-gray-100 bg-primary-50">
          <div className="w-10 h-10 rounded-xl bg-primary-600 flex items-center justify-center text-white">🌾</div>
          <div>
            <p className="font-semibold text-gray-900">{text.title}</p>
            <p className="text-xs text-gray-500">{text.powered}</p>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-sm ${msg.role === 'user' ? 'bg-primary-600 text-white' : 'bg-gray-100'}`}>
                {msg.role === 'user' ? <User className="w-4 h-4" /> : '🌾'}
              </div>
              <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${msg.role === 'user' ? 'bg-primary-600 text-white rounded-tr-none' : 'bg-gray-100 text-gray-800 rounded-tl-none'}`}>
                {msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm">🌾</div>
              <div className="bg-gray-100 rounded-2xl rounded-tl-none px-4 py-3">
                <Loader className="w-4 h-4 animate-spin text-gray-400" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggestions */}
        {messages.length <= 1 && (
          <div className="px-4 pb-2 flex flex-wrap gap-2">
            {text.suggestions.map((s, i) => (
              <button key={i} onClick={() => sendMessage(s)} className="text-xs bg-primary-50 text-primary-700 px-3 py-1.5 rounded-full hover:bg-primary-100 transition-colors">
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-gray-100">
          <form onSubmit={e => { e.preventDefault(); sendMessage(); }} className="flex gap-2">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder={text.placeholder}
              className="flex-1 input text-sm py-2.5"
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()} className="btn-primary p-2.5 !px-3">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
