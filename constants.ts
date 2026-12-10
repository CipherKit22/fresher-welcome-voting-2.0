import { Major, Year, BotConfig } from './types';
export { CODE_CANDIDATES } from './candidatesConfig';

export const APP_LOGO_PATH = '/src/assets/images/university_crest_1796904567328.jpg';

export const STUDENT_MAJORS: Major[] = [
  Major.Civil,
  Major.Archi,
  Major.EP,
  Major.EC,
  Major.CEIT,
  Major.Mech,
  Major.MC,
];

export const STUDENT_YEARS: Year[] = [
  Year.Y1,
  Year.Y2,
  Year.Y3,
  Year.Y4S1,
  Year.Y4S2,
  Year.Y5,
  Year.Y6,
  Year.Master1,
  Year.Master2,
];

// One passcode per Major
export const DEFAULT_MAJOR_PASSCODES: Record<Major, string> = {
  [Major.Civil]: 'CIVIL2026',
  [Major.Archi]: 'ARCHI2026',
  [Major.EP]: 'EP2026',
  [Major.EC]: 'EC2026',
  [Major.CEIT]: 'CEIT2026',
  [Major.Mech]: 'MECH2026',
  [Major.MC]: 'MC2026',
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
    '✅ Vote ပေးခြင်း အောင်မြင်ပါသည်။\n\nအမည်: {name}\nအတန်း: {year} ({major})\nခုံနံပါတ်: {roll}\n\n👑 King: {king}\n👑 Queen: {queen}\n\nပါဝင်မဲပေးမှုအတွက် ကျေးဇူးတင်ပါသည်။',
  alreadyVotedMessage:
    '⚠️ ဤ Telegram Account ဖြင့် Vote ပေးပြီးသားဖြစ်ပါသည်။ တစ်ဦးလျှင် တစ်ကြိမ်သာ Vote ပေးခွင့်ရှိပါသည်။',
  rulesNotice:
    'Online voting 50% နှင့် ပါမောက္ခချုပ်ဆရာမကြီး၊ ဒုတိယပါမောက္ခချုပ်ဆရာမကြီးနှင့်တကွ ဌာနမှူးများပါဝင်သော ဒိုင်အဖွဲ့၏ အမှတ်ပေးရွေးချယ်မှု 50% ဖြင့် ရွေးချယ်သွားပါမည်။ Voting result များကို ကော်မတီအဖွဲ့ဝင် ၇ ဦးက မျှတစွာ ဆောင်ရွက်သွားပါမည်။',
};

export const DEFAULT_EVENT_TIME = new Date(Date.now() - 60 * 1000).toISOString();
