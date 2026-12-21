import React, { useRef, useState } from 'react';
import {
  Bot,
  Mic,
  MicOff,
  Send,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import type { LanguageCode } from '../types/transit';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  provider?: string;
  isError?: boolean;
}

interface AiAssistantProps {
  language: LanguageCode;
  voiceMuted: boolean;
}

const LANG_TO_BCP47: Record<string, string> = {
  en: 'en-IN',
  kn: 'kn-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  ml: 'ml-IN',
  mr: 'mr-IN',
  bn: 'bn-IN',
};

const SUGGESTIONS = [
  'Find buses from Whitefield to Majestic',
  'Nearest metro station to Indiranagar',
  'Fastest route to Electronic City',
  'How do I reach Devanahalli airport?',
];

export const AiAssistant: React.FC<AiAssistantProps> = ({ language, voiceMuted }) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceGender, setVoiceGender] = useState<'female' | 'male'>(() => {
    try {
      return (localStorage.getItem('nammayana_voice_gender') as 'female' | 'male') || 'female';
    } catch {
      return 'female';
    }
  });
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! Ask me about Bengaluru BMTC buses, Namma Metro, or routes to Whitefield, Electronic City, Devanahalli, Hoskote & more.',
    },
  ]);

  const recognitionRef = useRef<any>(null);

  const handleGenderChange = (gender: 'female' | 'male') => {
    setVoiceGender(gender);
    try {
      localStorage.setItem('nammayana_voice_gender', gender);
    } catch {
      // ignore
    }
  };

  const speak = (text: string) => {
    if (voiceMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const targetLang = LANG_TO_BCP47[language] || 'en-IN';
    utter.lang = targetLang;
    const voices = window.speechSynthesis.getVoices();
    const langVoices = voices.filter((v) =>
      v.lang.toLowerCase().startsWith(targetLang.split('-')[0])
    );
    const pool = langVoices.length ? langVoices : voices;
    const preferred = pool.find((v) => {
      const n = v.name.toLowerCase();
      return voiceGender === 'female'
        ? n.includes('female') || n.includes('zira') || n.includes('samantha') || n.includes('heera')
        : n.includes('male') || n.includes('david') || n.includes('ravi') || n.includes('mark');
    });
    if (preferred) utter.voice = preferred;
    utter.pitch = voiceGender === 'female' ? 1.1 : 0.88;
    utter.rate = 1.0;
    window.speechSynthesis.speak(utter);
  };

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || loading) return;

    const userMsg: Message = { id: `u-${Date.now()}`, role: 'user', text: query };
    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput('');
    setLoading(true);

    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL || '';
      const res = await fetch(`${apiBase}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text: data.error || 'AI service is currently unavailable.',
            isError: true,
          },
        ]);
        return;
      }
      const reply = String(data.reply || 'No response received.');
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: reply, provider: data.provider },
      ]);
      speak(reply);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'Could not reach the AI backend. Normal route planning and the 3D map still work.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleListening = () => {
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'Voice recognition is not supported in this browser.',
          isError: true,
        },
      ]);
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = LANG_TO_BCP47[language] || 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e: any) => {
      const transcript = e.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInput(transcript);
        sendMessage(transcript);
      }
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <>
      {/* Floating AI Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open NammaYana AI Assistant"
          className="nb-btn fixed bottom-20 right-4 z-50 inline-flex items-center gap-2 rounded-full bg-[#18132B] px-4 py-3 text-xs font-extrabold text-[#FFCC29] lg:bottom-6 lg:right-6"
        >
          <Bot className="h-4 w-4" />
          <span className="hidden sm:inline">NammaYana AI</span>
        </button>
      )}

      {/* Floating Chat Drawer */}
      {open && (
        <div className="nb-card-lg fixed bottom-20 right-3 z-50 flex h-[500px] max-h-[75dvh] w-[calc(100vw-1.5rem)] max-w-[380px] flex-col overflow-hidden rounded-3xl bg-white lg:bottom-6 lg:right-6">
          {/* Header */}
          <div className="flex items-center justify-between border-b-2 border-[#18132B] bg-[#FFCC29] px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#18132B] bg-[#18132B] text-[#FFCC29]">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <p className="font-display text-sm font-extrabold text-[#18132B]">
                  NammaYana AI
                </p>
                <p className="text-[10px] font-bold text-[#18132B]/75">
                  Gemini free tier · Groq fallback
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMessages([messages[0]])}
                title="Clear conversation"
                className="rounded-lg border-2 border-[#18132B] bg-white p-1.5 text-[#18132B]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close"
                className="rounded-lg border-2 border-[#18132B] bg-white p-1.5 text-[#18132B]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Voice Gender Bar */}
          <div className="flex items-center justify-between border-b border-[#18132B]/15 bg-[#FFF8EB] px-3 py-1.5 text-[11px] font-bold text-[#18132B]">
            <span className="inline-flex items-center gap-1">
              <Volume2 className="h-3.5 w-3.5" /> Voice:
            </span>
            <div className="flex items-center gap-1">
              {(['female', 'male'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleGenderChange(g)}
                  className={`rounded-full border border-[#18132B] px-2.5 py-0.5 text-[10px] font-extrabold capitalize ${
                    voiceGender === g ? 'bg-[#18132B] text-[#FFCC29]' : 'bg-white text-[#18132B]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#FFF8EB]/60 p-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl border-2 border-[#18132B] px-3 py-2 text-xs font-medium ${
                    m.role === 'user'
                      ? 'bg-[#2B50EC] text-white'
                      : m.isError
                        ? 'bg-red-50 text-red-900'
                        : 'bg-white text-[#18132B]'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.text}</p>
                  {m.provider && (
                    <p className="mt-1 text-[9px] font-bold uppercase opacity-60">
                      via {m.provider}
                    </p>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs font-bold text-[#4E4765]">Thinking...</div>
            )}
          </div>

          {/* Suggestions */}
          {messages.length <= 2 && (
            <div className="flex gap-1.5 overflow-x-auto border-t border-[#18132B]/15 bg-white px-3 py-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sendMessage(s)}
                  className="shrink-0 rounded-full border border-[#18132B] bg-[#FFF3D1] px-2.5 py-1 text-[10px] font-bold text-[#18132B]"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-1.5 border-t-2 border-[#18132B] bg-white p-2.5"
          >
            <button
              type="button"
              onClick={toggleListening}
              title="Voice search"
              className={`nb-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                listening ? 'bg-[#FF5A36] text-white' : 'bg-[#FFF3D1] text-[#18132B]'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about buses, metro, routes..."
              className="min-w-0 flex-1 rounded-xl border-2 border-[#18132B] bg-[#FFF8EB] px-3 py-1.5 text-xs font-semibold text-[#18132B] outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="nb-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFCC29] text-[#18132B] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
