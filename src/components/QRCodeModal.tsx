import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { X, Copy, Check, QrCode, Share2 } from 'lucide-react';
import { audioService } from '../services/audioService';
import { GameMode } from '../types/game';
import { copyToClipboard, getInviteUrl, shareInvite, canNativeShare } from '../utils/clipboard';

interface QRCodeModalProps {
  roomCode: string;
  mode?: GameMode;
  timer?: number;
  onClose: () => void;
}

export const QRCodeModal: React.FC<QRCodeModalProps> = ({ roomCode, mode, timer, onClose }) => {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const shareUrl = getInviteUrl(roomCode, mode, timer);

  useEffect(() => {
    QRCode.toDataURL(
      shareUrl,
      {
        width: 260,
        margin: 2,
        color: {
          dark: '#00f0ff',
          light: '#0a0c16'
        }
      },
      (err, url) => {
        if (!err && url) {
          setQrUrl(url);
        }
      }
    );
  }, [shareUrl]);

  const handleCopyLink = async () => {
    audioService.playClick();
    const success = await copyToClipboard(shareUrl);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyCode = async () => {
    audioService.playClick();
    const success = await copyToClipboard(roomCode);
    if (success) {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleNativeShare = async () => {
    audioService.playClick();
    const res = await shareInvite(
      'Vào phòng chơi Cyber XO cùng tôi!',
      `Vào phòng ${roomCode} để cùng đấu cờ Caro / XO với tôi ngay:`,
      shareUrl
    );
    if (res.method === 'copy' && res.success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-sm p-6 rounded-3xl glass-panel border border-cyan-500/40 bg-slate-900 shadow-2xl text-center">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center justify-center gap-2 mb-2 text-cyan-400">
          <QrCode className="w-6 h-6" />
          <h3 className="font-display font-bold text-base text-slate-100">QUÉT MÃ QR VÀO PHÒNG</h3>
        </div>

        <p className="text-xs text-slate-400 mb-4">
          Dùng camera điện thoại quét mã để vào phòng chơi ngay!
        </p>

        {/* QR Image Container */}
        <div className="p-3 bg-slate-950 rounded-2xl border border-cyan-500/30 inline-block mb-4 shadow-inner">
          {qrUrl ? (
            <img src={qrUrl} alt="Mã QR Phòng" className="w-48 h-48 sm:w-56 sm:h-56 rounded-xl mx-auto" />
          ) : (
            <div className="w-48 h-48 flex items-center justify-center text-slate-500 text-xs">
              Đang tạo mã QR...
            </div>
          )}
        </div>

        {/* Room code display (clickable to copy code) */}
        <div className="mb-4 flex items-center justify-center gap-2">
          <span className="text-xs text-slate-400">Mã phòng: </span>
          <button
            onClick={handleCopyCode}
            className="font-mono font-black text-lg text-cyan-300 tracking-widest bg-cyan-950/60 hover:bg-cyan-900/60 px-3 py-1 rounded-xl border border-cyan-500/40 transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Click để sao chép mã phòng"
          >
            <span>{roomCode}</span>
            {copiedCode ? (
              <Check className="w-3.5 h-3.5 text-green-300" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-cyan-400/70" />
            )}
          </button>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col gap-2">
          {canNativeShare() && (
            <button
              onClick={handleNativeShare}
              className="btn-cyber btn-cyber-pink w-full py-2.5 text-xs flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              <span>CHIA SẺ QUA ỨNG DỤNG (ZALO, FB...)</span>
            </button>
          )}

          <button
            onClick={handleCopyLink}
            className="btn-cyber btn-cyber-primary w-full py-2.5 text-xs flex items-center justify-center gap-2"
          >
            {copied ? <Check className="w-4 h-4 text-green-300" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'ĐÃ SAO CHÉP LINK MỜI!' : 'SAO CHÉP ĐƯỜNG LINK'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
