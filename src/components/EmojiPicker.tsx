import React from 'react';
import { audioService } from '../services/audioService';

interface EmojiPickerProps {
  onSendEmoji: (emoji: string) => void;
}

const EMOJI_LIST = ['🔥', '💩', '🤡', '🚀', '😱', '👑', '💥', '💀', '🎯', '🍿'];

export const EmojiPicker: React.FC<EmojiPickerProps> = ({ onSendEmoji }) => {
  return (
    <div className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 rounded-2xl glass-panel bg-slate-950/80 border border-white/10 overflow-x-auto max-w-full">
      {EMOJI_LIST.map((emoji) => (
        <button
          key={emoji}
          onClick={() => {
            audioService.playEmoji();
            onSendEmoji(emoji);
          }}
          className="text-xl sm:text-2xl p-1.5 rounded-xl hover:bg-white/10 hover:scale-125 active:scale-95 transition-all"
          title={`Thả cảm xúc ${emoji}`}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
};
