import { AppTheme, Major, Year, BotConfig, EventInfoConfig, EventScope } from './types';
export { CODE_CANDIDATES } from './candidatesConfig';

export const APP_LOGO_PATH = '/images/logo.png';

export const STUDENT_MAJORS: Major[] = [
  Major.CEIT,
  Major.Civil,
  Major.Archi,
  Major.EP,
  Major.EC,
  Major.Mech,
  Major.MC,
];

export const STUDENT_YEARS: Year[] = [
  Year.Y1,
  Year.Y2,
  Year.Y3,
  Year.Y4,
  Year.Y5S1,
  Year.Y5S2,
  Year.Y6,
  Year.Master1,
  Year.Master2,
];

// One passcode per Major
export const DEFAULT_MAJOR_PASSCODES: Record<Major, string> = {
  [Major.Civil]: 'MAKW',
  [Major.Archi]: 'OPES',
  [Major.EP]: 'RKDH',
  [Major.EC]: 'POED',
  [Major.CEIT]: 'QWES',
  [Major.Mech]: 'UYWX',
  [Major.MC]: 'YWOS',
};

export const getMajorPasscode = (
  major: Major | string,
  customMap?: Record<string, string>
): string => {
  if (customMap && customMap[major]) {
    return customMap[major];
  }
  return DEFAULT_MAJOR_PASSCODES[major as Major] || 'VOTE2026';
};

export const DEFAULT_BOT_CONFIG: BotConfig = {
  welcomeMessage:
    'မင်္ဂလာပါ! TU Hmawbi Fresher Welcome King & Queen Voting Bot မှ ကြိုဆိုပါတယ်။ အောက်ပါခလုတ်ကိုနှိပ်ပြီး နှစ်သက်ရာ King & Queen များကို ရွေးချယ်မဲပေးနိုင်ပါပြီ။',
  openAppButtonText: 'Open Voting Web App',
  voteConfirmationMessage:
    'Vote ပေးခြင်း အောင်မြင်ပါသည်။\n\nအမည်: {name}\nအတန်း: {year} ({major})\nခုံနံပါတ်: {roll}\n\nKing: {king}\nQueen: {queen}\n\nပါဝင်မဲပေးမှုအတွက် ကျေးဇူးတင်ပါသည်။',
  alreadyVotedMessage:
    'ဤ Telegram Account ဖြင့် Vote ပေးပြီးသားဖြစ်ပါသည်။ တစ်ဦးလျှင် တစ်ကြိမ်သာ Vote ပေးခွင့်ရှိပါသည်။',
  rulesNotice:
    'Student voting 50% နှင့် ပါမောက္ခချုပ်ဆရာမကြီး၊ ဒုတိယပါမောက္ခချုပ်ဆရာမကြီးနှင့်တကွ ဌာနမှူးများပါဝင်သော ဒိုင်အဖွဲ့၏ အမှတ်ပေးရွေးချယ်မှု 50% ဖြင့် ရွေးချယ်သွားပါမည်။ Voting result များကို ကော်မတီအဖွဲ့ဝင်များ နှင့် Voting Head ၁ ဦးက မျှတစွာ ဆောင်ရွက်သွားပါမည်။',
};

export const DEFAULT_EVENT_TIME = new Date(Date.now() - 60 * 1000).toISOString();

export const APP_THEMES: {
  id: AppTheme;
  label: string;
  desc: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'harry-potter',
    label: 'Harry Potter',
    desc: 'Hogwarts vintage, HarryP font, 3D Sorting Hat & Wand reveal, Hedwig music',
    swatches: ['#0b0e16', '#740001', '#d4af37'],
  },
  {
    id: 'royal-gold',
    label: 'Royal Gala',
    desc: 'Midnight navy & champagne gold with clean modern typography',
    swatches: ['#071120', '#16294a', '#e6c36a'],
  },
  {
    id: 'modern-tech',
    label: 'Modern Tech',
    desc: 'Sleek dark slate & electric cyan for engineering / tech welcomes',
    swatches: ['#091220', '#0ea5e9', '#38bdf8'],
  },
  {
    id: 'rose-garden',
    label: 'Rose Garden',
    desc: 'Velvet burgundy & soft blush rose for an elegant warm ceremony',
    swatches: ['#1a0d16', '#7c2444', '#f4a6b8'],
  },
];

export const getDefaultEventInfoForScope = (
  scope: EventScope,
  theme: AppTheme = 'harry-potter'
): EventInfoConfig => {
  if (scope === 'ALL') {
    return {
      eventScope: 'ALL',
      appTitle: 'TU Hmawbi · King & Queen',
      appSubtitle: 'Fresher Welcome Ceremony Voting',
      badgeText: 'Engineering Students Only · One Vote Each',
      footerText: 'TU Hmawbi · Fresher Welcome Voting',
      winnerHeading: 'TU Hmawbi Fresher Welcome Ceremony',
      theme,
    };
  }
  return {
    eventScope: scope,
    appTitle: `${scope} · King & Queen`,
    appSubtitle: `${scope} Fresher Welcome Ceremony Voting`,
    badgeText: `${scope} Students Only · One Vote Each`,
    footerText: `TU Hmawbi · ${scope} Fresher Welcome`,
    winnerHeading: `TU Hmawbi ${scope} Fresher Welcome`,
    theme,
  };
};

export const DEFAULT_EVENT_INFO: EventInfoConfig = getDefaultEventInfoForScope('ALL');
