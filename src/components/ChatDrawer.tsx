import React, { useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import { ChatMessage, PlayerSymbol } from '../types/game';
import { audioService } from '../services/audioService';

interface ChatDrawerProps {
  messages: ChatMessage[];
  mySymbol: PlayerSymbol;
  onSendMessage: (text: string) => void;
}

const QUICK_PHRASES = [
  'Đánh hay lắm! 👏',
  'Gà vãi lúa! 🐔',
  'Tính toán đỉnh cao 🧠',
  'Chờ tôi tí nhé ⏳',
  'Tái đấu không? ⚔️',
  'May mắn thôi! 🍀',
  'Nhanh tay lên bạn ơi ⚡'
];

export const ChatDrawer: React.FC<ChatDrawerProps> = ({
  messages,
  mySymbol,
  onSendMessage
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');

  const handleSend = (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim()) return;

    audioService.playClick();
    onSendMessage(text.trim());
    if (!textToSend) setInputText('');
  };

  return (
    <>
      {/* Floating Chat Button */}
      <button
        onClick={() => {
          audioService.playClick();
          setIsOpen(!isOpen);
        }}
        className="relative p-3 rounded-2xl bg-cyan-950/80 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-900/80 shadow-lg shadow-cyan-500/20 active:scale-95 transition-all"
        title="Trò chuyện"
      >
        <MessageSquare className="w-5 h-5" />
        {messages.length > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-pink-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center">
            {messages.length}
          </span>
        )}
      </button>

      {/* Slide-in or modal chat box */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-white/15 rounded-3xl p-4 shadow-2xl flex flex-col h-[500px] max-h-[85vh]">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-cyan-400" />
                <h3 className="font-display font-bold text-slate-100 text-sm">TRÒ CHUYỆN TRONG TRẬN</h3>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick phrase chips */}
            <div className="py-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-white/5">
              {QUICK_PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  onClick={() => handleSend(phrase)}
                  className="whitespace-nowrap px-2.5 py-1 rounded-full text-xs font-semibold bg-white/5 hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-500/40 text-slate-300 hover:text-cyan-300 transition-all"
                >
                  {phrase}
                </button>
              ))}
            </div>

            {/* Message list */}
            <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
              {messages.length === 0 ? (
                <div className="text-center text-slate-500 text-xs py-8">
                  Chưa có tin nhắn nào. Hãy gửi tin nhắn chào đối thủ! 👋
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.senderSymbol === mySymbol;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-1 text-[11px] text-slate-400 mb-0.5 px-1">
                        <span className="font-bold">{msg.senderName}</span>
                        <span
                          className={`font-mono font-bold text-[10px] px-1 rounded ${
                            msg.senderSymbol === 'X'
                              ? 'bg-cyan-500/20 text-cyan-400'
                              : 'bg-pink-500/20 text-pink-400'
                          }`}
                        >
                          ({msg.senderSymbol})
                        </span>
                      </div>
                      <div
                        className={`px-3.5 py-2 rounded-2xl text-xs max-w-[80%] break-words ${
                          isMe
                            ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-tr-none'
                            : 'bg-slate-800 border border-white/10 text-slate-200 rounded-tl-none'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Input bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="pt-3 border-t border-white/10 flex items-center gap-2"
            >
              <input
                type="text"
                placeholder="Nhập tin nhắn..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="flex-1 px-3.5 py-2 bg-slate-950 border border-white/15 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={!inputText.trim()}
                className="p-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 transition-all font-bold"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
