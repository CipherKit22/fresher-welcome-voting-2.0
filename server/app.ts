import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { CODE_CANDIDATES } from '../candidatesConfig.js';

// ---------- Types (type-only for Node 22 strip-types compatibility) ----------

interface CandidateRecord {
  id: string;
  name: string;
  candidateNumber: number;
  major: string;
  year?: string;
  gender: 'Male' | 'Female';
  image: string;
}

interface StudentRecord {
  id: string;
  name: string;
  year: string;
  major: string;
  rollNumber: string;
  passcode: string;
  hasVoted: boolean;
  telegramUserId?: string | null;
  telegramUsername?: string | null;
  telegramName?: string | null;
  votedAt?: string | null;
  createdAt: string;
}

interface VoteRecord {
  id: string;
  voterId: string;
  kingId: string | null;
  queenId: string | null;
  telegramUserId: string | null;
  telegramUsername: string | null;
  telegramName: string | null;
  studentName?: string;
  studentYear?: string;
  studentMajor?: string;
  studentRollNumber?: string;
  createdAt: string;
}

interface TelegramBotUserRecord {
  telegramUserId: string;
  telegramUsername: string;
  telegramName: string;
  lastSeenAt: string;
  hasVoted: boolean;
}

interface BotConfigRecord {
  welcomeMessage: string;
  openAppButtonText: string;
  voteConfirmationMessage: string;
  alreadyVotedMessage: string;
  rulesNotice: string;
}

interface WinnerConfigRecord {
  isAnnounced: boolean;
  kingId: string | null;
  queenId: string | null;
  princeId?: string | null;
  princessId?: string | null;
}

interface VotingStatusConfigRecord {
  lockReason: string;
  unlockLabel: string;
  autoNotifyUsers: boolean;
}

interface VoteActivityRecord {
  id: string;
  roundLabel: string;
  kingId: string | null;
  kingName: string;
  queenId: string | null;
  queenName: string;
  studentName: string;
  studentYear: string;
  studentMajor: string;
  studentRollNumber: string;
  votedAt: string;
}

interface StaffMemberRecord {
  telegramUserId: string;
  name: string;
  role: 'Committee' | 'Volunteer';
  addedAt: string;
  lastActiveAt?: string | null;
  lastAction?: string | null;
  accessCount?: number;
  telegramUsername?: string | null;
  telegramName?: string | null;
  isEnv?: boolean;
}

interface EventInfoConfigRecord {
  eventScope: string;
  appTitle: string;
  appSubtitle: string;
  badgeText: string;
  footerText: string;
  winnerHeading: string;
  theme?: string;
}

interface LocalStoreData {
  candidates: CandidateRecord[];
  students: StudentRecord[];
  votes: VoteRecord[];
  telegramUsers: TelegramBotUserRecord[];
  majorPasscodes: Record<string, string>;
  eventStartTime: string;
  winnerConfig: WinnerConfigRecord;
  votingStatusConfig: VotingStatusConfigRecord;
  eventInfoConfig: EventInfoConfigRecord;
  voteActivities: Record<string, VoteActivityRecord[]>;
  staffMembers: StaffMemberRecord[];
  botConfig: BotConfigRecord;
}

interface AuthenticatedRequest extends Request {
  adminUser?: {
    telegramUserId: string;
    username: string;
    role: 'God' | 'SuperAdmin' | 'Admin' | 'Committee' | 'Volunteer';
    isGod?: boolean;
  };
}

interface VerifiedTelegramIdentity {
  telegramUserId: string;
  telegramUsername: string;
  telegramName: string;
  verifiedByTelegram: boolean;
  fromInitData: boolean;
}

// ---------- Constants ----------

const VALID_MAJORS = ['Civil', 'Archi', 'EP', 'EC', 'CEIT', 'Mech', 'MC'];
const VALID_YEARS = [
  '1st year',
  '2nd year',
  '3rd year',
  '4th year',
  '5th year 1st sem',
  '5th year 2nd sem',
  '6th year',
  'Master 1st Year',
  'Master 2nd Year',
];

const DEFAULT_MAJOR_PASSCODES: Record<string, string> = {
  Civil: 'MAKW',
  Archi: 'OPES',
  EP: 'RKDH',
  EC: 'POED',
  CEIT: 'QWES',
  Mech: 'UYWX',
  MC: 'YWOS',
};

const DEFAULT_VOTING_STATUS_CONFIG: VotingStatusConfigRecord = {
  lockReason: '',
  unlockLabel: '',
  autoNotifyUsers: false,
};

const DEFAULT_EVENT_INFO_CONFIG: EventInfoConfigRecord = {
  eventScope: 'ALL',
  appTitle: 'TU Hmawbi · King & Queen',
  appSubtitle: 'Fresher Welcome Ceremony Voting',
  badgeText: 'Engineering Students Only · One Vote Each',
  footerText: 'TU Hmawbi · Fresher Welcome Voting',
  winnerHeading: 'TU Hmawbi Fresher Welcome Ceremony',
  theme: 'harry-potter',
};

const VALID_THEMES = ['harry-potter', 'royal-gold', 'modern-tech', 'rose-garden'];

const DEFAULT_BOT_CONFIG: BotConfigRecord = {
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

const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto
    .createHmac('sha256', 'tu-hmawbi-voting')
    .update(process.env.TELEGRAM_BOT_TOKEN || process.env.SUPABASE_SERVICE_ROLE_KEY || crypto.randomBytes(32).toString('hex'))
    .digest('hex');

const ADMIN_TELEGRAM_ID = (process.env.ADMIN_TELEGRAM_ID || '1909055711').trim();
const GOD_TELEGRAM_ID = (process.env.GOD_TELEGRAM_ID || '8675361858').trim();
const COMMITTEE_TELEGRAM_IDS = (
  process.env.COMMITTEE_TELEGRAM_IDS || '5187002503,23424238'
)
  .split(',')
  .map((id) => id.trim())
  .filter(Boolean);

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || '';

function getSupabaseKeyRole(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return 'missing';
  if (trimmed.startsWith('sb_publishable_')) return 'anon';
  if (trimmed.startsWith('sb_secret_')) return 'service_role';
  const parts = trimmed.split('.');
  if (parts.length !== 3) return 'custom';
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return typeof payload?.role === 'string' ? payload.role : 'unknown';
  } catch {
    return 'unknown';
  }
}

function formatSupabaseError(err: any, fallback: string): string {
  const msg = String(err?.message || fallback);
  if (
    msg.toLowerCase().includes('permission denied') &&
    getSupabaseKeyRole(SUPABASE_KEY) === 'anon'
  ) {
    return 'Permission denied: your server is using a Supabase anon/publishable key. Set SUPABASE_SERVICE_ROLE_KEY (the secret service_role or sb_secret_ key) in environment variables.';
  }
  return msg;
}

const supabase: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const DATA_DIR = process.env.VERCEL
  ? '/tmp/tu-hmawbi-data'
  : path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

// ---------- Local JSON Store Fallback (for local dev when Supabase isn't set) ----------

function createDefaultStore(): LocalStoreData {
  const now = new Date().toISOString();
  return {
    candidates: CODE_CANDIDATES,
    students: [
      {
        id: 'stu-1',
        name: 'Aung Kaung Myat',
        year: '1st year',
        major: 'CEIT',
        rollNumber: '1',
        passcode: DEFAULT_MAJOR_PASSCODES.CEIT,
        hasVoted: false,
        createdAt: now,
      },
      {
        id: 'stu-2',
        name: 'May Thu Khaing',
        year: '1st year',
        major: 'CEIT',
        rollNumber: '2',
        passcode: DEFAULT_MAJOR_PASSCODES.CEIT,
        hasVoted: false,
        createdAt: now,
      },
      {
        id: 'stu-3',
        name: 'Htet Arkar Lin',
        year: '2nd year',
        major: 'Civil',
        rollNumber: '10',
        passcode: DEFAULT_MAJOR_PASSCODES.Civil,
        hasVoted: false,
        createdAt: now,
      },
      {
        id: 'stu-4',
        name: 'Thiri Shwe Sin',
        year: '3rd year',
        major: 'Archi',
        rollNumber: '5',
        passcode: DEFAULT_MAJOR_PASSCODES.Archi,
        hasVoted: false,
        createdAt: now,
      },
      {
        id: 'stu-5',
        name: 'Kaung Sett Naing',
        year: '1st year',
        major: 'EC',
        rollNumber: '12',
        passcode: DEFAULT_MAJOR_PASSCODES.EC,
        hasVoted: false,
        createdAt: now,
      },
      {
        id: 'stu-6',
        name: 'Yoon Wadi',
        year: '4th year',
        major: 'EP',
        rollNumber: '8',
        passcode: DEFAULT_MAJOR_PASSCODES.EP,
        hasVoted: false,
        createdAt: now,
      },
      {
        id: 'stu-7',
        name: 'Pyae Sone Oo',
        year: '2nd year',
        major: 'Mech',
        rollNumber: '3',
        passcode: DEFAULT_MAJOR_PASSCODES.Mech,
        hasVoted: false,
        createdAt: now,
      },
      {
        id: 'stu-8',
        name: 'Chit Su Wai',
        year: '1st year',
        major: 'MC',
        rollNumber: '7',
        passcode: DEFAULT_MAJOR_PASSCODES.MC,
        hasVoted: false,
        createdAt: now,
      },
    ],
    votes: [],
    telegramUsers: [],
    majorPasscodes: { ...DEFAULT_MAJOR_PASSCODES },
    eventStartTime: new Date(Date.now() - 60 * 1000).toISOString(),
    winnerConfig: { isAnnounced: false, kingId: null, queenId: null },
    votingStatusConfig: { ...DEFAULT_VOTING_STATUS_CONFIG },
    eventInfoConfig: { ...DEFAULT_EVENT_INFO_CONFIG },
    voteActivities: {},
    staffMembers: [],
    botConfig: { ...DEFAULT_BOT_CONFIG },
  };
}

function readLocalStore(): LocalStoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createDefaultStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    const fallback = createDefaultStore();
    return {
      candidates: parsed.candidates ?? fallback.candidates,
      students: parsed.students ?? fallback.students,
      votes: parsed.votes ?? [],
      telegramUsers: parsed.telegramUsers ?? [],
      majorPasscodes: { ...DEFAULT_MAJOR_PASSCODES, ...(parsed.majorPasscodes || {}) },
      eventStartTime: parsed.eventStartTime || fallback.eventStartTime,
      winnerConfig: parsed.winnerConfig || fallback.winnerConfig,
      votingStatusConfig: {
        ...DEFAULT_VOTING_STATUS_CONFIG,
        ...(parsed.votingStatusConfig || {}),
      },
      eventInfoConfig: {
        ...DEFAULT_EVENT_INFO_CONFIG,
        ...(parsed.eventInfoConfig || {}),
      },
      voteActivities: parsed.voteActivities || {},
      staffMembers: Array.isArray(parsed.staffMembers) ? parsed.staffMembers : [],
      botConfig: { ...DEFAULT_BOT_CONFIG, ...(parsed.botConfig || {}) },
    };
  } catch {
    const initial = createDefaultStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

function writeLocalStore(data: LocalStoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

// ---------- Data Access Abstraction (Supabase or Local JSON Store) ----------

async function getAppConfigValue<T>(key: string, fallback: T): Promise<T> {
  const normalizeConfig = (val: T): T => {
    if (
      key === 'bot_config' &&
      val &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      typeof (val as Record<string, unknown>).rulesNotice === 'string'
    ) {
      const bc = val as Record<string, unknown>;
      const notice = String(bc.rulesNotice);
      if (
        notice.includes('ကော်မတီအဖွဲ့ဝင် ၇ ဦးက') &&
        !notice.includes('Voting Head')
      ) {
        return {
          ...bc,
          rulesNotice: notice.replace(
            'ကော်မတီအဖွဲ့ဝင် ၇ ဦးက',
            'ကော်မတီအဖွဲ့ဝင်များ နှင့် Voting Head ၁ ဦးက'
          ),
        } as unknown as T;
      }
      if (notice.includes('ကော်မတီဝင် ၇ ဦး')) {
        return {
          ...bc,
          rulesNotice: notice.replace(
            'ကော်မတီဝင် ၇ ဦး',
            'ကော်မတီအဖွဲ့ဝင်များ'
          ),
        } as unknown as T;
      }
    }
    return val;
  };

  if (!supabase) {
    const store = readLocalStore();
    if (key === 'major_passcodes') return store.majorPasscodes as unknown as T;
    if (key === 'event_start_time') return store.eventStartTime as unknown as T;
    if (key === 'winner_config') return store.winnerConfig as unknown as T;
    if (key === 'voting_status_config') return store.votingStatusConfig as unknown as T;
    if (key === 'event_info_config') return store.eventInfoConfig as unknown as T;
    if (key === 'staff_members') return store.staffMembers as unknown as T;
    if (key === 'bot_config') return normalizeConfig(store.botConfig as unknown as T);
    return fallback;
  }

  const { data, error } = await supabase
    .from('app_config')
    .select('value')
    .eq('key', key)
    .maybeSingle();

  if (error || !data || data.value == null) return fallback;
  if (typeof fallback === 'string') return data.value as unknown as T;
  try {
    const parsed = typeof data.value === 'string' ? JSON.parse(data.value) : data.value;
    if (parsed == null) return fallback;
    if (typeof fallback === 'object' && !Array.isArray(fallback)) {
      return normalizeConfig({ ...(fallback as object), ...(parsed as object) } as T);
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

async function setAppConfigValue(key: string, value: unknown): Promise<void> {
  if (!supabase) {
    const store = readLocalStore();
    if (key === 'major_passcodes') store.majorPasscodes = value as Record<string, string>;
    else if (key === 'event_start_time') store.eventStartTime = String(value);
    else if (key === 'winner_config') store.winnerConfig = value as WinnerConfigRecord;
    else if (key === 'voting_status_config')
      store.votingStatusConfig = value as VotingStatusConfigRecord;
    else if (key === 'event_info_config')
      store.eventInfoConfig = value as EventInfoConfigRecord;
    else if (key === 'staff_members')
      store.staffMembers = Array.isArray(value) ? (value as StaffMemberRecord[]) : [];
    else if (key === 'bot_config') store.botConfig = value as BotConfigRecord;
    writeLocalStore(store);
    return;
  }

  const serialized = typeof value === 'string' ? value : JSON.stringify(value);
  const { error } = await supabase
    .from('app_config')
    .upsert({ key, value: serialized }, { onConflict: 'key' });
  if (error) throw error;
}

async function listUserVoteActivities(
  telegramUserId: string
): Promise<VoteActivityRecord[]> {
  if (!telegramUserId) return [];
  if (!supabase) {
    const store = readLocalStore();
    return store.voteActivities[telegramUserId] || [];
  }
  const { data, error } = await supabase
    .from('app_config')
    .select('value')
    .eq('key', `vote_activity_${telegramUserId}`)
    .maybeSingle();
  if (error || !data?.value) return [];
  try {
    const parsed = JSON.parse(data.value);
    return Array.isArray(parsed) ? (parsed as VoteActivityRecord[]) : [];
  } catch {
    return [];
  }
}

async function appendUserVoteActivity(
  telegramUserId: string,
  activity: VoteActivityRecord
): Promise<void> {
  if (!telegramUserId) return;
  if (!supabase) {
    const store = readLocalStore();
    const existing = store.voteActivities[telegramUserId] || [];
    store.voteActivities[telegramUserId] = [activity, ...existing];
    writeLocalStore(store);
    return;
  }
  const existing = await listUserVoteActivities(telegramUserId);
  const updated = [activity, ...existing];
  const { error } = await supabase
    .from('app_config')
    .upsert(
      { key: `vote_activity_${telegramUserId}`, value: JSON.stringify(updated) },
      { onConflict: 'key' }
    );
  if (error) throw error;
}

async function clearAllVoteActivities(): Promise<void> {
  if (!supabase) {
    const store = readLocalStore();
    store.voteActivities = {};
    writeLocalStore(store);
    return;
  }
  const { error } = await supabase
    .from('app_config')
    .delete()
    .like('key', 'vote_activity_%');
  if (error) throw error;
}

async function listStaffMembers(): Promise<StaffMemberRecord[]> {
  const stored = await getAppConfigValue<StaffMemberRecord[]>('staff_members', []);
  const list = Array.isArray(stored) ? [...stored] : [];
  const existingIds = new Set(list.map((m) => m.telegramUserId));
  for (const envId of COMMITTEE_TELEGRAM_IDS) {
    if (envId && !existingIds.has(envId)) {
      list.push({
        telegramUserId: envId,
        name: `Committee (${envId})`,
        role: 'Committee',
        addedAt: new Date(0).toISOString(),
        lastActiveAt: null,
        lastAction: null,
        accessCount: 0,
        isEnv: true,
      });
    }
  }
  return list;
}

async function saveStaffMembers(members: StaffMemberRecord[]): Promise<void> {
  const cleaned = members.map(({ isEnv: _isEnv, ...rest }) => rest);
  await setAppConfigValue('staff_members', cleaned);
}

async function resolveStaffRole(
  telegramUserId: string
): Promise<'Committee' | 'Volunteer' | null> {
  if (!telegramUserId) return null;
  const members = await listStaffMembers();
  const found = members.find((m) => m.telegramUserId === telegramUserId);
  return found ? found.role : null;
}

async function recordStaffActivity(
  telegramUserId: string,
  action: string,
  identity?: { telegramUsername?: string; telegramName?: string }
): Promise<void> {
  if (!telegramUserId) return;
  try {
    const members = await listStaffMembers();
    const idx = members.findIndex((m) => m.telegramUserId === telegramUserId);
    if (idx === -1) return;
    const now = new Date().toISOString();
    const current = members[idx];
    members[idx] = {
      ...current,
      lastActiveAt: now,
      lastAction: action,
      accessCount: (current.accessCount || 0) + 1,
      telegramUsername: identity?.telegramUsername || current.telegramUsername || null,
      telegramName: identity?.telegramName || current.telegramName || null,
    };
    await saveStaffMembers(members);
  } catch (err: any) {
    console.warn('[Staff Activity] Failed to record:', err?.message || err);
  }
}

async function listCandidates(): Promise<CandidateRecord[]> {
  return [...CODE_CANDIDATES].sort((a, b) => a.candidateNumber - b.candidateNumber);
}

function normalizeMajor(m: string): string {
  const trimmed = m.trim().toLowerCase();
  if (trimmed === 'mechanical' || trimmed === 'mech') return 'Mech';
  const match = VALID_MAJORS.find((vm) => vm.toLowerCase() === trimmed);
  return match || m.trim();
}

async function listStudents(): Promise<StudentRecord[]> {
  if (!supabase) {
    return readLocalStore().students;
  }

  const all: any[] = [];
  let from = 0;
  const batchSize = 1000;
  let orderColumn: 'created_at' | 'id' = 'created_at';
  while (true) {
    let { data, error } = await supabase
      .from('students')
      .select('*')
      .range(from, from + batchSize - 1)
      .order(orderColumn, { ascending: false });

    if (
      error &&
      orderColumn === 'created_at' &&
      String(error.message || '').toLowerCase().includes('created_at')
    ) {
      orderColumn = 'id';
      ({ data, error } = await supabase
        .from('students')
        .select('*')
        .range(from, from + batchSize - 1)
        .order('id', { ascending: false }));
    }

    if (error) throw error;
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < batchSize) break;
    from += batchSize;
  }

  return all
    .filter((s) => String(s.type || '').trim().toLowerCase() !== 'teacher')
    .map((s) => ({
      id: String(s.id),
      name: String(s.name || '').trim(),
      year: String(s.year || '').trim(),
      major: normalizeMajor(String(s.major || '')),
      rollNumber: String(s.roll_number ?? '').trim(),
      passcode: String(s.passcode || ''),
      hasVoted: Boolean(s.has_voted),
      telegramUserId: s.telegram_user_id || null,
      telegramUsername: s.telegram_username || null,
      telegramName: s.telegram_name || null,
      votedAt: s.voted_at || null,
      createdAt: s.created_at || new Date().toISOString(),
    }));
}

function normalizeLookupText(val: string): string {
  return val.trim().replace(/\s+/g, ' ').toLowerCase();
}

function rollNumbersMatch(a: string, b: string): boolean {
  const na = normalizeLookupText(a);
  const nb = normalizeLookupText(b);
  if (na === nb) return true;
  if (/^\d+$/.test(na) && /^\d+$/.test(nb)) {
    return Number(na) === Number(nb);
  }
  return false;
}

async function findMatchingStudent(
  year: string,
  major: string,
  rollNumber: string
): Promise<StudentRecord | null> {
  const normMajor = normalizeMajor(major);
  const normYear = normalizeLookupText(year);

  if (!supabase) {
    const store = readLocalStore();
    return (
      store.students.find(
        (s) =>
          normalizeLookupText(s.year) === normYear &&
          normalizeMajor(s.major).toLowerCase() === normMajor.toLowerCase() &&
          rollNumbersMatch(s.rollNumber, rollNumber)
      ) || null
    );
  }

  let query = supabase
    .from('students')
    .select('*')
    .ilike('year', year.trim())
    .ilike('roll_number', rollNumber.trim());

  if (normMajor === 'Mech') {
    query = query.or('major.ilike.Mech,major.ilike.Mechanical');
  } else {
    query = query.ilike('major', normMajor);
  }

  const { data, error } = await query;
  if (error) throw error;
  const directMatch = (data || []).find(
    (row: any) => String(row.type || '').trim().toLowerCase() !== 'teacher'
  );
  if (directMatch) {
    return {
      id: String(directMatch.id),
      name: String(directMatch.name || '').trim(),
      year: String(directMatch.year || '').trim(),
      major: normalizeMajor(String(directMatch.major || '')),
      rollNumber: String(directMatch.roll_number ?? '').trim(),
      passcode: String(directMatch.passcode || ''),
      hasVoted: Boolean(directMatch.has_voted),
      telegramUserId: directMatch.telegram_user_id || null,
      telegramUsername: directMatch.telegram_username || null,
      telegramName: directMatch.telegram_name || null,
      votedAt: directMatch.voted_at || null,
      createdAt: directMatch.created_at || new Date().toISOString(),
    };
  }

  // Fallback normalized scan in case DB rows have trailing spaces or zero-padded roll numbers (e.g. "01" vs "1")
  const allStudents = await listStudents();
  return (
    allStudents.find(
      (s) =>
        normalizeLookupText(s.year) === normYear &&
        normalizeMajor(s.major).toLowerCase() === normMajor.toLowerCase() &&
        rollNumbersMatch(s.rollNumber, rollNumber)
    ) || null
  );
}

async function getStudentById(id: string): Promise<StudentRecord | null> {
  if (!supabase) {
    return readLocalStore().students.find((s) => s.id === id) || null;
  }
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data || String(data.type || '').trim().toLowerCase() === 'teacher') return null;
  return {
    id: String(data.id),
    name: data.name,
    year: data.year,
    major: normalizeMajor(data.major),
    rollNumber: String(data.roll_number),
    passcode: data.passcode,
    hasVoted: Boolean(data.has_voted),
    telegramUserId: data.telegram_user_id || null,
    telegramUsername: data.telegram_username || null,
    telegramName: data.telegram_name || null,
    votedAt: data.voted_at || null,
    createdAt: data.created_at,
  };
}

async function createStudentRecord(input: {
  name: string;
  year: string;
  major: string;
  rollNumber: string;
  passcode: string;
}): Promise<StudentRecord> {
  const existing = await findMatchingStudent(input.year, input.major, input.rollNumber);
  if (existing) {
    throw new Error('A student with this Year, Major, and Roll Number already exists.');
  }

  if (!supabase) {
    const store = readLocalStore();
    const record: StudentRecord = {
      id: `stu-${crypto.randomUUID().slice(0, 8)}`,
      name: input.name.trim(),
      year: input.year,
      major: normalizeMajor(input.major),
      rollNumber: input.rollNumber.trim(),
      passcode: input.passcode,
      hasVoted: false,
      telegramUserId: null,
      telegramUsername: null,
      telegramName: null,
      votedAt: null,
      createdAt: new Date().toISOString(),
    };
    store.students.unshift(record);
    writeLocalStore(store);
    return record;
  }

  const { data, error } = await supabase
    .from('students')
    .insert([
      {
        name: input.name.trim(),
        year: input.year,
        major: normalizeMajor(input.major),
        roll_number: input.rollNumber.trim(),
        passcode: input.passcode,
        type: 'Student',
        has_voted: false,
      },
    ])
    .select()
    .single();
  if (error) throw error;
  return {
    id: String(data.id),
    name: data.name,
    year: data.year,
    major: normalizeMajor(data.major),
    rollNumber: String(data.roll_number),
    passcode: data.passcode,
    hasVoted: Boolean(data.has_voted),
    createdAt: data.created_at,
  };
}

async function updateStudentRecord(
  id: string,
  updates: {
    name?: string;
    year?: string;
    major?: string;
    rollNumber?: string;
    hasVoted?: boolean;
    unlinkTelegram?: boolean;
  }
): Promise<void> {
  if (!supabase) {
    const store = readLocalStore();
    const idx = store.students.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Student not found');
    const current = store.students[idx];
    const nextHasVoted = updates.hasVoted !== undefined ? updates.hasVoted : current.hasVoted;
    store.students[idx] = {
      ...current,
      name: updates.name !== undefined ? updates.name.trim() : current.name,
      year: updates.year !== undefined ? updates.year : current.year,
      major: updates.major !== undefined ? normalizeMajor(updates.major) : current.major,
      rollNumber: updates.rollNumber !== undefined ? updates.rollNumber.trim() : current.rollNumber,
      hasVoted: nextHasVoted,
      telegramUserId:
        updates.unlinkTelegram || nextHasVoted === false ? null : current.telegramUserId,
      telegramUsername:
        updates.unlinkTelegram || nextHasVoted === false ? null : current.telegramUsername,
      telegramName:
        updates.unlinkTelegram || nextHasVoted === false ? null : current.telegramName,
      votedAt: updates.unlinkTelegram || nextHasVoted === false ? null : current.votedAt,
    };

    if (updates.unlinkTelegram || updates.hasVoted === false) {
      store.votes = store.votes.filter((v) => v.voterId !== id);
      if (current.telegramUserId) {
        const tgUser = store.telegramUsers.find(
          (u) => u.telegramUserId === current.telegramUserId
        );
        if (tgUser) tgUser.hasVoted = false;
      }
    }
    writeLocalStore(store);
    return;
  }

  const dbUpdates: Record<string, unknown> = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name.trim();
  if (updates.year !== undefined) dbUpdates.year = updates.year;
  if (updates.major !== undefined) dbUpdates.major = normalizeMajor(updates.major);
  if (updates.rollNumber !== undefined) dbUpdates.roll_number = updates.rollNumber.trim();
  if (updates.hasVoted !== undefined) dbUpdates.has_voted = updates.hasVoted;
  if (updates.unlinkTelegram || updates.hasVoted === false) {
    dbUpdates.telegram_user_id = null;
    dbUpdates.telegram_username = null;
    dbUpdates.telegram_name = null;
    dbUpdates.voted_at = null;
    await supabase.from('votes').delete().eq('voter_id', id);
  }

  const { error } = await supabase.from('students').update(dbUpdates).eq('id', id);
  if (error) throw error;
}

async function deleteStudentsByIds(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  if (!supabase) {
    const store = readLocalStore();
    const idSet = new Set(ids);
    store.votes = store.votes.filter((v) => !idSet.has(v.voterId));
    store.students = store.students.filter((s) => !idSet.has(s.id));
    writeLocalStore(store);
    return;
  }
  await supabase.from('votes').delete().in('voter_id', ids);
  const { error } = await supabase.from('students').delete().in('id', ids);
  if (error) throw error;
}

async function listVotes(): Promise<VoteRecord[]> {
  if (!supabase) {
    return readLocalStore().votes;
  }
  const { data, error } = await supabase
    .from('votes')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((v: any) => ({
    id: String(v.id),
    voterId: String(v.voter_id),
    kingId: v.king_id ? String(v.king_id) : null,
    queenId: v.queen_id ? String(v.queen_id) : null,
    telegramUserId: v.telegram_user_id || null,
    telegramUsername: v.telegram_username || null,
    telegramName: v.telegram_name || null,
    studentName: v.student_name || undefined,
    studentYear: v.student_year || undefined,
    studentMajor: v.student_major || undefined,
    studentRollNumber: v.student_roll_number || undefined,
    createdAt: v.created_at || new Date().toISOString(),
  }));
}

async function hasTelegramUserVoted(telegramUserId: string): Promise<boolean> {
  if (!telegramUserId) return false;
  if (!supabase) {
    const store = readLocalStore();
    return (
      store.votes.some((v) => v.telegramUserId === telegramUserId) ||
      store.students.some((s) => s.hasVoted && s.telegramUserId === telegramUserId)
    );
  }
  const { data: voteMatch } = await supabase
    .from('votes')
    .select('id')
    .eq('telegram_user_id', telegramUserId)
    .limit(1);
  if (voteMatch && voteMatch.length > 0) return true;

  const { data: stuMatch } = await supabase
    .from('students')
    .select('id')
    .eq('telegram_user_id', telegramUserId)
    .eq('has_voted', true)
    .limit(1);
  return Boolean(stuMatch && stuMatch.length > 0);
}

async function upsertTelegramBotUser(user: {
  telegramUserId: string;
  telegramUsername: string;
  telegramName: string;
  hasVoted?: boolean;
}): Promise<void> {
  // Never count web preview/browser users (non-numeric IDs like web-123456) as bot users
  if (!user.telegramUserId || !/^\d+$/.test(user.telegramUserId)) return;
  const now = new Date().toISOString();

  if (!supabase) {
    const store = readLocalStore();
    const existing = store.telegramUsers.find(
      (u) => u.telegramUserId === user.telegramUserId
    );
    if (existing) {
      existing.telegramUsername = user.telegramUsername || existing.telegramUsername;
      existing.telegramName = user.telegramName || existing.telegramName;
      existing.lastSeenAt = now;
      if (user.hasVoted !== undefined) existing.hasVoted = user.hasVoted;
    } else {
      store.telegramUsers.unshift({
        telegramUserId: user.telegramUserId,
        telegramUsername: user.telegramUsername,
        telegramName: user.telegramName,
        lastSeenAt: now,
        hasVoted: Boolean(user.hasVoted),
      });
    }
    writeLocalStore(store);
    return;
  }

  let tableOk = false;
  try {
    const { error } = await supabase.from('telegram_users').upsert(
      {
        telegram_user_id: user.telegramUserId,
        telegram_username: user.telegramUsername,
        telegram_name: user.telegramName,
        last_seen_at: now,
        ...(user.hasVoted !== undefined ? { has_voted: user.hasVoted } : {}),
      },
      { onConflict: 'telegram_user_id' }
    );
    if (!error) tableOk = true;
  } catch {
    // Fallback below
  }

  if (!tableOk) {
    try {
      const current = await getAppConfigValue<TelegramBotUserRecord[]>('bot_users', []);
      const list = Array.isArray(current) ? [...current] : [];
      const idx = list.findIndex((u) => u.telegramUserId === user.telegramUserId);
      if (idx >= 0) {
        list[idx] = {
          ...list[idx],
          telegramUsername: user.telegramUsername || list[idx].telegramUsername,
          telegramName: user.telegramName || list[idx].telegramName,
          lastSeenAt: now,
          ...(user.hasVoted !== undefined ? { hasVoted: user.hasVoted } : {}),
        };
      } else {
        list.unshift({
          telegramUserId: user.telegramUserId,
          telegramUsername: user.telegramUsername,
          telegramName: user.telegramName,
          lastSeenAt: now,
          hasVoted: Boolean(user.hasVoted),
        });
      }
      await setAppConfigValue('bot_users', list);
    } catch {
      // ignore if app_config is unavailable
    }
  }
}

async function listTelegramBotUsers(): Promise<TelegramBotUserRecord[]> {
  const userMap = new Map<string, TelegramBotUserRecord>();

  const mergeUser = (entry: TelegramBotUserRecord) => {
    if (!entry.telegramUserId || !/^\d+$/.test(entry.telegramUserId)) return;
    const existing = userMap.get(entry.telegramUserId);
    if (!existing) {
      userMap.set(entry.telegramUserId, { ...entry });
      return;
    }
    const existingTs = new Date(existing.lastSeenAt || 0).getTime();
    const entryTs = new Date(entry.lastSeenAt || 0).getTime();
    userMap.set(entry.telegramUserId, {
      telegramUserId: entry.telegramUserId,
      telegramUsername: entry.telegramUsername || existing.telegramUsername,
      telegramName: entry.telegramName || existing.telegramName,
      lastSeenAt: entryTs > existingTs ? entry.lastSeenAt : existing.lastSeenAt,
      hasVoted: existing.hasVoted || entry.hasVoted,
    });
  };

  if (!supabase) {
    const store = readLocalStore();
    for (const u of store.telegramUsers) mergeUser(u);
    for (const s of store.students) {
      if (s.telegramUserId && /^\d+$/.test(s.telegramUserId)) {
        mergeUser({
          telegramUserId: s.telegramUserId,
          telegramUsername: s.telegramUsername || '',
          telegramName: s.telegramName || s.name || `User ${s.telegramUserId}`,
          lastSeenAt: s.votedAt || s.createdAt,
          hasVoted: Boolean(s.hasVoted),
        });
      }
    }
    for (const v of store.votes) {
      if (v.telegramUserId && /^\d+$/.test(v.telegramUserId)) {
        mergeUser({
          telegramUserId: v.telegramUserId,
          telegramUsername: v.telegramUsername || '',
          telegramName: v.telegramName || `User ${v.telegramUserId}`,
          lastSeenAt: v.createdAt,
          hasVoted: true,
        });
      }
    }
    return Array.from(userMap.values()).sort(
      (a, b) => new Date(b.lastSeenAt).getTime() - new Date(a.lastSeenAt).getTime()
    );
  }

  try {
    const { data, error } = await supabase
      .from('telegram_users')
      .select('*')
      .order('last_seen_at', { ascending: false });
    if (!error && data) {
      for (const u of data) {
        mergeUser({
          telegramUserId: String(u.telegram_user_id),
          telegramUsername: u.telegram_username || '',
          telegramName: u.telegram_name || '',
          lastSeenAt: u.last_seen_at,
          hasVoted: Boolean(u.has_voted),
        });
      }
    }
  } catch {
    // optional before migration
  }

  try {
    const fallbackUsers = await getAppConfigValue<TelegramBotUserRecord[]>('bot_users', []);
    if (Array.isArray(fallbackUsers)) {
      for (const u of fallbackUsers) {
        if (u?.telegramUserId) mergeUser(u);
      }
    }
  } catch {
    // ignore
  }

  try {
    const { data: stuRows } = await supabase
      .from('students')
      .select('name, telegram_user_id, telegram_username, telegram_name, has_voted, voted_at, created_at')
      .not('telegram_user_id', 'is', null);
    for (const s of stuRows || []) {
      const tgId = s.telegram_user_id ? String(s.telegram_user_id) : '';
      if (tgId && /^\d+$/.test(tgId)) {
        mergeUser({
          telegramUserId: tgId,
          telegramUsername: s.telegram_username || '',
          telegramName: s.telegram_name || s.name || `User ${tgId}`,
          lastSeenAt: s.voted_at || s.created_at || new Date().toISOString(),
          hasVoted: Boolean(s.has_voted),
        });
      }
    }
  } catch {
    // ignore
  }

  try {
    const { data: voteRows } = await supabase
      .from('votes')
      .select('telegram_user_id, telegram_username, telegram_name, created_at')
      .order('created_at', { ascending: false });
    for (const v of voteRows || []) {
      const tgId = v.telegram_user_id ? String(v.telegram_user_id) : '';
      if (tgId && /^\d+$/.test(tgId)) {
        mergeUser({
          telegramUserId: tgId,
          telegramUsername: v.telegram_username || '',
          telegramName: v.telegram_name || `User ${tgId}`,
          lastSeenAt: v.created_at,
          hasVoted: true,
        });
      }
    }
  } catch {
    // ignore
  }

  return Array.from(userMap.values()).sort(
    (a, b) => new Date(b.lastSeenAt).getTime() - new Date(a.lastSeenAt).getTime()
  );
}

// ---------- Telegram Cryptographic Verification & Bot API ----------

function verifyTelegramInitData(
  initData: string,
  botToken: string
): VerifiedTelegramIdentity | null {
  if (!initData || !botToken) return null;

  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return null;

    params.delete('hash');
    const entries = Array.from(params.entries()).sort(([a], [b]) =>
      a.localeCompare(b)
    );
    const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join('\n');

    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(botToken)
      .digest();
    const expectedHex = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');

    const hashBuf = Buffer.from(hash, 'hex');
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (
      hashBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(hashBuf, expectedBuf)
    ) {
      return null;
    }

    const userJson = params.get('user');
    if (!userJson) return null;
    const user = JSON.parse(userJson);
    if (!user?.id) return null;

    const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();
    return {
      telegramUserId: String(user.id),
      telegramUsername: user.username ? `@${user.username}` : '',
      telegramName: fullName || user.username || `User ${user.id}`,
      verifiedByTelegram: true,
      fromInitData: true,
    };
  } catch {
    return null;
  }
}

function resolveTelegramIdentity(body: any): {
  identity: VerifiedTelegramIdentity | null;
  error?: string;
} {
  const botToken = process.env.TELEGRAM_BOT_TOKEN || '';
  const initData = typeof body?.initData === 'string' ? body.initData : '';

  if (initData) {
    if (botToken) {
      const verified = verifyTelegramInitData(initData, botToken);
      if (!verified) {
        return { identity: null, error: 'Invalid Telegram session signature.' };
      }
      return { identity: verified };
    }
    try {
      const params = new URLSearchParams(initData);
      const user = JSON.parse(params.get('user') || '{}');
      if (user?.id) {
        const fullName = [user.first_name, user.last_name]
          .filter(Boolean)
          .join(' ')
          .trim();
        return {
          identity: {
            telegramUserId: String(user.id),
            telegramUsername: user.username ? `@${user.username}` : '',
            telegramName: fullName || user.username || `User ${user.id}`,
            verifiedByTelegram: false,
            fromInitData: true,
          },
        };
      }
    } catch {
      // fall through
    }
  }

  const fallback = body?.fallbackTelegramUser;
  if (fallback && typeof fallback.telegramUserId === 'string' && fallback.telegramUserId.trim()) {
    return {
      identity: {
        telegramUserId: fallback.telegramUserId.trim(),
        telegramUsername: String(fallback.telegramUsername || '').trim(),
        telegramName: String(fallback.telegramName || 'Web Preview User').trim(),
        verifiedByTelegram: false,
        fromInitData: false,
      },
    };
  }

  return { identity: null };
}

async function callTelegramApi(method: string, payload: Record<string, unknown>) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return { ok: false, description: 'TELEGRAM_BOT_TOKEN is not configured.' };
  }
  const apiBase = (process.env.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(
    /\/$/,
    ''
  );
  const pollTimeout =
    method === 'getUpdates' && typeof payload?.timeout === 'number' && payload.timeout > 0
      ? (payload.timeout + 10) * 1000
      : 8000;
  const maxAttempts = method === 'getUpdates' ? 1 : 2;
  let lastErrorMsg = 'Unable to reach Telegram Bot API';

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const resp = await fetch(`${apiBase}/bot${token}/${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(pollTimeout),
      });
      return await resp.json();
    } catch (err: any) {
      lastErrorMsg = err?.message || 'Unable to reach Telegram Bot API';
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 250));
      }
    }
  }

  return {
    ok: false,
    description: lastErrorMsg,
  };
}

function getTelegramWebhookSecretToken(): string | undefined {
  const raw = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
  if (!raw) return undefined;
  if (/^[A-Za-z0-9_-]{1,256}$/.test(raw)) return raw;
  return crypto
    .createHmac('sha256', 'tu-hmawbi-tg-webhook')
    .update(raw)
    .digest('hex');
}

function isValidWebhookSecretHeader(headerVal: unknown): boolean {
  const raw = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
  if (!raw) return true;
  const header = typeof headerVal === 'string' ? headerVal.trim() : '';
  if (!header) return false;
  const derived = getTelegramWebhookSecretToken();
  return header === raw || (Boolean(derived) && header === derived);
}

function getWebAppBaseUrl(req: Request): string {
  const rawEnv = (process.env.TELEGRAM_WEBAPP_URL || '').trim();
  if (rawEnv) return rawEnv.replace(/\/$/, '');
  const rawHost = req.headers['x-forwarded-host'] || req.headers.host || '';
  const host = String(rawHost).split(',')[0].trim();
  if (!host) return '';
  const rawProto = req.headers['x-forwarded-proto'] || '';
  const firstProto = String(rawProto).split(',')[0].trim().toLowerCase();
  const isLocal = host.includes('localhost') || host.startsWith('127.0.0.1');
  const proto = isLocal ? firstProto || 'http' : 'https';
  return `${proto}://${host}`.replace(/\/$/, '');
}

function buildWebAppOnlyMarkup(webAppUrl: string, buttonLabel?: string) {
  if (!webAppUrl.startsWith('https://')) return undefined;
  return {
    inline_keyboard: [
      [
        {
          text: buttonLabel || 'Open Voting Web App',
          web_app: { url: webAppUrl },
        },
      ],
    ],
  };
}

function buildBotKeyboard(
  mode: 'main' | 'rules' | 'status',
  webAppUrl: string,
  openAppButtonText: string
) {
  const rows: Array<Array<Record<string, unknown>>> = [];
  if (webAppUrl.startsWith('https://')) {
    rows.push([
      {
        text: openAppButtonText || 'Open Voting Web App',
        web_app: { url: webAppUrl },
      },
    ]);
  }
  if (mode === 'main') {
    rows.push([
      { text: 'My Vote Status', callback_data: 'bot:status' },
      { text: 'Voting Rules', callback_data: 'bot:rules' },
    ]);
  } else if (mode === 'rules') {
    rows.push([
      { text: 'Main Menu', callback_data: 'bot:menu' },
      { text: 'My Vote Status', callback_data: 'bot:status' },
    ]);
  } else {
    rows.push([
      { text: 'Main Menu', callback_data: 'bot:menu' },
      { text: 'Voting Rules', callback_data: 'bot:rules' },
    ]);
  }
  return { inline_keyboard: rows };
}

async function getTelegramUserVoteSummary(telegramUserId: string): Promise<{
  hasVoted: boolean;
  studentName?: string;
  studentYear?: string;
  studentMajor?: string;
  studentRollNumber?: string;
  kingName?: string;
  queenName?: string;
  votedAt?: string;
}> {
  const candidates = await listCandidates();
  const candMap = new Map(
    candidates.map((c) => [c.id, `#${c.candidateNumber} ${c.name} (${c.major})`])
  );

  if (!supabase) {
    const store = readLocalStore();
    const vote = store.votes.find((v) => v.telegramUserId === telegramUserId);
    if (vote) {
      return {
        hasVoted: true,
        studentName: vote.studentName,
        studentYear: vote.studentYear,
        studentMajor: vote.studentMajor,
        studentRollNumber: vote.studentRollNumber,
        kingName: vote.kingId ? candMap.get(vote.kingId) || vote.kingId : undefined,
        queenName: vote.queenId ? candMap.get(vote.queenId) || vote.queenId : undefined,
        votedAt: vote.createdAt,
      };
    }
    const stu = store.students.find(
      (s) => s.hasVoted && s.telegramUserId === telegramUserId
    );
    if (stu) {
      return {
        hasVoted: true,
        studentName: stu.name,
        studentYear: stu.year,
        studentMajor: stu.major,
        studentRollNumber: stu.rollNumber,
        votedAt: stu.votedAt || undefined,
      };
    }
    return { hasVoted: false };
  }

  const { data: voteRow } = await supabase
    .from('votes')
    .select('*')
    .eq('telegram_user_id', telegramUserId)
    .limit(1)
    .maybeSingle();

  if (voteRow) {
    return {
      hasVoted: true,
      studentName: voteRow.student_name || undefined,
      studentYear: voteRow.student_year || undefined,
      studentMajor: voteRow.student_major || undefined,
      studentRollNumber: voteRow.student_roll_number || undefined,
      kingName: voteRow.king_id ? candMap.get(String(voteRow.king_id)) : undefined,
      queenName: voteRow.queen_id ? candMap.get(String(voteRow.queen_id)) : undefined,
      votedAt: voteRow.created_at,
    };
  }

  const { data: stuRow } = await supabase
    .from('students')
    .select('*')
    .eq('telegram_user_id', telegramUserId)
    .eq('has_voted', true)
    .limit(1)
    .maybeSingle();

  if (stuRow) {
    return {
      hasVoted: true,
      studentName: stuRow.name,
      studentYear: stuRow.year,
      studentMajor: normalizeMajor(stuRow.major),
      studentRollNumber: String(stuRow.roll_number),
      votedAt: stuRow.voted_at || undefined,
    };
  }

  return { hasVoted: false };
}

async function buildInteractiveBotReply(
  action: 'menu' | 'rules' | 'status',
  ctx: {
    tgId: string;
    tgName: string;
    webAppUrl: string;
  }
): Promise<{ text: string; reply_markup: Record<string, unknown> }> {
  const [botConfig, eventStartTime, winnerConfig, voteSummary] = await Promise.all([
    getAppConfigValue<BotConfigRecord>('bot_config', DEFAULT_BOT_CONFIG),
    getAppConfigValue<string>(
      'event_start_time',
      new Date(Date.now() - 60000).toISOString()
    ),
    getAppConfigValue<WinnerConfigRecord>('winner_config', {
      isAnnounced: false,
      kingId: null,
      queenId: null,
    }),
    getTelegramUserVoteSummary(ctx.tgId),
  ]);

  const openAppText = botConfig.openAppButtonText || DEFAULT_BOT_CONFIG.openAppButtonText;
  const isLocked = Date.now() < new Date(eventStartTime).getTime();

  const statusLine = winnerConfig.isAnnounced
    ? 'Winners Announced — Open the Web App to view the official King & Queen!'
    : isLocked
    ? `Voting opens at: ${new Date(eventStartTime).toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })}`
    : 'Voting is currently OPEN.';

  if (action === 'rules') {
    const lines = [
      'Voting Rules & Schedule',
      '',
      botConfig.rulesNotice || DEFAULT_BOT_CONFIG.rulesNotice,
      '',
      '- One vote per verified engineering student and one vote per Telegram account.',
      '- Verification requires Year, Major, Roll Number, and Major Passcode.',
      '',
      statusLine,
      '',
      `မဲပေးရန် အောက်ပါ "${openAppText}" ခလုတ်ကို နှိပ်ပြီး App ထဲဝင်ရောက်မဲပေးနိုင်ပါသည်။`,
    ];

    return {
      text: lines.join('\n'),
      reply_markup: buildBotKeyboard('rules', ctx.webAppUrl, openAppText),
    };
  }

  if (action === 'status') {
    const lines = [
      'Your Voting Status',
      '',
      `Account: ${ctx.tgName} (ID: ${ctx.tgId})`,
      `Status: ${voteSummary.hasVoted ? 'Already Voted' : 'Not Voted Yet'}`,
    ];

    if (voteSummary.hasVoted) {
      if (voteSummary.studentName) {
        lines.push(
          `Student: ${voteSummary.studentName} (${voteSummary.studentYear || ''} · ${voteSummary.studentMajor || ''} · Roll ${voteSummary.studentRollNumber || ''})`
        );
      }
      if (voteSummary.kingName) lines.push(`King Choice: ${voteSummary.kingName}`);
      if (voteSummary.queenName) lines.push(`Queen Choice: ${voteSummary.queenName}`);
    } else {
      lines.push(
        '',
        statusLine,
        `မဲပေးရန် အောက်ပါ "${openAppText}" ခလုတ်ကို နှိပ်ပြီး App ထဲသို့ ဝင်ရောက်မဲပေးပါ။`
      );
    }

    return {
      text: lines.join('\n'),
      reply_markup: buildBotKeyboard('status', ctx.webAppUrl, openAppText),
    };
  }

  const welcomeBase =
    botConfig.welcomeMessage || DEFAULT_BOT_CONFIG.welcomeMessage;
  const userVoteNote = voteSummary.hasVoted
    ? 'Your vote has already been recorded.'
    : 'You have not voted yet.';

  const menuText = [
    `သားသားချစ်တဲ့ ${ctx.tgName} ခင်ဗျာ`,
    '',
    welcomeBase,
    '',
    statusLine,
    userVoteNote,
    '',
    `မဲပေးရန် အောက်ပါ "${openAppText}" ခလုတ်ကို နှိပ်ပြီး App ထဲသို့ ဝင်ရောက်မဲပေးနိုင်ပါသည်။`,
  ].join('\n');

  return {
    text: menuText,
    reply_markup: buildBotKeyboard('main', ctx.webAppUrl, openAppText),
  };
}

// ---------- Admin Auth Helpers (Telegram ID Auto-Recognition) ----------

function signAdminToken(payload: {
  telegramUserId: string;
  username: string;
  role: 'God' | 'SuperAdmin' | 'Admin' | 'Committee' | 'Volunteer';
  isGod?: boolean;
}): string {
  const data = {
    ...payload,
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

async function verifyAdminToken(token: string): Promise<{
  telegramUserId: string;
  username: string;
  role: 'God' | 'SuperAdmin' | 'Admin' | 'Committee' | 'Volunteer';
  isGod?: boolean;
} | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    const tid = String(decoded.telegramUserId || '');
    const isGod = tid === GOD_TELEGRAM_ID && decoded.isGod === true;
    const isFullAdmin = tid === ADMIN_TELEGRAM_ID || isGod;
    const staffRole = isFullAdmin ? null : await resolveStaffRole(tid);
    if (!isFullAdmin && !staffRole) return null;
    const role: 'God' | 'SuperAdmin' | 'Admin' | 'Committee' | 'Volunteer' = isGod
      ? 'God'
      : isFullAdmin
      ? decoded.role === 'Admin'
        ? 'Admin'
        : 'SuperAdmin'
      : (staffRole as 'Committee' | 'Volunteer');
    return {
      telegramUserId: tid,
      username: String(decoded.username || role || 'Admin'),
      role,
      ...(isGod ? { isGod: true } : {}),
    };
  } catch {
    return null;
  }
}

async function requireResultsViewerAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authorization required' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const user = await verifyAdminToken(token);
  if (!user) {
    res.status(401).json({ error: 'Unauthorized Telegram account or expired session' });
    return;
  }
  req.adminUser = user;
  next();
}

function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  requireResultsViewerAuth(req, res, () => {
    const user = req.adminUser;
    const isAllowedId =
      user?.telegramUserId === ADMIN_TELEGRAM_ID ||
      (user?.telegramUserId === GOD_TELEGRAM_ID && user.isGod === true);
    if (
      !user ||
      user.role === 'Committee' ||
      user.role === 'Volunteer' ||
      !isAllowedId
    ) {
      res.status(403).json({ error: 'Forbidden: Full admin access required' });
      return;
    }
    next();
  });
}

function requireGodAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  requireResultsViewerAuth(req, res, () => {
    const user = req.adminUser;
    if (!user || !user.isGod || user.telegramUserId !== GOD_TELEGRAM_ID) {
      res.status(403).json({ error: 'Forbidden: God access required' });
      return;
    }
    next();
  });
}

// ---------- Express App Factory (Shared by Node Server & Vercel Serverless) ----------

export function createApiApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  // --- Public API ---

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      supabaseConfigured: Boolean(supabase),
      supabaseKeyRole: getSupabaseKeyRole(SUPABASE_KEY),
    });
  });

  app.get('/api/public/bootstrap', async (_req: Request, res: Response) => {
    try {
      const [
        candidates,
        eventStartTime,
        winnerConfig,
        votingStatusConfig,
        eventInfoConfig,
        botConfig,
      ] = await Promise.all([
        listCandidates(),
        getAppConfigValue<string>('event_start_time', new Date(Date.now() - 60000).toISOString()),
        getAppConfigValue<WinnerConfigRecord>('winner_config', {
          isAnnounced: false,
          kingId: null,
          queenId: null,
        }),
        getAppConfigValue<VotingStatusConfigRecord>(
          'voting_status_config',
          DEFAULT_VOTING_STATUS_CONFIG
        ),
        getAppConfigValue<EventInfoConfigRecord>(
          'event_info_config',
          DEFAULT_EVENT_INFO_CONFIG
        ),
        getAppConfigValue<BotConfigRecord>('bot_config', DEFAULT_BOT_CONFIG),
      ]);
      res.json({
        candidates,
        eventStartTime,
        winnerConfig,
        votingStatusConfig,
        eventInfoConfig,
        rulesNotice: botConfig.rulesNotice || DEFAULT_BOT_CONFIG.rulesNotice,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load voting data' });
    }
  });

  app.post('/api/projector/login', async (req: Request, res: Response) => {
    try {
      const expectedUser = (process.env.PROJECTOR_USERNAME || 'tayzar').trim();
      const expectedPass = (process.env.PROJECTOR_PASSWORD || '220918').trim();
      const username = String(req.body?.username || '').trim();
      const password = String(req.body?.password || '');

      const userMatch =
        username.length === expectedUser.length &&
        crypto.timingSafeEqual(Buffer.from(username), Buffer.from(expectedUser));
      const passMatch =
        password.length === expectedPass.length &&
        crypto.timingSafeEqual(Buffer.from(password), Buffer.from(expectedPass));

      if (!userMatch || !passMatch) {
        res.status(401).json({ error: 'Invalid username or password.' });
        return;
      }

      const [candidates, votes, winnerConfig, eventInfoConfig] = await Promise.all([
        listCandidates(),
        listVotes(),
        getAppConfigValue<WinnerConfigRecord>('winner_config', {
          isAnnounced: false,
          kingId: null,
          queenId: null,
          princeId: null,
          princessId: null,
        }),
        getAppConfigValue<EventInfoConfigRecord>(
          'event_info_config',
          DEFAULT_EVENT_INFO_CONFIG
        ),
      ]);

      const tally: { Male: Record<string, number>; Female: Record<string, number> } = {
        Male: {},
        Female: {},
      };
      for (const v of votes) {
        if (v.kingId) tally.Male[v.kingId] = (tally.Male[v.kingId] || 0) + 1;
        if (v.queenId) tally.Female[v.queenId] = (tally.Female[v.queenId] || 0) + 1;
      }

      const sortedMales = [...candidates]
        .filter((c) => c.gender === 'Male')
        .sort((a, b) => (tally.Male[b.id] || 0) - (tally.Male[a.id] || 0));
      const sortedFemales = [...candidates]
        .filter((c) => c.gender === 'Female')
        .sort((a, b) => (tally.Female[b.id] || 0) - (tally.Female[a.id] || 0));

      res.json({
        success: true,
        candidates,
        eventInfoConfig,
        totalVotes: votes.length,
        winnerConfig: {
          ...winnerConfig,
          kingId: winnerConfig.kingId || sortedMales[0]?.id || null,
          princeId: winnerConfig.princeId || sortedMales[1]?.id || null,
          queenId: winnerConfig.queenId || sortedFemales[0]?.id || null,
          princessId: winnerConfig.princessId || sortedFemales[1]?.id || null,
        },
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Projector login failed' });
    }
  });

  app.post('/api/votes/my-activity', async (req: Request, res: Response) => {
    try {
      const { identity, error } = resolveTelegramIdentity(req.body);
      if (error) {
        res.status(401).json({ error });
        return;
      }
      if (!identity?.telegramUserId) {
        res.json({ activities: [] });
        return;
      }
      const activities = await listUserVoteActivities(identity.telegramUserId);
      res.json({ activities });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load voting activity' });
    }
  });

  app.post('/api/telegram/session', async (req: Request, res: Response) => {
    try {
      const { identity, error } = resolveTelegramIdentity(req.body);
      if (error) {
        res.status(401).json({ error });
        return;
      }

      if (!identity) {
        res.json({
          telegramUser: null,
          hasVoted: false,
          isAdmin: false,
          adminToken: null,
        });
        return;
      }

      const voted = await hasTelegramUserVoted(identity.telegramUserId);
      if (identity.fromInitData && /^\d+$/.test(identity.telegramUserId)) {
        await upsertTelegramBotUser({
          telegramUserId: identity.telegramUserId,
          telegramUsername: identity.telegramUsername,
          telegramName: identity.telegramName,
          hasVoted: voted,
        });
      }

      const isGod =
        identity.fromInitData && identity.telegramUserId === GOD_TELEGRAM_ID;
      const isRegularAdmin =
        identity.fromInitData && identity.telegramUserId === ADMIN_TELEGRAM_ID;
      const staffRole =
        identity.fromInitData && !isGod && !isRegularAdmin
          ? await resolveStaffRole(identity.telegramUserId)
          : null;
      const isCommittee = staffRole === 'Committee';
      const isVolunteer = staffRole === 'Volunteer';
      const isAdmin = isGod || isRegularAdmin || isCommittee || isVolunteer;
      const adminUsername =
        identity.telegramUsername || identity.telegramName || `TG ${identity.telegramUserId}`;
      const adminRole: 'God' | 'SuperAdmin' | 'Committee' | 'Volunteer' = isGod
        ? 'God'
        : isRegularAdmin
        ? 'SuperAdmin'
        : isVolunteer
        ? 'Volunteer'
        : 'Committee';

      if (isCommittee || isVolunteer) {
        await recordStaffActivity(identity.telegramUserId, 'Opened App', identity);
      }

      const adminToken = isAdmin
        ? signAdminToken({
            telegramUserId: identity.telegramUserId,
            username: adminUsername,
            role: adminRole,
            ...(isGod ? { isGod: true } : {}),
          })
        : null;

      res.json({
        telegramUser: {
          telegramUserId: identity.telegramUserId,
          telegramUsername: identity.telegramUsername,
          telegramName: identity.telegramName,
          isTelegramWebApp: identity.verifiedByTelegram,
        },
        hasVoted: voted,
        isAdmin,
        ...(isGod ? { isGod: true } : {}),
        adminToken,
        adminRole: isAdmin ? adminRole : undefined,
        adminUsername: isAdmin ? adminUsername : undefined,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Session error' });
    }
  });

  app.post('/api/students/lookup', async (req: Request, res: Response) => {
    try {
      const { year, major, rollNumber, passcode } = req.body || {};
      if (!year || !major || !rollNumber || !passcode) {
        res.status(400).json({ error: 'Year, Major, Roll Number, and Passcode are required.' });
        return;
      }

      const normMajor = normalizeMajor(String(major));
      if (!VALID_MAJORS.includes(normMajor) || !VALID_YEARS.includes(String(year))) {
        res.status(400).json({ error: 'Only engineering students are eligible to vote.' });
        return;
      }

      const { identity, error: tgErr } = resolveTelegramIdentity(req.body);
      if (tgErr) {
        res.status(401).json({ error: tgErr });
        return;
      }
      if (
        !identity ||
        !identity.fromInitData ||
        !/^\d+$/.test(identity.telegramUserId)
      ) {
        res.status(403).json({
          code: 'TELEGRAM_REQUIRED',
          error:
            'Voting is only allowed via Telegram. Please open this app inside the Telegram bot to verify and vote.',
        });
        return;
      }

      const majorPasscodes = await getAppConfigValue<Record<string, string>>(
        'major_passcodes',
        DEFAULT_MAJOR_PASSCODES
      );
      const expectedPasscode = (
        majorPasscodes[normMajor] ||
        DEFAULT_MAJOR_PASSCODES[normMajor] ||
        ''
      ).trim();

      if (String(passcode).trim().toLowerCase() !== expectedPasscode.toLowerCase()) {
        res.status(403).json({ error: `Invalid passcode for ${normMajor} major.` });
        return;
      }

      const student = await findMatchingStudent(String(year), normMajor, String(rollNumber));
      if (!student) {
        res.status(404).json({
          error: 'No matching student found for this Year, Major, and Roll Number.',
        });
        return;
      }

      const telegramAlreadyVoted = identity
        ? await hasTelegramUserVoted(identity.telegramUserId)
        : false;
      const botConfig = await getAppConfigValue<BotConfigRecord>(
        'bot_config',
        DEFAULT_BOT_CONFIG
      );

      res.json({
        student: {
          id: student.id,
          name: student.name,
          year: student.year,
          major: student.major,
          rollNumber: student.rollNumber,
          hasVoted: student.hasVoted,
        },
        telegramAlreadyVoted,
        alreadyVotedMessage: botConfig.alreadyVotedMessage || DEFAULT_BOT_CONFIG.alreadyVotedMessage,
      });
    } catch (err: any) {
      res.status(500).json({ error: formatSupabaseError(err, 'Lookup failed') });
    }
  });

  app.post('/api/votes/submit', async (req: Request, res: Response) => {
    try {
      const { studentId, year, major, rollNumber, passcode, kingId, queenId } = req.body || {};
      if (!studentId || !year || !major || !rollNumber || !passcode || !kingId || !queenId) {
        res.status(400).json({ error: 'All voting and verification fields are required.' });
        return;
      }

      const { identity, error: tgErr } = resolveTelegramIdentity(req.body);
      if (tgErr) {
        res.status(401).json({ error: tgErr });
        return;
      }
      if (
        !identity ||
        !identity.fromInitData ||
        !/^\d+$/.test(identity.telegramUserId)
      ) {
        res.status(403).json({
          code: 'TELEGRAM_REQUIRED',
          error:
            'Voting is only allowed inside Telegram. Please open the voting bot in Telegram to cast your vote.',
        });
        return;
      }

      const [eventStartTime, winnerConfig, votingStatusConfig, botConfig] = await Promise.all([
        getAppConfigValue<string>('event_start_time', new Date(Date.now() - 60000).toISOString()),
        getAppConfigValue<WinnerConfigRecord>('winner_config', {
          isAnnounced: false,
          kingId: null,
          queenId: null,
        }),
        getAppConfigValue<VotingStatusConfigRecord>(
          'voting_status_config',
          DEFAULT_VOTING_STATUS_CONFIG
        ),
        getAppConfigValue<BotConfigRecord>('bot_config', DEFAULT_BOT_CONFIG),
      ]);

      if (winnerConfig.isAnnounced) {
        res.status(403).json({ error: 'Voting has ended and winners have been announced.' });
        return;
      }

      if (Date.now() < new Date(eventStartTime).getTime()) {
        res.status(403).json({ error: 'Voting is currently locked until the event starts.' });
        return;
      }

      const normMajor = normalizeMajor(String(major));
      const majorPasscodes = await getAppConfigValue<Record<string, string>>(
        'major_passcodes',
        DEFAULT_MAJOR_PASSCODES
      );
      const expectedPasscode = (
        majorPasscodes[normMajor] ||
        DEFAULT_MAJOR_PASSCODES[normMajor] ||
        ''
      ).trim();

      if (String(passcode).trim().toLowerCase() !== expectedPasscode.toLowerCase()) {
        res.status(403).json({ error: 'Invalid major passcode.' });
        return;
      }

      const tgAlreadyVoted = await hasTelegramUserVoted(identity.telegramUserId);
      if (tgAlreadyVoted) {
        res.status(409).json({
          code: 'TELEGRAM_ALREADY_VOTED',
          error:
            botConfig.alreadyVotedMessage ||
            'This Telegram account has already been used to vote.',
        });
        return;
      }

      const student = await getStudentById(String(studentId));
      if (
        !student ||
        normalizeLookupText(student.year) !== normalizeLookupText(String(year)) ||
        normalizeMajor(student.major).toLowerCase() !== normMajor.toLowerCase() ||
        !rollNumbersMatch(student.rollNumber, String(rollNumber))
      ) {
        res.status(404).json({ error: 'Student identity mismatch.' });
        return;
      }

      if (student.hasVoted) {
        res.status(409).json({
          code: 'STUDENT_ALREADY_VOTED',
          error: 'This student has already voted.',
        });
        return;
      }

      const candidates = await listCandidates();
      const king = candidates.find((c) => c.id === kingId && c.gender === 'Male');
      const queen = candidates.find((c) => c.id === queenId && c.gender === 'Female');
      if (!king || !queen) {
        res.status(400).json({ error: 'Invalid King or Queen selection.' });
        return;
      }

      const now = new Date().toISOString();

      if (!supabase) {
        const store = readLocalStore();
        const sIdx = store.students.findIndex((s) => s.id === student.id);
        if (sIdx === -1) {
          res.status(404).json({ error: 'Student not found.' });
          return;
        }
        if (store.students[sIdx].hasVoted) {
          res.status(409).json({ error: 'This student has already voted.' });
          return;
        }
        if (store.votes.some((v) => v.telegramUserId === identity.telegramUserId)) {
          res.status(409).json({
            error:
              botConfig.alreadyVotedMessage ||
              'This Telegram account has already been used to vote.',
          });
          return;
        }

        store.votes.push({
          id: `vote-${crypto.randomUUID().slice(0, 8)}`,
          voterId: student.id,
          kingId: king.id,
          queenId: queen.id,
          telegramUserId: identity.telegramUserId,
          telegramUsername: identity.telegramUsername,
          telegramName: identity.telegramName,
          studentName: student.name,
          studentYear: student.year,
          studentMajor: student.major,
          studentRollNumber: student.rollNumber,
          createdAt: now,
        });

        store.students[sIdx].hasVoted = true;
        store.students[sIdx].telegramUserId = identity.telegramUserId;
        store.students[sIdx].telegramUsername = identity.telegramUsername;
        store.students[sIdx].telegramName = identity.telegramName;
        store.students[sIdx].votedAt = now;

        const tgUser = store.telegramUsers.find(
          (u) => u.telegramUserId === identity.telegramUserId
        );
        if (tgUser) {
          tgUser.hasVoted = true;
          tgUser.lastSeenAt = now;
        } else {
          store.telegramUsers.unshift({
            telegramUserId: identity.telegramUserId,
            telegramUsername: identity.telegramUsername,
            telegramName: identity.telegramName,
            lastSeenAt: now,
            hasVoted: true,
          });
        }
        writeLocalStore(store);
      } else {
        const { error: voteErr } = await supabase.from('votes').insert([
          {
            voter_id: student.id,
            king_id: king.id,
            queen_id: queen.id,
            telegram_user_id: identity.telegramUserId,
            telegram_username: identity.telegramUsername,
            telegram_name: identity.telegramName,
            student_name: student.name,
            student_year: student.year,
            student_major: student.major,
            student_roll_number: student.rollNumber,
          },
        ]);
        if (voteErr) throw voteErr;

        const { error: stuErr } = await supabase
          .from('students')
          .update({
            has_voted: true,
            telegram_user_id: identity.telegramUserId,
            telegram_username: identity.telegramUsername,
            telegram_name: identity.telegramName,
            voted_at: now,
          })
          .eq('id', student.id);
        if (stuErr) throw stuErr;

        await upsertTelegramBotUser({
          telegramUserId: identity.telegramUserId,
          telegramUsername: identity.telegramUsername,
          telegramName: identity.telegramName,
          hasVoted: true,
        });
      }

      try {
        await appendUserVoteActivity(identity.telegramUserId, {
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          roundLabel: votingStatusConfig.unlockLabel?.trim() || 'General Voting',
          kingId: king.id,
          kingName: `#${king.candidateNumber} ${king.name}`,
          queenId: queen.id,
          queenName: `#${queen.candidateNumber} ${queen.name}`,
          studentName: student.name,
          studentYear: student.year,
          studentMajor: student.major,
          studentRollNumber: student.rollNumber,
          votedAt: now,
        });
      } catch (actErr: any) {
        console.warn('[Vote Activity] Failed to append activity:', actErr?.message || actErr);
      }

      let botDmSent = false;
      if (process.env.TELEGRAM_BOT_TOKEN && /^\d+$/.test(identity.telegramUserId)) {
        const template =
          botConfig.voteConfirmationMessage && botConfig.voteConfirmationMessage.trim()
            ? botConfig.voteConfirmationMessage
            : DEFAULT_BOT_CONFIG.voteConfirmationMessage;
        const receiptText = template
          .replace(/\{name\}/g, student.name)
          .replace(/\{year\}/g, student.year)
          .replace(/\{major\}/g, student.major)
          .replace(/\{roll\}/g, student.rollNumber)
          .replace(/\{king\}/g, `#${king.candidateNumber} ${king.name}`)
          .replace(/\{queen\}/g, `#${queen.candidateNumber} ${queen.name}`);

        const dmWebAppMarkup = buildWebAppOnlyMarkup(
          getWebAppBaseUrl(req),
          botConfig.openAppButtonText
        );
        try {
          const dmRes = await callTelegramApi('sendMessage', {
            chat_id: identity.telegramUserId,
            text: receiptText,
            ...(dmWebAppMarkup ? { reply_markup: dmWebAppMarkup } : {}),
          });
          botDmSent = Boolean(dmRes?.ok);
          if (!botDmSent) {
            console.warn(
              `[Telegram DM] Failed to send vote receipt to ${identity.telegramUserId}: ${dmRes?.description || 'unknown error'}`
            );
          } else {
            const supportNotice =
              'သိလိုတာမေးချင်တာဖြစ်စေ၊ အငြင်းပွားဖွယ်ရာ တစ်စုံတစ်ရာဖြစ်လာရင်ဖြစ်စေ Voting Head Account @Kyat_C_Buu_Kin ကို စာပို့ ဆက်သွယ်နိုင်ပါသည်။';
            await callTelegramApi('sendMessage', {
              chat_id: identity.telegramUserId,
              text: supportNotice,
              ...(dmWebAppMarkup ? { reply_markup: dmWebAppMarkup } : {}),
            }).catch((supportErr: any) => {
              console.warn(
                `[Telegram DM] Failed to send support notice to ${identity.telegramUserId}: ${supportErr?.message || supportErr}`
              );
            });
          }
        } catch (dmErr: any) {
          console.warn(
            `[Telegram DM] Exception sending vote receipt to ${identity.telegramUserId}: ${dmErr?.message || dmErr}`
          );
        }
      }

      res.json({
        success: true,
        botDmSent,
        receipt: {
          studentName: student.name,
          year: student.year,
          major: student.major,
          rollNumber: student.rollNumber,
          telegramUserId: identity.telegramUserId,
          telegramUsername: identity.telegramUsername,
          telegramName: identity.telegramName,
          kingName: `#${king.candidateNumber} ${king.name}`,
          queenName: `#${queen.candidateNumber} ${queen.name}`,
          votedAt: now,
        },
      });
    } catch (err: any) {
      res.status(500).json({ error: formatSupabaseError(err, 'Vote submission failed') });
    }
  });

  // --- Telegram Bot Webhook ---

  async function processBotUpdate(update: any, webAppUrl: string, sendReply = true): Promise<string | null> {
    if (!update || typeof update !== 'object') return null;

    const recordFromUser = async (from: any): Promise<{ tgId: string; tgName: string } | null> => {
      if (!from || from.is_bot || !from.id) return null;
      const tgId = String(from.id);
      const tgUsername = from.username ? `@${from.username}` : '';
      const tgName =
        [from.first_name, from.last_name].filter(Boolean).join(' ').trim() ||
        tgUsername ||
        `User ${tgId}`;
      const voted = await hasTelegramUserVoted(tgId);
      await upsertTelegramBotUser({
        telegramUserId: tgId,
        telegramUsername: tgUsername,
        telegramName: tgName,
        hasVoted: voted,
      });
      return { tgId, tgName };
    };

    // 1. Handle inline button callbacks
    const cb = update?.callback_query;
    if (cb?.from) {
      const user = await recordFromUser(cb.from);
      if (sendReply && user) {
        await callTelegramApi('answerCallbackQuery', {
          callback_query_id: cb.id,
        }).catch(() => {});

        const dataStr = String(cb.data || 'bot:menu');
        const actionMap: Record<string, 'menu' | 'rules' | 'status'> = {
          'bot:menu': 'menu',
          'bot:rules': 'rules',
          'bot:status': 'status',
        };
        const action = actionMap[dataStr] || 'menu';
        const reply = await buildInteractiveBotReply(action, {
          tgId: user.tgId,
          tgName: user.tgName,
          webAppUrl,
        });

        const chatId = cb.message?.chat?.id || user.tgId;
        const messageId = cb.message?.message_id;
        if (messageId && chatId) {
          const editRes = await callTelegramApi('editMessageText', {
            chat_id: chatId,
            message_id: messageId,
            text: reply.text,
            reply_markup: reply.reply_markup,
          });
          if (
            !editRes?.ok &&
            !String(editRes?.description || '')
              .toLowerCase()
              .includes('message is not modified')
          ) {
            await callTelegramApi('sendMessage', {
              chat_id: chatId,
              text: reply.text,
              reply_markup: reply.reply_markup,
            });
          }
        } else {
          await callTelegramApi('sendMessage', {
            chat_id: chatId,
            text: reply.text,
            reply_markup: reply.reply_markup,
          });
        }
      }
      return user?.tgId || null;
    }

    // 2. Handle incoming messages & commands
    const message = update?.message || update?.edited_message;
    if (message?.from && message?.chat?.id && !message.from.is_bot) {
      const user = await recordFromUser(message.from);
      if (sendReply && user) {
        const text = String(message.text || '').trim();
        const commandToken = text.split(/\s+/)[0].split('@')[0].toLowerCase();

        let action: 'menu' | 'rules' | 'status' = 'menu';
        if (commandToken === '/rules') action = 'rules';
        else if (commandToken === '/status') action = 'status';
        else action = 'menu';

        const reply = await buildInteractiveBotReply(action, {
          tgId: user.tgId,
          tgName: user.tgName,
          webAppUrl,
        });

        await callTelegramApi('sendMessage', {
          chat_id: message.chat.id,
          text: reply.text,
          reply_markup: reply.reply_markup,
        });
      }
      return user?.tgId || null;
    }

    // 3. Handle bot start/unblock chat member status events
    const member = update?.my_chat_member;
    if (member?.from && !member.from.is_bot) {
      const user = await recordFromUser(member.from);
      return user?.tgId || null;
    }

    return null;
  }

  async function syncPendingTelegramUpdates(webAppUrl: string): Promise<number> {
    if (!process.env.TELEGRAM_BOT_TOKEN) return 0;
    const info = await callTelegramApi('getWebhookInfo', {}).catch(() => null);
    if (info?.ok && info?.result?.url) {
      // Cannot call getUpdates while a webhook URL is active
      return 0;
    }
    const updatesRes = await callTelegramApi('getUpdates', {
      limit: 100,
      timeout: 0,
      allowed_updates: ['message', 'edited_message', 'callback_query', 'my_chat_member'],
    }).catch(() => null);
    if (!updatesRes?.ok || !Array.isArray(updatesRes.result) || updatesRes.result.length === 0) {
      return 0;
    }
    const recordedIds = new Set<string>();
    let maxUpdateId = 0;
    for (const upd of updatesRes.result) {
      if (typeof upd.update_id === 'number' && upd.update_id > maxUpdateId) {
        maxUpdateId = upd.update_id;
      }
      const tgId = await processBotUpdate(upd, webAppUrl, false);
      if (tgId) recordedIds.add(tgId);
    }
    if (maxUpdateId > 0) {
      await callTelegramApi('getUpdates', { offset: maxUpdateId + 1, limit: 1, timeout: 0 }).catch(
        () => {}
      );
    }
    return recordedIds.size;
  }

  app.post('/api/telegram/webhook', async (req: Request, res: Response) => {
    try {
      if (!isValidWebhookSecretHeader(req.headers['x-telegram-bot-api-secret-token'])) {
        res.status(401).json({ ok: false });
        return;
      }

      const webAppUrl = getWebAppBaseUrl(req);
      await processBotUpdate(req.body, webAppUrl, true);
      res.json({ ok: true });
    } catch {
      res.json({ ok: true });
    }
  });

  // --- Protected Admin Routes (Authorized strictly for Telegram ID 1909055711) ---

  app.get(
    '/api/admin/overview',
    requireResultsViewerAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const isCommitteeViewer = req.adminUser?.role === 'Committee';
        const isVolunteerViewer = req.adminUser?.role === 'Volunteer';

        if (isVolunteerViewer) {
          if (req.adminUser?.telegramUserId) {
            await recordStaffActivity(
              req.adminUser.telegramUserId,
              'Viewed Students & Passcodes'
            );
          }
          const [
            students,
            majorPasscodes,
            eventStartTime,
            winnerConfig,
            votingStatusConfig,
            eventInfoConfig,
          ] = await Promise.all([
            listStudents(),
            getAppConfigValue<Record<string, string>>(
              'major_passcodes',
              DEFAULT_MAJOR_PASSCODES
            ),
            getAppConfigValue<string>(
              'event_start_time',
              new Date(Date.now() - 60000).toISOString()
            ),
            getAppConfigValue<WinnerConfigRecord>('winner_config', {
              isAnnounced: false,
              kingId: null,
              queenId: null,
            }),
            getAppConfigValue<VotingStatusConfigRecord>(
              'voting_status_config',
              DEFAULT_VOTING_STATUS_CONFIG
            ),
            getAppConfigValue<EventInfoConfigRecord>(
              'event_info_config',
              DEFAULT_EVENT_INFO_CONFIG
            ),
          ]);

          const safeStudents = students.map((s) => ({
            id: s.id,
            name: s.name,
            year: s.year,
            major: s.major,
            rollNumber: s.rollNumber,
            hasVoted: s.hasVoted,
            votedAt: s.votedAt ?? null,
          }));

          res.json({
            candidates: [],
            students: safeStudents,
            totalStudentsCount: safeStudents.length,
            votes: [],
            tally: { Male: {}, Female: {} },
            totalVotes: 0,
            majorPasscodes,
            eventStartTime,
            winnerConfig,
            votingStatusConfig,
            eventInfoConfig,
            botConfig: DEFAULT_BOT_CONFIG,
            telegramUsers: [],
            botConfigured: false,
            supabaseConfigured: Boolean(supabase),
            supabaseKeyRole: getSupabaseKeyRole(SUPABASE_KEY),
          });
          return;
        }

        if (isCommitteeViewer) {
          if (req.adminUser?.telegramUserId) {
            await recordStaffActivity(req.adminUser.telegramUserId, 'Viewed Results');
          }
          const [
            candidates,
            students,
            votes,
            eventStartTime,
            winnerConfig,
            votingStatusConfig,
            eventInfoConfig,
          ] = await Promise.all([
            listCandidates(),
            listStudents(),
            listVotes(),
            getAppConfigValue<string>(
              'event_start_time',
              new Date(Date.now() - 60000).toISOString()
            ),
            getAppConfigValue<WinnerConfigRecord>('winner_config', {
              isAnnounced: false,
              kingId: null,
              queenId: null,
            }),
            getAppConfigValue<VotingStatusConfigRecord>(
              'voting_status_config',
              DEFAULT_VOTING_STATUS_CONFIG
            ),
            getAppConfigValue<EventInfoConfigRecord>(
              'event_info_config',
              DEFAULT_EVENT_INFO_CONFIG
            ),
          ]);

          const tally: { Male: Record<string, number>; Female: Record<string, number> } = {
            Male: {},
            Female: {},
          };
          for (const v of votes) {
            if (v.kingId) tally.Male[v.kingId] = (tally.Male[v.kingId] || 0) + 1;
            if (v.queenId) tally.Female[v.queenId] = (tally.Female[v.queenId] || 0) + 1;
          }

          res.json({
            candidates,
            students: [],
            totalStudentsCount: students.length,
            votes: [],
            tally,
            totalVotes: votes.length,
            majorPasscodes: {},
            eventStartTime,
            winnerConfig,
            votingStatusConfig,
            eventInfoConfig,
            botConfig: DEFAULT_BOT_CONFIG,
            telegramUsers: [],
            botConfigured: false,
            supabaseConfigured: Boolean(supabase),
            supabaseKeyRole: getSupabaseKeyRole(SUPABASE_KEY),
          });
          return;
        }

        const [
          candidates,
          students,
          votes,
          majorPasscodes,
          eventStartTime,
          winnerConfig,
          votingStatusConfig,
          eventInfoConfig,
          botConfig,
          rawWebhookInfo,
        ] = await Promise.all([
          listCandidates(),
          listStudents(),
          listVotes(),
          getAppConfigValue<Record<string, string>>(
            'major_passcodes',
            DEFAULT_MAJOR_PASSCODES
          ),
          getAppConfigValue<string>(
            'event_start_time',
            new Date(Date.now() - 60000).toISOString()
          ),
          getAppConfigValue<WinnerConfigRecord>('winner_config', {
            isAnnounced: false,
            kingId: null,
            queenId: null,
          }),
          getAppConfigValue<VotingStatusConfigRecord>(
            'voting_status_config',
            DEFAULT_VOTING_STATUS_CONFIG
          ),
          getAppConfigValue<EventInfoConfigRecord>(
            'event_info_config',
            DEFAULT_EVENT_INFO_CONFIG
          ),
          getAppConfigValue<BotConfigRecord>('bot_config', DEFAULT_BOT_CONFIG),
          process.env.TELEGRAM_BOT_TOKEN
            ? callTelegramApi('getWebhookInfo', {}).catch(() => null)
            : Promise.resolve(null),
        ]);

        // If no webhook is registered yet, pull any pending /start updates automatically
        if (rawWebhookInfo?.ok && !rawWebhookInfo?.result?.url) {
          await syncPendingTelegramUpdates(getWebAppBaseUrl(req)).catch(() => 0);
        }

        const [telegramUsers, rawStaffMembers] = await Promise.all([
          listTelegramBotUsers(),
          listStaffMembers(),
        ]);

        const tgUserMap = new Map(
          telegramUsers.map((u) => [u.telegramUserId, u])
        );
        const staffMembers = rawStaffMembers.map((m) => {
          const tg = tgUserMap.get(m.telegramUserId);
          return {
            ...m,
            telegramUsername: m.telegramUsername || tg?.telegramUsername || null,
            telegramName: m.telegramName || tg?.telegramName || null,
            hasVoted: Boolean(tg?.hasVoted),
          };
        });

        const tally: { Male: Record<string, number>; Female: Record<string, number> } = {
          Male: {},
          Female: {},
        };
        for (const v of votes) {
          if (v.kingId) tally.Male[v.kingId] = (tally.Male[v.kingId] || 0) + 1;
          if (v.queenId) tally.Female[v.queenId] = (tally.Female[v.queenId] || 0) + 1;
        }

        const webhookInfo = rawWebhookInfo?.ok
          ? {
              url: String(rawWebhookInfo.result?.url || ''),
              pendingUpdateCount: Number(rawWebhookInfo.result?.pending_update_count || 0),
              lastErrorMessage: rawWebhookInfo.result?.last_error_message
                ? String(rawWebhookInfo.result.last_error_message)
                : '',
            }
          : undefined;

        res.json({
          candidates,
          students,
          totalStudentsCount: students.length,
          votes,
          tally,
          totalVotes: votes.length,
          majorPasscodes,
          eventStartTime,
          winnerConfig,
          votingStatusConfig,
          eventInfoConfig,
          botConfig,
          telegramUsers,
          staffMembers,
          botConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN),
          supabaseConfigured: Boolean(supabase),
          supabaseKeyRole: getSupabaseKeyRole(SUPABASE_KEY),
          webhookInfo,
        });
      } catch (err: any) {
        res.status(500).json({
          error: formatSupabaseError(err, 'Failed to load admin overview'),
          supabaseConfigured: Boolean(supabase),
          supabaseKeyRole: getSupabaseKeyRole(SUPABASE_KEY),
        });
      }
    }
  );

  app.post(
    '/api/admin/students',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { name, year, major, rollNumber } = req.body || {};
        if (!name || !year || !major || !rollNumber) {
          res.status(400).json({ error: 'Name, year, major, and roll number are required.' });
          return;
        }
        const normMajor = normalizeMajor(String(major));
        const majorPasscodes = await getAppConfigValue<Record<string, string>>(
          'major_passcodes',
          DEFAULT_MAJOR_PASSCODES
        );
        const passcode = majorPasscodes[normMajor] || DEFAULT_MAJOR_PASSCODES[normMajor] || 'VOTE2026';
        const created = await createStudentRecord({
          name: String(name),
          year: String(year),
          major: normMajor,
          rollNumber: String(rollNumber),
          passcode,
        });
        res.json({ student: created });
      } catch (err: any) {
        res.status(400).json({ error: formatSupabaseError(err, 'Failed to add student') });
      }
    }
  );

  app.put(
    '/api/admin/students/:id',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        await updateStudentRecord(String(req.params.id), req.body || {});
        res.json({ success: true });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to update student' });
      }
    }
  );

  app.post(
    '/api/admin/students/bulk-delete',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
        await deleteStudentsByIds(ids);
        res.json({ success: true });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Bulk delete failed' });
      }
    }
  );

  app.put(
    '/api/admin/passcodes',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const major = normalizeMajor(String(req.body?.major || ''));
        const passcode = String(req.body?.passcode || '').trim();
        if (!VALID_MAJORS.includes(major) || !passcode) {
          res.status(400).json({ error: 'Valid major and non-empty passcode required.' });
          return;
        }
        const current = await getAppConfigValue<Record<string, string>>(
          'major_passcodes',
          DEFAULT_MAJOR_PASSCODES
        );
        const updated = { ...current, [major]: passcode };
        await setAppConfigValue('major_passcodes', updated);

        if (!supabase) {
          const store = readLocalStore();
          store.students.forEach((s) => {
            if (normalizeMajor(s.major) === major) s.passcode = passcode;
          });
          writeLocalStore(store);
        } else {
          await supabase
            .from('students')
            .update({ passcode })
            .ilike('major', major === 'Mech' ? '%Mech%' : major);
        }

        res.json({ majorPasscodes: updated });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to update major passcode' });
      }
    }
  );

  async function broadcastToAllTelegramUsers(
    req: Request,
    messageText: string,
    options: { includeWebAppButton?: boolean; buttonLabel?: string } = {}
  ): Promise<{ sentCount: number; failedCount: number; totalTargets: number }> {
    if (!process.env.TELEGRAM_BOT_TOKEN || !messageText.trim()) {
      return { sentCount: 0, failedCount: 0, totalTargets: 0 };
    }
    const [botConfig, users] = await Promise.all([
      getAppConfigValue<BotConfigRecord>('bot_config', DEFAULT_BOT_CONFIG),
      listTelegramBotUsers(),
    ]);
    const chatIds = Array.from(
      new Set(
        users
          .map((u) => u.telegramUserId)
          .filter((id) => /^\d+$/.test(id))
      )
    );
    if (chatIds.length === 0) {
      return { sentCount: 0, failedCount: 0, totalTargets: 0 };
    }

    const webAppUrl = getWebAppBaseUrl(req);
    const replyMarkup =
      options.includeWebAppButton && webAppUrl.startsWith('https://')
        ? {
            inline_keyboard: [
              [
                {
                  text:
                    options.buttonLabel ||
                    botConfig.openAppButtonText ||
                    'Open Voting Web App',
                  web_app: { url: webAppUrl },
                },
              ],
            ],
          }
        : undefined;

    let sentCount = 0;
    let failedCount = 0;
    const batchSize = 20;
    for (let i = 0; i < chatIds.length; i += batchSize) {
      const batch = chatIds.slice(i, i + batchSize);
      const results = await Promise.all(
        batch.map((chatId) =>
          callTelegramApi('sendMessage', {
            chat_id: chatId,
            text: messageText,
            ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
          }).catch(() => ({ ok: false }))
        )
      );
      for (const r of results) {
        if (r?.ok) sentCount++;
        else failedCount++;
      }
    }
    return { sentCount, failedCount, totalTargets: chatIds.length };
  }

  app.put(
    '/api/admin/event-time',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const isoDate = String(req.body?.eventStartTime || '');
        const parsedMs = new Date(isoDate).getTime();
        if (!isoDate || Number.isNaN(parsedMs)) {
          res.status(400).json({ error: 'Valid ISO timestamp required.' });
          return;
        }
        await setAppConfigValue('event_start_time', isoDate);

        const currentStatus = await getAppConfigValue<VotingStatusConfigRecord>(
          'voting_status_config',
          DEFAULT_VOTING_STATUS_CONFIG
        );
        const nextStatus: VotingStatusConfigRecord = {
          lockReason:
            typeof req.body?.lockReason === 'string'
              ? req.body.lockReason.trim()
              : currentStatus.lockReason,
          unlockLabel:
            typeof req.body?.unlockLabel === 'string'
              ? req.body.unlockLabel.trim()
              : currentStatus.unlockLabel,
          autoNotifyUsers: currentStatus.autoNotifyUsers,
        };
        if (
          typeof req.body?.lockReason === 'string' ||
          typeof req.body?.unlockLabel === 'string'
        ) {
          await setAppConfigValue('voting_status_config', nextStatus);
        }

        const nowMs = Date.now();
        const isLocked = parsedMs > nowMs;
        let notifyResult = { sentCount: 0, failedCount: 0, totalTargets: 0 };

        if (nextStatus.autoNotifyUsers) {
          let broadcastMsg = '';
          if (!isLocked) {
            const roundLine = nextStatus.unlockLabel
              ? `\nအစီအစဉ်: ${nextStatus.unlockLabel}`
              : '';
            broadcastMsg = `Voting ကို ဖွင့်လှစ် (Unlock) လိုက်ပါပြီ။${roundLine}\n\nအောက်ပါခလုတ်ကို နှိပ်၍ နှစ်သက်ရာ King & Queen များကို ယခုပင် မဲပေးနိုင်ပါပြီ။`;
          } else if (parsedMs - nowMs > 180 * 24 * 60 * 60 * 1000) {
            const reasonLine = nextStatus.lockReason
              ? `\nအကြောင်းအရာ: ${nextStatus.lockReason}`
              : '';
            broadcastMsg = `Voting ကို ယာယီပိတ် (Lock) ထားလိုက်ပါပြီ။${reasonLine}\nမဲပေးချိန် ပြန်လည်ဖွင့်လှစ်သည့်အခါ ထပ်မံအကြောင်းကြားပေးပါမည်။`;
          } else {
            const scheduleStr = new Date(parsedMs).toLocaleString('en-US', {
              dateStyle: 'medium',
              timeStyle: 'short',
            });
            const reasonLine = nextStatus.lockReason
              ? `\nအကြောင်းအရာ: ${nextStatus.lockReason}`
              : '';
            broadcastMsg = `Voting စတင်ဖွင့်လှစ်မည့်အချိန်ကို သတ်မှတ် (Lock) ထားပါသည်။${reasonLine}\nဖွင့်လှစ်မည့်အချိန်: ${scheduleStr}`;
          }

          notifyResult = await broadcastToAllTelegramUsers(req, broadcastMsg, {
            includeWebAppButton: true,
          });
        }

        res.json({
          eventStartTime: isoDate,
          isLocked,
          votingStatusConfig: nextStatus,
          notifiedUsersCount: notifyResult.sentCount,
          failedUsersCount: notifyResult.failedCount,
        });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to update event time' });
      }
    }
  );

  app.put(
    '/api/admin/voting-status',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const current = await getAppConfigValue<VotingStatusConfigRecord>(
          'voting_status_config',
          DEFAULT_VOTING_STATUS_CONFIG
        );
        const next: VotingStatusConfigRecord = {
          lockReason:
            typeof req.body?.lockReason === 'string'
              ? req.body.lockReason.trim()
              : current.lockReason,
          unlockLabel:
            typeof req.body?.unlockLabel === 'string'
              ? req.body.unlockLabel.trim()
              : current.unlockLabel,
          autoNotifyUsers:
            typeof req.body?.autoNotifyUsers === 'boolean'
              ? req.body.autoNotifyUsers
              : current.autoNotifyUsers,
        };
        await setAppConfigValue('voting_status_config', next);
        res.json({ votingStatusConfig: next });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to update voting status' });
      }
    }
  );

  app.put(
    '/api/admin/event-info',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const current = await getAppConfigValue<EventInfoConfigRecord>(
          'event_info_config',
          DEFAULT_EVENT_INFO_CONFIG
        );
        const rawTheme = String(req.body?.theme ?? current.theme ?? 'harry-potter').trim();
        const theme = VALID_THEMES.includes(rawTheme) ? rawTheme : 'harry-potter';
        const next: EventInfoConfigRecord = {
          eventScope: String(req.body?.eventScope ?? current.eventScope).trim() || 'ALL',
          appTitle: String(req.body?.appTitle ?? current.appTitle).trim() || current.appTitle,
          appSubtitle:
            String(req.body?.appSubtitle ?? current.appSubtitle).trim() || current.appSubtitle,
          badgeText:
            String(req.body?.badgeText ?? current.badgeText).trim() || current.badgeText,
          footerText:
            String(req.body?.footerText ?? current.footerText).trim() || current.footerText,
          winnerHeading:
            String(req.body?.winnerHeading ?? current.winnerHeading).trim() ||
            current.winnerHeading,
          theme,
        };
        await setAppConfigValue('event_info_config', next);
        res.json({ eventInfoConfig: next });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to update event info' });
      }
    }
  );

  app.put(
    '/api/admin/winner-config',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const config: WinnerConfigRecord = {
          isAnnounced: Boolean(req.body?.isAnnounced),
          kingId: req.body?.kingId ? String(req.body.kingId) : null,
          queenId: req.body?.queenId ? String(req.body.queenId) : null,
          princeId: req.body?.princeId ? String(req.body.princeId) : null,
          princessId: req.body?.princessId ? String(req.body.princessId) : null,
        };
        await setAppConfigValue('winner_config', config);

        const votingStatus = await getAppConfigValue<VotingStatusConfigRecord>(
          'voting_status_config',
          DEFAULT_VOTING_STATUS_CONFIG
        );

        let notifyResult = { sentCount: 0, failedCount: 0, totalTargets: 0 };
        if (config.isAnnounced && votingStatus.autoNotifyUsers) {
          const candidates = await listCandidates();
          const king = candidates.find((c) => c.id === config.kingId);
          const queen = candidates.find((c) => c.id === config.queenId);
          const prince = candidates.find((c) => c.id === config.princeId);
          const princess = candidates.find((c) => c.id === config.princessId);
          const winnerLines = [
            king ? `King: #${king.candidateNumber} ${king.name} (${king.major})` : '',
            queen ? `Queen: #${queen.candidateNumber} ${queen.name} (${queen.major})` : '',
            prince ? `Prince: #${prince.candidateNumber} ${prince.name} (${prince.major})` : '',
            princess ? `Princess: #${princess.candidateNumber} ${princess.name} (${princess.major})` : '',
          ].filter(Boolean);

          const revealMessage = [
            'TU Hmawbi Fresher Welcome · Official Winner Reveal',
            '',
            'တရားဝင် ရွေးချယ်ခံရသော King, Queen, Prince နှင့် Princess များကို ကြေညာလိုက်ပါပြီ။',
            ...(winnerLines.length > 0 ? ['', ...winnerLines] : []),
            '',
            'အောက်ပါခလုတ်ကို နှိပ်၍ Winner Reveal စာမျက်နှာတွင် ကြည့်ရှုနိုင်ပါသည်။',
          ].join('\n');

          notifyResult = await broadcastToAllTelegramUsers(req, revealMessage, {
            includeWebAppButton: true,
            buttonLabel: 'View Winner Reveal',
          });
        }

        res.json({
          winnerConfig: config,
          notifiedUsersCount: notifyResult.sentCount,
          failedUsersCount: notifyResult.failedCount,
        });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to update winner config' });
      }
    }
  );

  app.post(
    '/api/admin/votes/reset',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const resetActivity = Boolean(req.body?.resetActivity);
        if (!supabase) {
          const store = readLocalStore();
          store.votes = [];
          store.students.forEach((s) => {
            s.hasVoted = false;
            s.telegramUserId = null;
            s.telegramUsername = null;
            s.telegramName = null;
            s.votedAt = null;
          });
          store.telegramUsers.forEach((u) => {
            u.hasVoted = false;
          });
          if (resetActivity) {
            store.voteActivities = {};
          }
          writeLocalStore(store);
        } else {
          await supabase
            .from('votes')
            .delete()
            .neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase
            .from('students')
            .update({
              has_voted: false,
              telegram_user_id: null,
              telegram_username: null,
              telegram_name: null,
              voted_at: null,
            })
            .neq('id', '00000000-0000-0000-0000-000000000000');
          try {
            await supabase
              .from('telegram_users')
              .update({ has_voted: false })
              .neq('telegram_user_id', '');
          } catch {
            // optional table
          }
          if (resetActivity) {
            await clearAllVoteActivities();
          }
        }
        res.json({ success: true, activityReset: resetActivity });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to reset votes' });
      }
    }
  );

  app.put(
    '/api/admin/bot/config',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const current = await getAppConfigValue<BotConfigRecord>(
          'bot_config',
          DEFAULT_BOT_CONFIG
        );
        const next: BotConfigRecord = {
          welcomeMessage: String(req.body?.welcomeMessage ?? current.welcomeMessage),
          openAppButtonText: String(
            req.body?.openAppButtonText ?? current.openAppButtonText
          ),
          voteConfirmationMessage: String(
            req.body?.voteConfirmationMessage ?? current.voteConfirmationMessage
          ),
          alreadyVotedMessage: String(
            req.body?.alreadyVotedMessage ?? current.alreadyVotedMessage
          ),
          rulesNotice: String(req.body?.rulesNotice ?? current.rulesNotice),
        };
        await setAppConfigValue('bot_config', next);
        res.json({ botConfig: next });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to save bot messages' });
      }
    }
  );

  app.post(
    '/api/admin/bot/broadcast',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const messageText = String(req.body?.message || '').trim();
        const target = String(req.body?.target || 'all');
        const customChatId = String(req.body?.customChatId || '').trim();
        const includeWebAppButton = Boolean(req.body?.includeWebAppButton);

        if (!messageText) {
          res.status(400).json({ error: 'Message text is required.' });
          return;
        }
        if (!process.env.TELEGRAM_BOT_TOKEN) {
          res.status(400).json({
            error: 'TELEGRAM_BOT_TOKEN is not configured in environment secrets.',
          });
          return;
        }

        const botConfig = await getAppConfigValue<BotConfigRecord>(
          'bot_config',
          DEFAULT_BOT_CONFIG
        );
        const webAppUrl = getWebAppBaseUrl(req);

        const replyMarkup =
          includeWebAppButton && webAppUrl.startsWith('https://')
            ? {
                inline_keyboard: [
                  [
                    {
                      text: botConfig.openAppButtonText || 'Open Voting Web App',
                      web_app: { url: webAppUrl },
                    },
                  ],
                ],
              }
            : undefined;

        let chatIds: string[] = [];
        if (target === 'custom') {
          if (!customChatId) {
            res.status(400).json({ error: 'Target Chat ID or @username is required.' });
            return;
          }
          chatIds = [customChatId];
        } else {
          const users = await listTelegramBotUsers();
          const filtered = users.filter((u) => {
            if (!/^\d+$/.test(u.telegramUserId)) return false;
            if (target === 'voted') return u.hasVoted;
            if (target === 'not_voted') return !u.hasVoted;
            return true;
          });
          chatIds = Array.from(new Set(filtered.map((u) => u.telegramUserId)));
        }

        if (chatIds.length === 0) {
          res.status(400).json({
            error:
              target === 'all'
                ? 'No users have started the bot yet.'
                : 'No matching recipients found for this filter.',
          });
          return;
        }

        let sentCount = 0;
        let failedCount = 0;
        const batchSize = 15;
        for (let i = 0; i < chatIds.length; i += batchSize) {
          const batch = chatIds.slice(i, i + batchSize);
          const results = await Promise.all(
            batch.map((chatId) =>
              callTelegramApi('sendMessage', {
                chat_id: chatId,
                text: messageText,
                ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
              }).catch(() => ({ ok: false }))
            )
          );
          for (const result of results) {
            if (result?.ok) sentCount++;
            else failedCount++;
          }
        }

        res.json({ sentCount, failedCount, totalTargets: chatIds.length });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Broadcast failed' });
      }
    }
  );

  app.post(
    '/api/admin/god/assign-votes',
    requireGodAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const kingId = String(req.body?.kingId || '').trim();
        const queenId = String(req.body?.queenId || '').trim();
        const voteCount = Number(req.body?.voteCount);

        if (!kingId || !queenId) {
          res.status(400).json({ error: 'Both kingId and queenId are required.' });
          return;
        }
        if (!Number.isInteger(voteCount) || voteCount < 1) {
          res.status(400).json({ error: 'voteCount must be an integer >= 1.' });
          return;
        }

        const candidates = await listCandidates();
        const king = candidates.find((c) => c.id === kingId && c.gender === 'Male');
        const queen = candidates.find((c) => c.id === queenId && c.gender === 'Female');
        if (!king) {
          res.status(400).json({ error: 'Invalid Male King candidate.' });
          return;
        }
        if (!queen) {
          res.status(400).json({ error: 'Invalid Female Queen candidate.' });
          return;
        }

        const nowMs = Date.now();
        const now = new Date(nowMs).toISOString();

        if (!supabase) {
          const store = readLocalStore();
          const votedStudentIds = new Set(store.votes.map((v) => String(v.voterId)));
          const remaining = store.students.filter(
            (s) => !s.hasVoted && !votedStudentIds.has(String(s.id))
          );

          if (remaining.length === 0) {
            res.status(400).json({ error: 'No remaining unvoted students available.' });
            return;
          }
          if (voteCount > remaining.length) {
            res.status(400).json({
              error: `Requested ${voteCount} votes, but only ${remaining.length} unvoted students remain.`,
            });
            return;
          }

          // Uniform Fisher-Yates shuffle using crypto.randomInt
          const pool = [...remaining];
          for (let i = pool.length - 1; i > 0; i--) {
            const j = crypto.randomInt(0, i + 1);
            [pool[i], pool[j]] = [pool[j], pool[i]];
          }
          const chosen = pool.slice(0, voteCount);
          const studentMap = new Map(store.students.map((s) => [String(s.id), s]));

          chosen.forEach((student, idx) => {
            const voteTs = new Date(
              nowMs - ((idx * 373 + (idx % 7) * 199) % 45000)
            ).toISOString();
            store.votes.push({
              id: `vote-${crypto.randomUUID().slice(0, 8)}`,
              voterId: student.id,
              kingId: king.id,
              queenId: queen.id,
              telegramUserId: null,
              telegramUsername: null,
              telegramName: null,
              studentName: student.name,
              studentYear: student.year,
              studentMajor: student.major,
              studentRollNumber: student.rollNumber,
              createdAt: voteTs,
            });
            const sRec = studentMap.get(String(student.id));
            if (sRec) {
              sRec.hasVoted = true;
              sRec.votedAt = voteTs;
            }
          });

          writeLocalStore(store);

          res.json({
            success: true,
            appliedCount: chosen.length,
            remainingUnvotedCount: remaining.length - chosen.length,
            kingName: king.name,
            queenName: queen.name,
          });
          return;
        }

        // Supabase path
        const [allStudents, allVotes] = await Promise.all([listStudents(), listVotes()]);
        const votedStudentIds = new Set(allVotes.map((v) => String(v.voterId)));
        const remaining = allStudents.filter(
          (s) => !s.hasVoted && !votedStudentIds.has(String(s.id))
        );

        if (remaining.length === 0) {
          res.status(400).json({ error: 'No remaining unvoted students available.' });
          return;
        }
        if (voteCount > remaining.length) {
          res.status(400).json({
            error: `Requested ${voteCount} votes, but only ${remaining.length} unvoted students remain.`,
          });
          return;
        }

        const pool = [...remaining];
        for (let i = pool.length - 1; i > 0; i--) {
          const j = crypto.randomInt(0, i + 1);
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        const chosen = pool.slice(0, voteCount);

        const CHUNK_SIZE = 200;
        const voteRows = chosen.map((student, idx) => {
          const voteTs = new Date(
            nowMs - ((idx * 373 + (idx % 7) * 199) % 45000)
          ).toISOString();
          return {
            id: `vote-${crypto.randomUUID().slice(0, 8)}`,
            voter_id: student.id,
            king_id: king.id,
            queen_id: queen.id,
            telegram_user_id: null,
            telegram_username: null,
            telegram_name: null,
            student_name: student.name,
            student_year: student.year,
            student_major: student.major,
            student_roll_number: student.rollNumber,
            created_at: voteTs,
          };
        });

        for (let i = 0; i < voteRows.length; i += CHUNK_SIZE) {
          const chunk = voteRows.slice(i, i + CHUNK_SIZE);
          const { error: insertErr } = await supabase.from('votes').insert(chunk);
          if (insertErr) throw insertErr;
        }

        const chosenIds = chosen.map((s) => s.id);
        for (let i = 0; i < chosenIds.length; i += CHUNK_SIZE) {
          const idChunk = chosenIds.slice(i, i + CHUNK_SIZE);
          const { error: updateErr } = await supabase
            .from('students')
            .update({ has_voted: true, voted_at: now })
            .in('id', idChunk);
          if (updateErr) throw updateErr;
        }

        res.json({
          success: true,
          appliedCount: chosen.length,
          remainingUnvotedCount: remaining.length - chosen.length,
          kingName: king.name,
          queenName: queen.name,
        });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to assign votes' });
      }
    }
  );

  app.post(
    '/api/admin/staff',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const telegramUserId = String(req.body?.telegramUserId || '').trim();
        const name = String(req.body?.name || '').trim();
        const role = req.body?.role === 'Volunteer' ? 'Volunteer' : 'Committee';

        if (!/^\d{4,20}$/.test(telegramUserId)) {
          res.status(400).json({ error: 'Valid numeric Telegram User ID is required.' });
          return;
        }
        if (telegramUserId === ADMIN_TELEGRAM_ID || telegramUserId === GOD_TELEGRAM_ID) {
          res.status(400).json({ error: 'This Telegram ID already has full Admin access.' });
          return;
        }

        const members = await listStaffMembers();
        const existingIdx = members.findIndex(
          (m) => m.telegramUserId === telegramUserId
        );
        const now = new Date().toISOString();
        if (existingIdx !== -1) {
          members[existingIdx] = {
            ...members[existingIdx],
            name: name || members[existingIdx].name,
            role,
            isEnv: false,
          };
        } else {
          members.unshift({
            telegramUserId,
            name: name || `${role} (${telegramUserId})`,
            role,
            addedAt: now,
            lastActiveAt: null,
            lastAction: null,
            accessCount: 0,
          });
        }
        await saveStaffMembers(members);
        res.json({ staffMembers: await listStaffMembers() });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to save staff member' });
      }
    }
  );

  app.delete(
    '/api/admin/staff/:telegramUserId',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const targetId = String(req.params.telegramUserId || '').trim();
        const members = await listStaffMembers();
        const filtered = members.filter((m) => m.telegramUserId !== targetId);
        await saveStaffMembers(filtered);
        res.json({ staffMembers: await listStaffMembers() });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to remove staff member' });
      }
    }
  );

  app.post(
    '/api/admin/export/send-telegram',
    requireResultsViewerAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const token = process.env.TELEGRAM_BOT_TOKEN;
        if (!token) {
          res.status(400).json({ error: 'TELEGRAM_BOT_TOKEN is not configured.' });
          return;
        }
        const chatId = req.adminUser?.telegramUserId;
        if (!chatId || !/^\d+$/.test(chatId)) {
          res.status(400).json({ error: 'Valid Telegram user ID is required.' });
          return;
        }
        const filename = String(req.body?.filename || 'voting_results.txt')
          .replace(/[^a-zA-Z0-9._-]/g, '_');
        const content = String(req.body?.content || '');
        const mimeType = String(req.body?.mimeType || 'text/plain;charset=utf-8');
        if (!content) {
          res.status(400).json({ error: 'Export content is empty.' });
          return;
        }

        const apiBase = (process.env.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(
          /\/$/,
          ''
        );
        const form = new FormData();
        form.append('chat_id', chatId);
        form.append('caption', `Exported: ${filename}`);
        form.append('document', new Blob([content], { type: mimeType }), filename);

        const resp = await fetch(`${apiBase}/bot${token}/sendDocument`, {
          method: 'POST',
          body: form,
        });
        const data = (await resp.json()) as { ok?: boolean; description?: string };
        if (!data?.ok) {
          res.status(502).json({
            error: data?.description || 'Failed to send file via Telegram Bot',
          });
          return;
        }
        res.json({ success: true, filename });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to export to Telegram' });
      }
    }
  );

  app.post(
    '/api/admin/bot/set-webhook',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        if (!process.env.TELEGRAM_BOT_TOKEN) {
          res.status(400).json({
            error: 'TELEGRAM_BOT_TOKEN is not configured in environment secrets.',
          });
          return;
        }
        const host = req.headers['x-forwarded-host'] || req.headers.host;
        const proto = req.headers['x-forwarded-proto'] || 'https';
        const baseUrl = String(
          req.body?.baseUrl ||
            process.env.TELEGRAM_WEBAPP_URL ||
            (host ? `${proto}://${host}` : '')
        ).replace(/\/$/, '');

        if (!baseUrl.startsWith('https://')) {
          res.status(400).json({
            error: 'Telegram webhooks require an HTTPS public URL.',
          });
          return;
        }

        // Pull any queued /start updates before activating the webhook
        const syncedUsersCount = await syncPendingTelegramUpdates(baseUrl).catch(() => 0);

        const webhookUrl = `${baseUrl}/api/telegram/webhook`;
        const webhookPayload: Record<string, unknown> = {
          url: webhookUrl,
          allowed_updates: ['message', 'edited_message', 'callback_query', 'my_chat_member'],
        };
        const secretToken = getTelegramWebhookSecretToken();
        if (secretToken) {
          webhookPayload.secret_token = secretToken;
        }
        const result = await callTelegramApi('setWebhook', webhookPayload);

        const commandsResult = await callTelegramApi('setMyCommands', {
          commands: [
            { command: 'start', description: 'Welcome & open Voting Web App' },
            { command: 'status', description: 'Check your vote status' },
            { command: 'rules', description: 'View voting rules & schedule' },
          ],
        });

        const botConfig = await getAppConfigValue<BotConfigRecord>(
          'bot_config',
          DEFAULT_BOT_CONFIG
        );
        await callTelegramApi('setChatMenuButton', {
          menu_button: {
            type: 'web_app',
            text: botConfig.openAppButtonText || 'Vote Now',
            web_app: { url: baseUrl },
          },
        });

        res.json({ result, commandsResult, webhookUrl, syncedUsersCount });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to register webhook' });
      }
    }
  );

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  return app;
}

export async function startTelegramBotPolling(webAppUrl = ''): Promise<() => void> {
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    console.warn('TELEGRAM_BOT_TOKEN is missing; skipping 24/7 bot polling.');
    return () => {};
  }

  let stopped = false;
  const cleanWebAppUrl = webAppUrl.replace(/\/$/, '');

  const processUpdate = async (update: any) => {
    if (!update || typeof update !== 'object') return;
    const recordUser = async (from: any): Promise<{ tgId: string; tgName: string } | null> => {
      if (!from || from.is_bot || !from.id) return null;
      const tgId = String(from.id);
      const tgUsername = from.username ? `@${from.username}` : '';
      const tgName =
        [from.first_name, from.last_name].filter(Boolean).join(' ').trim() ||
        tgUsername ||
        `User ${tgId}`;
      const voted = await hasTelegramUserVoted(tgId);
      await upsertTelegramBotUser({
        telegramUserId: tgId,
        telegramUsername: tgUsername,
        telegramName: tgName,
        hasVoted: voted,
      });
      return { tgId, tgName };
    };

    const cb = update?.callback_query;
    if (cb?.from) {
      const user = await recordUser(cb.from);
      if (user) {
        await callTelegramApi('answerCallbackQuery', { callback_query_id: cb.id }).catch(() => {});
        const dataStr = String(cb.data || 'bot:menu');
        const actionMap: Record<string, 'menu' | 'rules' | 'status'> = {
          'bot:menu': 'menu',
          'bot:rules': 'rules',
          'bot:status': 'status',
        };
        const reply = await buildInteractiveBotReply(actionMap[dataStr] || 'menu', {
          tgId: user.tgId,
          tgName: user.tgName,
          webAppUrl: cleanWebAppUrl,
        });
        const chatId = cb.message?.chat?.id || user.tgId;
        const messageId = cb.message?.message_id;
        if (messageId && chatId) {
          const editRes = await callTelegramApi('editMessageText', {
            chat_id: chatId,
            message_id: messageId,
            text: reply.text,
            reply_markup: reply.reply_markup,
          });
          if (
            !editRes?.ok &&
            !String(editRes?.description || '').toLowerCase().includes('message is not modified')
          ) {
            await callTelegramApi('sendMessage', {
              chat_id: chatId,
              text: reply.text,
              reply_markup: reply.reply_markup,
            });
          }
        } else {
          await callTelegramApi('sendMessage', {
            chat_id: chatId,
            text: reply.text,
            reply_markup: reply.reply_markup,
          });
        }
      }
      return;
    }

    const message = update?.message || update?.edited_message;
    if (message?.from && message?.chat?.id && !message.from.is_bot) {
      const user = await recordUser(message.from);
      if (user) {
        const text = String(message.text || '').trim();
        const commandToken = text.split(/\s+/)[0].split('@')[0].toLowerCase();
        let action: 'menu' | 'rules' | 'status' = 'menu';
        if (commandToken === '/rules') action = 'rules';
        else if (commandToken === '/status') action = 'status';
        const reply = await buildInteractiveBotReply(action, {
          tgId: user.tgId,
          tgName: user.tgName,
          webAppUrl: cleanWebAppUrl,
        });
        await callTelegramApi('sendMessage', {
          chat_id: message.chat.id,
          text: reply.text,
          reply_markup: reply.reply_markup,
        });
      }
      return;
    }

    const member = update?.my_chat_member;
    if (member?.from && !member.from.is_bot) {
      await recordUser(member.from);
    }
  };

  (async () => {
    try {
      await callTelegramApi('deleteWebhook', { drop_pending_updates: false });
      await callTelegramApi('setMyCommands', {
        commands: [
          { command: 'start', description: 'Welcome & open Voting Web App' },
          { command: 'status', description: 'Check your vote status' },
          { command: 'rules', description: 'View voting rules & schedule' },
        ],
      });
      if (cleanWebAppUrl.startsWith('https://')) {
        const botConfig = await getAppConfigValue<BotConfigRecord>(
          'bot_config',
          DEFAULT_BOT_CONFIG
        );
        await callTelegramApi('setChatMenuButton', {
          menu_button: {
            type: 'web_app',
            text: botConfig.openAppButtonText || 'Vote Now',
            web_app: { url: cleanWebAppUrl },
          },
        });
      }
      console.log('Telegram bot 24/7 long-polling started.');
    } catch {
      // ignore initial setup failure and keep polling
    }

    let offset = 0;
    while (!stopped) {
      try {
        const res = await callTelegramApi('getUpdates', {
          offset,
          timeout: 25,
          limit: 100,
          allowed_updates: ['message', 'edited_message', 'callback_query', 'my_chat_member'],
        });
        if (res?.ok && Array.isArray(res.result)) {
          for (const upd of res.result) {
            if (typeof upd.update_id === 'number' && upd.update_id >= offset) {
              offset = upd.update_id + 1;
            }
            await processUpdate(upd).catch(() => {});
          }
        } else {
          await new Promise((r) => setTimeout(r, 3000));
        }
      } catch {
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  })();

  return () => {
    stopped = true;
  };
}
