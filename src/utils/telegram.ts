import { TelegramUserInfo } from '../../types';

interface TelegramWebAppInstance {
  initData: string;
  initDataUnsafe?: {
    user?: {
      id: number;
      first_name?: string;
      last_name?: string;
      username?: string;
    };
  };
  ready: () => void;
  expand: () => void;
  close: () => void;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebAppInstance;
    };
  }
}

let cachedPreviewUser: TelegramUserInfo | null = null;

export function getTelegramContext(): {
  initData: string;
  telegramUser: TelegramUserInfo;
  isInsideTelegram: boolean;
} {
  const tg = typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined;

  if (tg && tg.initData && tg.initDataUnsafe?.user?.id) {
    try {
      tg.ready();
      tg.expand();
    } catch {
      // ignore sdk calls outside full client
    }
    const u = tg.initDataUnsafe.user;
    const fullName = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
    return {
      initData: tg.initData,
      isInsideTelegram: true,
      telegramUser: {
        telegramUserId: String(u.id),
        telegramUsername: u.username ? `@${u.username}` : '',
        telegramName: fullName || u.username || `User ${u.id}`,
        isTelegramWebApp: true,
      },
    };
  }

  // Fallback for previewing in a standard browser outside Telegram
  if (!cachedPreviewUser) {
    let previewId = '';
    try {
      previewId = sessionStorage.getItem('tg_preview_uid') || '';
      if (!previewId) {
        previewId = `preview-${Math.floor(100000 + Math.random() * 900000)}`;
        sessionStorage.setItem('tg_preview_uid', previewId);
      }
    } catch {
      previewId = `preview-${Math.floor(100000 + Math.random() * 900000)}`;
    }
    cachedPreviewUser = {
      telegramUserId: previewId,
      telegramUsername: '@preview_voter',
      telegramName: 'Telegram Preview User',
      isTelegramWebApp: false,
    };
  }

  return {
    initData: '',
    isInsideTelegram: false,
    telegramUser: cachedPreviewUser,
  };
}
