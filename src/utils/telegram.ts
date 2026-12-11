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
    TelegramWebviewProxy?: {
      postEvent: (eventType: string, eventData: string) => void;
    };
  }
}

let cachedPreviewUser: TelegramUserInfo | null = null;
let nativeBridgeSignaled = false;

function postTelegramNativeEvent(eventType: string, eventData: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return;
  const dataStr = JSON.stringify(eventData);
  try {
    const winExternal = (window as any).external as
      | { notify?: (payload: string) => void }
      | undefined;
    if (window.TelegramWebviewProxy?.postEvent) {
      window.TelegramWebviewProxy.postEvent(eventType, dataStr);
    } else if (winExternal?.notify) {
      winExternal.notify(JSON.stringify({ eventType, eventData }));
    } else if (window.parent && window.parent !== window) {
      window.parent.postMessage(JSON.stringify({ eventType, eventData }), '*');
    }
  } catch {
    // ignore outside Telegram WebView
  }
}

function signalTelegramReadyAndExpand() {
  if (typeof window === 'undefined') return;
  const tg = window.Telegram?.WebApp;
  if (tg) {
    try {
      tg.ready();
      tg.expand();
    } catch {
      // ignore sdk calls outside full client
    }
  }
  if (!nativeBridgeSignaled) {
    nativeBridgeSignaled = true;
    postTelegramNativeEvent('web_app_ready');
    postTelegramNativeEvent('web_app_expand');
  }
}

function extractInitDataFromEnvironment(): {
  initData: string;
  unsafeUser?: {
    id: number;
    first_name?: string;
    last_name?: string;
    username?: string;
  };
} {
  if (typeof window === 'undefined') {
    return { initData: '' };
  }

  signalTelegramReadyAndExpand();

  const tg = window.Telegram?.WebApp;
  if (tg?.initData) {
    try {
      sessionStorage.setItem(
        '__telegram__initParams',
        JSON.stringify({ tgWebAppData: tg.initData })
      );
    } catch {
      // ignore storage errors
    }
    return { initData: tg.initData, unsafeUser: tg.initDataUnsafe?.user };
  }

  // Backup 1: Telegram passes tgWebAppData in URL hash on initial launch
  try {
    const hashRaw = window.location.hash.replace(/^#/, '');
    if (hashRaw) {
      const hashParams = new URLSearchParams(hashRaw);
      const webAppData = hashParams.get('tgWebAppData');
      if (webAppData) {
        try {
          sessionStorage.setItem(
            '__telegram__initParams',
            JSON.stringify({ tgWebAppData: webAppData })
          );
        } catch {
          // ignore storage errors
        }
        return { initData: webAppData };
      }
    }
  } catch {
    // ignore hash parse errors
  }

  // Backup 2: Telegram Web SDK caches __telegram__initParams in sessionStorage
  try {
    const rawParams = sessionStorage.getItem('__telegram__initParams');
    if (rawParams) {
      const parsed = JSON.parse(rawParams);
      if (typeof parsed?.tgWebAppData === 'string' && parsed.tgWebAppData) {
        return { initData: parsed.tgWebAppData };
      }
    }
  } catch {
    // ignore storage errors
  }

  return { initData: '' };
}

export function getTelegramContext(): {
  initData: string;
  telegramUser: TelegramUserInfo;
  isInsideTelegram: boolean;
} {
  const { initData, unsafeUser } = extractInitDataFromEnvironment();

  if (initData) {
    let user = unsafeUser;
    if (!user?.id) {
      try {
        const params = new URLSearchParams(initData);
        const rawUser = params.get('user');
        if (rawUser) {
          user = JSON.parse(rawUser);
        }
      } catch {
        // ignore invalid user json
      }
    }

    if (user?.id) {
      const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();
      return {
        initData,
        isInsideTelegram: true,
        telegramUser: {
          telegramUserId: String(user.id),
          telegramUsername: user.username ? `@${user.username}` : '',
          telegramName: fullName || user.username || `User ${user.id}`,
          isTelegramWebApp: true,
        },
      };
    }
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
