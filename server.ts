import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createServer as createViteServer } from 'vite';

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
}

interface AdminCredRecord {
  username: string;
  salt: string;
  hash: string;
  role: 'SuperAdmin' | 'Admin';
}

interface LocalStoreData {
  candidates: CandidateRecord[];
  students: StudentRecord[];
  votes: VoteRecord[];
  telegramUsers: TelegramBotUserRecord[];
  majorPasscodes: Record<string, string>;
  eventStartTime: string;
  winnerConfig: WinnerConfigRecord;
  botConfig: BotConfigRecord;
  adminCredentials: AdminCredRecord | null;
}

interface AuthenticatedRequest extends Request {
  adminUser?: {
    username: string;
    role: 'SuperAdmin' | 'Admin';
  };
}

// ---------- Constants ----------

const PORT = 3000;
const VALID_MAJORS = ['Civil', 'Archi', 'EP', 'EC', 'CEIT', 'Mech', 'MC'];
const VALID_YEARS = [
  '1st year',
  '2nd year',
  '3rd year',
  '4th year 1st sem',
  '4th year 2nd sem',
  '5th year',
  '6th year',
  'Master 1st Year',
  'Master 2nd Year',
];

const DEFAULT_MAJOR_PASSCODES: Record<string, string> = {
  Civil: 'CIVIL2026',
  Archi: 'ARCHI2026',
  EP: 'EP2026',
  EC: 'EC2026',
  CEIT: 'CEIT2026',
  Mech: 'MECH2026',
  MC: 'MC2026',
};

const DEFAULT_BOT_CONFIG: BotConfigRecord = {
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

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || '';

const supabase: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

// ---------- Seed Data for Local Persistence ----------

function createDefaultStore(): LocalStoreData {
  const now = new Date().toISOString();
  return {
    candidates: [
      {
        id: 'cand-king-1',
        name: 'Kyaw Zin Htet',
        candidateNumber: 1,
        major: 'CEIT',
        year: '1st year',
        gender: 'Male',
        image: '/src/assets/images/candidate_king_one_1796904566987.jpg',
      },
      {
        id: 'cand-king-2',
        name: 'Min Khant Ko',
        candidateNumber: 2,
        major: 'Civil',
        year: '1st year',
        gender: 'Male',
        image: '/src/assets/images/candidate_king_two_1796904570497.jpg',
      },
      {
        id: 'cand-queen-1',
        name: 'Su Myat Noe',
        candidateNumber: 1,
        major: 'Archi',
        year: '1st year',
        gender: 'Female',
        image: '/src/assets/images/candidate_queen_one_1796904565661.jpg',
      },
      {
        id: 'cand-queen-2',
        name: 'Hnin Wai Lwin',
        candidateNumber: 2,
        major: 'EC',
        year: '1st year',
        gender: 'Female',
        image: '/src/assets/images/candidate_queen_two_1796904567771.jpg',
      },
    ],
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
        year: '4th year 1st sem',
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
    botConfig: { ...DEFAULT_BOT_CONFIG },
    adminCredentials: null,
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
      botConfig: { ...DEFAULT_BOT_CONFIG, ...(parsed.botConfig || {}) },
      adminCredentials: parsed.adminCredentials ?? null,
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
  if (!supabase) {
    const store = readLocalStore();
    if (key === 'major_passcodes') return store.majorPasscodes as unknown as T;
    if (key === 'event_start_time') return store.eventStartTime as unknown as T;
    if (key === 'winner_config') return store.winnerConfig as unknown as T;
    if (key === 'bot_config') return store.botConfig as unknown as T;
    if (key === 'admin_credentials') return store.adminCredentials as unknown as T;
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
    return JSON.parse(data.value) as T;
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
    else if (key === 'bot_config') store.botConfig = value as BotConfigRecord;
    else if (key === 'admin_credentials') store.adminCredentials = value as AdminCredRecord | null;
    writeLocalStore(store);
    return;
  }

  const serialized = typeof value === 'string' ? value : JSON.stringify(value);
  const { error } = await supabase
    .from('app_config')
    .upsert({ key, value: serialized }, { onConflict: 'key' });
  if (error) throw error;
}

async function listCandidates(): Promise<CandidateRecord[]> {
  if (!supabase) {
    return readLocalStore().candidates.sort((a, b) => a.candidateNumber - b.candidateNumber);
  }
  const { data, error } = await supabase.from('candidates').select('*');
  if (error) throw error;
  return (data || [])
    .map((c: any) => {
      let number = c.candidate_number;
      let name = c.name || '';
      if (!number && typeof name === 'string') {
        const match = name.match(/^(\d+)\.\s+(.*)/);
        if (match) {
          number = parseInt(match[1], 10);
          name = match[2];
        }
      }
      return {
        id: String(c.id),
        name,
        candidateNumber: number || 0,
        major: c.major,
        year: c.year,
        gender: c.gender === 'Female' ? 'Female' : 'Male',
        image: c.image || '',
      } as CandidateRecord;
    })
    .sort((a, b) => a.candidateNumber - b.candidateNumber);
}

async function createCandidate(input: Omit<CandidateRecord, 'id'>): Promise<CandidateRecord> {
  if (!supabase) {
    const store = readLocalStore();
    const record: CandidateRecord = {
      ...input,
      id: `cand-${crypto.randomUUID().slice(0, 8)}`,
    };
    store.candidates.push(record);
    writeLocalStore(store);
    return record;
  }

  const payload = {
    name: `${input.candidateNumber}. ${input.name}`,
    major: input.major,
    year: input.year || '1st year',
    gender: input.gender,
    image: input.image,
  };
  const { data, error } = await supabase.from('candidates').insert([payload]).select().single();
  if (error) throw error;
  return {
    id: String(data.id),
    name: input.name,
    candidateNumber: input.candidateNumber,
    major: data.major,
    year: data.year,
    gender: data.gender,
    image: data.image,
  };
}

async function updateCandidateById(id: string, updates: Partial<CandidateRecord>): Promise<void> {
  if (!supabase) {
    const store = readLocalStore();
    const idx = store.candidates.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Candidate not found');
    store.candidates[idx] = { ...store.candidates[idx], ...updates };
    writeLocalStore(store);
    return;
  }

  const existingList = await listCandidates();
  const existing = existingList.find((c) => c.id === id);
  if (!existing) throw new Error('Candidate not found');

  const nextNum = updates.candidateNumber ?? existing.candidateNumber;
  const nextName = updates.name ?? existing.name;

  const dbUpdates: Record<string, unknown> = {
    name: `${nextNum}. ${nextName}`,
  };
  if (updates.major) dbUpdates.major = updates.major;
  if (updates.gender) dbUpdates.gender = updates.gender;
  if (updates.image) dbUpdates.image = updates.image;
  if (updates.year) dbUpdates.year = updates.year;

  const { error } = await supabase.from('candidates').update(dbUpdates).eq('id', id);
  if (error) throw error;
}

async function deleteCandidateById(id: string): Promise<void> {
  if (!supabase) {
    const store = readLocalStore();
    store.candidates = store.candidates.filter((c) => c.id !== id);
    writeLocalStore(store);
    return;
  }
  const { error } = await supabase.from('candidates').delete().eq('id', id);
  if (error) throw error;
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
  while (true) {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .neq('type', 'Teacher')
      .range(from, from + batchSize - 1)
      .order('created_at', { ascending: false });
    if (error) throw error;
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < batchSize) break;
    from += batchSize;
  }

  return all.map((s) => ({
    id: String(s.id),
    name: s.name,
    year: s.year,
    major: normalizeMajor(s.major),
    rollNumber: String(s.roll_number),
    passcode: s.passcode,
    hasVoted: Boolean(s.has_voted),
    telegramUserId: s.telegram_user_id || null,
    telegramUsername: s.telegram_username || null,
    telegramName: s.telegram_name || null,
    votedAt: s.voted_at || null,
    createdAt: s.created_at,
  }));
}

async function findMatchingStudent(
  year: string,
  major: string,
  rollNumber: string
): Promise<StudentRecord | null> {
  const normMajor = normalizeMajor(major);
  const normRoll = rollNumber.trim().toLowerCase();
  const normYear = year.trim().toLowerCase();

  if (!supabase) {
    const store = readLocalStore();
    return (
      store.students.find(
        (s) =>
          s.year.trim().toLowerCase() === normYear &&
          normalizeMajor(s.major).toLowerCase() === normMajor.toLowerCase() &&
          s.rollNumber.trim().toLowerCase() === normRoll
      ) || null
    );
  }

  let query = supabase
    .from('students')
    .select('*')
    .neq('type', 'Teacher')
    .ilike('year', year.trim())
    .ilike('roll_number', rollNumber.trim());

  if (normMajor === 'Mech') {
    query = query.or('major.ilike.Mech,major.ilike.Mechanical');
  } else {
    query = query.ilike('major', normMajor);
  }

  const { data, error } = await query.maybeSingle();
  if (error || !data) return null;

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

async function getStudentById(id: string): Promise<StudentRecord | null> {
  if (!supabase) {
    return readLocalStore().students.find((s) => s.id === id) || null;
  }
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('id', id)
    .neq('type', 'Teacher')
    .maybeSingle();
  if (error || !data) return null;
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

    // If un-voting or unlinking, also remove their vote record so they can vote again if admin allows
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
    createdAt: v.created_at,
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
  if (!user.telegramUserId) return;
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

  try {
    await supabase.from('telegram_users').upsert(
      {
        telegram_user_id: user.telegramUserId,
        telegram_username: user.telegramUsername,
        telegram_name: user.telegramName,
        last_seen_at: now,
        ...(user.hasVoted !== undefined ? { has_voted: user.hasVoted } : {}),
      },
      { onConflict: 'telegram_user_id' }
    );
  } catch {
    // Table optional if user hasn't run SQL migration yet
  }
}

async function listTelegramBotUsers(): Promise<TelegramBotUserRecord[]> {
  if (!supabase) {
    return readLocalStore().telegramUsers;
  }
  try {
    const { data, error } = await supabase
      .from('telegram_users')
      .select('*')
      .order('last_seen_at', { ascending: false });
    if (error || !data) return [];
    return data.map((u: any) => ({
      telegramUserId: String(u.telegram_user_id),
      telegramUsername: u.telegram_username || '',
      telegramName: u.telegram_name || '',
      lastSeenAt: u.last_seen_at,
      hasVoted: Boolean(u.has_voted),
    }));
  } catch {
    return [];
  }
}

// ---------- Telegram Cryptographic Verification & Bot API ----------

interface VerifiedTelegramIdentity {
  telegramUserId: string;
  telegramUsername: string;
  telegramName: string;
  verifiedByTelegram: boolean;
}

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

    const authDate = Number(params.get('auth_date') || '0');
    if (authDate > 0 && Math.floor(Date.now() / 1000) - authDate > 86400) {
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
    // Parse user from initData when bot token isn't configured in preview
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
          },
        };
      }
    } catch {
      // fall through
    }
  }

  // Fallback for browser preview testing when opened outside Telegram
  const fallback = body?.fallbackTelegramUser;
  if (fallback && typeof fallback.telegramUserId === 'string' && fallback.telegramUserId.trim()) {
    return {
      identity: {
        telegramUserId: fallback.telegramUserId.trim(),
        telegramUsername: String(fallback.telegramUsername || '').trim(),
        telegramName: String(fallback.telegramName || 'Web Preview User').trim(),
        verifiedByTelegram: false,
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
  const resp = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return resp.json();
}

// ---------- Admin Auth Helpers ----------

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, useSalt, 64).toString('hex');
  return { salt: useSalt, hash: derived };
}

function verifyPasswordHash(password: string, salt: string, expectedHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function signAdminToken(payload: { username: string; role: 'SuperAdmin' | 'Admin' }): string {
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

function verifyAdminToken(
  token: string
): { username: string; role: 'SuperAdmin' | 'Admin' } | null {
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
    return { username: decoded.username, role: decoded.role };
  } catch {
    return null;
  }
}

function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const user = verifyAdminToken(token);
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired admin session' });
    return;
  }
  req.adminUser = user;
  next();
}

// ---------- Express App & Routes ----------

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  // Serve generated images directly so paths work in both dev & production builds
  app.use(
    '/src/assets/images',
    express.static(path.resolve(process.cwd(), 'src/assets/images'))
  );

  // --- Public API ---

  app.get('/api/public/bootstrap', async (_req: Request, res: Response) => {
    try {
      const [candidates, eventStartTime, winnerConfig, botConfig] = await Promise.all([
        listCandidates(),
        getAppConfigValue<string>('event_start_time', new Date(Date.now() - 60000).toISOString()),
        getAppConfigValue<WinnerConfigRecord>('winner_config', {
          isAnnounced: false,
          kingId: null,
          queenId: null,
        }),
        getAppConfigValue<BotConfigRecord>('bot_config', DEFAULT_BOT_CONFIG),
      ]);
      res.json({
        candidates,
        eventStartTime,
        winnerConfig,
        rulesNotice: botConfig.rulesNotice || DEFAULT_BOT_CONFIG.rulesNotice,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load voting data' });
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
        res.json({ telegramUser: null, hasVoted: false });
        return;
      }

      const voted = await hasTelegramUserVoted(identity.telegramUserId);
      await upsertTelegramBotUser({
        telegramUserId: identity.telegramUserId,
        telegramUsername: identity.telegramUsername,
        telegramName: identity.telegramName,
        hasVoted: voted,
      });

      res.json({
        telegramUser: {
          telegramUserId: identity.telegramUserId,
          telegramUsername: identity.telegramUsername,
          telegramName: identity.telegramName,
          isTelegramWebApp: identity.verifiedByTelegram,
        },
        hasVoted: voted,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Session error' });
    }
  });

  // Step 3: Lookup student after user enters Year, Major, Roll Number, and Major Passcode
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
      res.status(500).json({ error: err?.message || 'Lookup failed' });
    }
  });

  // Step 4: Confirm identity and submit vote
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
      if (!identity || !identity.telegramUserId) {
        res.status(400).json({
          error: 'Telegram account identity is required to cast a vote.',
        });
        return;
      }

      // Check event timing & winner announcement
      const [eventStartTime, winnerConfig, botConfig] = await Promise.all([
        getAppConfigValue<string>('event_start_time', new Date(Date.now() - 60000).toISOString()),
        getAppConfigValue<WinnerConfigRecord>('winner_config', {
          isAnnounced: false,
          kingId: null,
          queenId: null,
        }),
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

      // Enforce one vote per Telegram User ID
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

      // Verify student record and enforce one vote per Student
      const student = await getStudentById(String(studentId));
      if (
        !student ||
        student.year.toLowerCase() !== String(year).trim().toLowerCase() ||
        normalizeMajor(student.major).toLowerCase() !== normMajor.toLowerCase() ||
        student.rollNumber.trim().toLowerCase() !== String(rollNumber).trim().toLowerCase()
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

      // Validate candidates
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
            prince_id: null,
            princess_id: null,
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

      // Send automated confirmation message via Telegram Bot if numeric chat ID & bot token exist
      if (process.env.TELEGRAM_BOT_TOKEN && /^\d+$/.test(identity.telegramUserId)) {
        const receiptText = (
          botConfig.voteConfirmationMessage || DEFAULT_BOT_CONFIG.voteConfirmationMessage
        )
          .replace(/\{name\}/g, student.name)
          .replace(/\{year\}/g, student.year)
          .replace(/\{major\}/g, student.major)
          .replace(/\{roll\}/g, student.rollNumber)
          .replace(/\{king\}/g, `#${king.candidateNumber} ${king.name}`)
          .replace(/\{queen\}/g, `#${queen.candidateNumber} ${queen.name}`);

        callTelegramApi('sendMessage', {
          chat_id: identity.telegramUserId,
          text: receiptText,
        }).catch(() => {});
      }

      res.json({
        success: true,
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
      res.status(500).json({ error: err?.message || 'Vote submission failed' });
    }
  });

  // --- Telegram Bot Webhook ---

  app.post('/api/telegram/webhook', async (req: Request, res: Response) => {
    try {
      const secretHeader = req.headers['x-telegram-bot-api-secret-token'];
      if (
        process.env.TELEGRAM_WEBHOOK_SECRET &&
        secretHeader !== process.env.TELEGRAM_WEBHOOK_SECRET
      ) {
        res.status(401).json({ ok: false });
        return;
      }

      const update = req.body;
      const message = update?.message || update?.edited_message;
      if (message?.from && message?.chat?.id) {
        const tgId = String(message.from.id);
        const tgUsername = message.from.username ? `@${message.from.username}` : '';
        const tgName =
          [message.from.first_name, message.from.last_name]
            .filter(Boolean)
            .join(' ')
            .trim() ||
          tgUsername ||
          `User ${tgId}`;

        const voted = await hasTelegramUserVoted(tgId);
        await upsertTelegramBotUser({
          telegramUserId: tgId,
          telegramUsername: tgUsername,
          telegramName: tgName,
          hasVoted: voted,
        });

        const text = String(message.text || '').trim();
        if (text.startsWith('/start') || text.startsWith('/vote')) {
          const botConfig = await getAppConfigValue<BotConfigRecord>(
            'bot_config',
            DEFAULT_BOT_CONFIG
          );
          const host = req.headers['x-forwarded-host'] || req.headers.host;
          const proto = req.headers['x-forwarded-proto'] || 'https';
          const webAppUrl =
            process.env.TELEGRAM_WEBAPP_URL || (host ? `${proto}://${host}` : '');

          const payload: Record<string, unknown> = {
            chat_id: message.chat.id,
            text: botConfig.welcomeMessage || DEFAULT_BOT_CONFIG.welcomeMessage,
          };
          if (webAppUrl) {
            payload.reply_markup = {
              inline_keyboard: [
                [
                  {
                    text: botConfig.openAppButtonText || 'Open Voting Web App',
                    web_app: { url: webAppUrl },
                  },
                ],
              ],
            };
          }
          await callTelegramApi('sendMessage', payload);
        }
      }

      res.json({ ok: true });
    } catch {
      res.json({ ok: true });
    }
  });

  // --- Admin Auth Routes ---

  app.get('/api/admin/status', async (_req: Request, res: Response) => {
    try {
      const envPasscodeActive = Boolean(
        process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0
      );
      const savedCreds = await getAppConfigValue<AdminCredRecord | null>(
        'admin_credentials',
        null
      );
      res.json({
        envPasscodeActive,
        needsSetup: !envPasscodeActive && !savedCreds,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to check admin status' });
    }
  });

  app.post('/api/admin/bootstrap', async (req: Request, res: Response) => {
    try {
      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      if (envPasscode) {
        res.status(403).json({ error: 'Admin passcode is managed via environment settings.' });
        return;
      }
      const existing = await getAppConfigValue<AdminCredRecord | null>(
        'admin_credentials',
        null
      );
      if (existing) {
        res.status(409).json({ error: 'Admin account has already been initialized.' });
        return;
      }

      const username = String(req.body?.username || 'admin').trim();
      const password = String(req.body?.password || '');
      if (username.length < 3 || password.length < 6) {
        res.status(400).json({
          error: 'Username must be at least 3 characters and password at least 6 characters.',
        });
        return;
      }

      const { salt, hash } = hashPassword(password);
      const creds: AdminCredRecord = { username, salt, hash, role: 'SuperAdmin' };
      await setAppConfigValue('admin_credentials', creds);

      const token = signAdminToken({ username, role: 'SuperAdmin' });
      res.json({ token, role: 'SuperAdmin', username });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Bootstrap failed' });
    }
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    try {
      const username = String(req.body?.username || '').trim();
      const password = String(req.body?.password || '');

      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      if (envPasscode) {
        const expectedBuf = Buffer.from(envPasscode, 'utf8');
        const providedBuf = Buffer.from(password, 'utf8');
        if (
          expectedBuf.length === providedBuf.length &&
          crypto.timingSafeEqual(expectedBuf, providedBuf)
        ) {
          const token = signAdminToken({
            username: username || 'admin',
            role: 'SuperAdmin',
          });
          res.json({ token, role: 'SuperAdmin', username: username || 'admin' });
          return;
        }
        res.status(401).json({ error: 'Invalid admin credentials.' });
        return;
      }

      const savedCreds = await getAppConfigValue<AdminCredRecord | null>(
        'admin_credentials',
        null
      );
      if (!savedCreds) {
        res.status(400).json({ error: 'Admin account not yet initialized.' });
        return;
      }

      if (
        username.toLowerCase() !== savedCreds.username.toLowerCase() ||
        !verifyPasswordHash(password, savedCreds.salt, savedCreds.hash)
      ) {
        res.status(401).json({ error: 'Invalid username or password.' });
        return;
      }

      const token = signAdminToken({
        username: savedCreds.username,
        role: savedCreds.role,
      });
      res.json({ token, role: savedCreds.role, username: savedCreds.username });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Login failed' });
    }
  });

  // --- Protected Admin Routes ---

  app.get(
    '/api/admin/overview',
    requireAdminAuth,
    async (_req: AuthenticatedRequest, res: Response) => {
      try {
        const [
          candidates,
          students,
          votes,
          majorPasscodes,
          eventStartTime,
          winnerConfig,
          botConfig,
          telegramUsers,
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
          getAppConfigValue<BotConfigRecord>('bot_config', DEFAULT_BOT_CONFIG),
          listTelegramBotUsers(),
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
          students,
          votes,
          tally,
          totalVotes: votes.length,
          majorPasscodes,
          eventStartTime,
          winnerConfig,
          botConfig,
          telegramUsers,
          botConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN),
        });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to load admin overview' });
      }
    }
  );

  // Candidates CRUD
  app.post(
    '/api/admin/candidates',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { name, candidateNumber, major, year, gender, image } = req.body || {};
        if (!name || !major || !gender) {
          res.status(400).json({ error: 'Name, major, and gender are required.' });
          return;
        }
        const created = await createCandidate({
          name: String(name).trim(),
          candidateNumber: Number(candidateNumber) || 0,
          major: normalizeMajor(String(major)),
          year: String(year || '1st year'),
          gender: gender === 'Female' ? 'Female' : 'Male',
          image: String(image || '/src/assets/images/candidate_king_one_1796904566987.jpg'),
        });
        res.json({ candidate: created });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to add candidate' });
      }
    }
  );

  app.put(
    '/api/admin/candidates/:id',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        await updateCandidateById(String(req.params.id), req.body || {});
        res.json({ success: true });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to update candidate' });
      }
    }
  );

  app.delete(
    '/api/admin/candidates/:id',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        await deleteCandidateById(String(req.params.id));
        res.json({ success: true });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to delete candidate' });
      }
    }
  );

  // Students CRUD (No Teachers)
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
        res.status(400).json({ error: err?.message || 'Failed to add student' });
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

  // Major Passcodes (1 passcode per Major)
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

        // Sync passcode onto students of that major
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

  // Settings (Event Timing & Vote Reset)
  app.put(
    '/api/admin/event-time',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const isoDate = String(req.body?.eventStartTime || '');
        if (!isoDate || Number.isNaN(new Date(isoDate).getTime())) {
          res.status(400).json({ error: 'Valid ISO timestamp required.' });
          return;
        }
        await setAppConfigValue('event_start_time', isoDate);
        res.json({ eventStartTime: isoDate });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to update event time' });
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
        };
        await setAppConfigValue('winner_config', config);
        res.json({ winnerConfig: config });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to update winner config' });
      }
    }
  );

  app.post(
    '/api/admin/votes/reset',
    requireAdminAuth,
    async (_req: AuthenticatedRequest, res: Response) => {
      try {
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
        }
        res.json({ success: true });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to reset votes' });
      }
    }
  );

  // Bot Messages Configuration & Broadcast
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
        const target = String(req.body?.target || 'all'); // 'all' | 'custom'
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
        const host = req.headers['x-forwarded-host'] || req.headers.host;
        const proto = req.headers['x-forwarded-proto'] || 'https';
        const webAppUrl =
          process.env.TELEGRAM_WEBAPP_URL || (host ? `${proto}://${host}` : '');

        const replyMarkup =
          includeWebAppButton && webAppUrl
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
          chatIds = users
            .map((u) => u.telegramUserId)
            .filter((id) => /^\d+$/.test(id));
        }

        if (chatIds.length === 0) {
          res.status(400).json({
            error: 'No valid Telegram recipients found yet.',
          });
          return;
        }

        let sentCount = 0;
        let failedCount = 0;
        for (const chatId of chatIds) {
          const result = await callTelegramApi('sendMessage', {
            chat_id: chatId,
            text: messageText,
            ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
          });
          if (result?.ok) sentCount++;
          else failedCount++;
        }

        res.json({ sentCount, failedCount });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Broadcast failed' });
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

        const webhookUrl = `${baseUrl}/api/telegram/webhook`;
        const webhookPayload: Record<string, unknown> = { url: webhookUrl };
        if (process.env.TELEGRAM_WEBHOOK_SECRET) {
          webhookPayload.secret_token = process.env.TELEGRAM_WEBHOOK_SECRET;
        }
        const result = await callTelegramApi('setWebhook', webhookPayload);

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

        res.json({ result, webhookUrl });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to register webhook' });
      }
    }
  );

  // --- Vite / Static Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
