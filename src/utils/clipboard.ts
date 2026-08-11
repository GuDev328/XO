import { GameMode } from '../types/game';

/**
 * Generates full invite URL with query parameters
 */
export const getInviteUrl = (roomCode: string, mode?: GameMode, timer?: number): string => {
  try {
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set('room', roomCode.toUpperCase());
    if (mode) url.searchParams.set('mode', mode);
    if (timer !== undefined) url.searchParams.set('timer', timer.toString());
    return url.toString();
  } catch {
    // Fallback if URL constructor fails
    const base = `${window.location.origin}${window.location.pathname}`;
    const params = new URLSearchParams();
    params.set('room', roomCode.toUpperCase());
    if (mode) params.set('mode', mode);
    if (timer !== undefined) params.set('timer', timer.toString());
    return `${base}?${params.toString()}`;
  }
};

/**
 * Universal clipboard copy function with multi-level fallbacks.
 * Works seamlessly on:
 * - HTTPS & localhost (via modern navigator.clipboard API)
 * - HTTP / Non-secure contexts (via document.execCommand('copy') fallback)
 * - Mobile webviews (Zalo, Messenger, Telegram, Safari, Chrome)
 * - Ultimate prompt fallback if clipboard permissions are blocked
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
  if (!text) return false;

  // 1. Try modern navigator.clipboard (available only in secure contexts: HTTPS / localhost)
  if (window.isSecureContext && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      console.warn('[Clipboard] navigator.clipboard.writeText failed, trying fallback...', err);
    }
  }

  // 2. Fallback: document.execCommand('copy') using a hidden textarea
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;

    // Avoid scrolling and zoom on iOS
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '-9999px';
    textArea.style.width = '2em';
    textArea.style.height = '2em';
    textArea.style.padding = '0';
    textArea.style.border = 'none';
    textArea.style.outline = 'none';
    textArea.style.boxShadow = 'none';
    textArea.style.background = 'transparent';
    textArea.style.fontSize = '16px'; // Prevents auto-zoom on iOS Safari
    textArea.setAttribute('readonly', '');

    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    textArea.setSelectionRange(0, 99999); // For mobile devices

    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);

    if (successful) {
      return true;
    }
  } catch (err) {
    console.warn('[Clipboard] execCommand fallback failed:', err);
  }

  // 3. Ultimate fallback: prompt user to manually copy
  try {
    window.prompt('Nhấn Ctrl+C (hoặc giữ để sao chép) đường link:', text);
    return true;
  } catch {
    return false;
  }
};

/**
 * Check if Web Share API is available (Mobile devices: Zalo, Messenger, AirDrop, etc.)
 */
export const canNativeShare = (): boolean => {
  return typeof navigator !== 'undefined' && Boolean(navigator.share);
};

/**
 * Share via Native Share API or fallback to clipboard copy
 */
export const shareInvite = async (
  title: string,
  text: string,
  url: string
): Promise<{ method: 'share' | 'copy' | 'failed'; success: boolean }> => {
  if (canNativeShare()) {
    try {
      await navigator.share({
        title,
        text,
        url
      });
      return { method: 'share', success: true };
    } catch (err: any) {
      // User cancelled or share failed
      if (err?.name === 'AbortError') {
        return { method: 'share', success: false };
      }
      console.warn('[Share] navigator.share failed, falling back to copy:', err);
    }
  }

  const copied = await copyToClipboard(url);
  return { method: 'copy', success: copied };
};
