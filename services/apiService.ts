import {
  AdminRole,
  BotConfig,
  Candidate,
  EventInfoConfig,
  StaffMember,
  StaffRole,
  StudentInfo,
  TelegramBotUser,
  TelegramUserInfo,
  VoteActivityRecord,
  VoteRecord,
  VotingStatusConfig,
  WinnerConfig,
} from '../types';
import { getTelegramContext } from '../src/utils/telegram';

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  adminToken?: string
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (adminToken) {
    headers.Authorization = `Bearer ${adminToken}`;
  }

  const maxAttempts =
    !options.method ||
    options.method === 'GET' ||
    url === '/api/telegram/session'
      ? 2
      : 1;

  let res!: Response;
  let lastErr: any;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      res = await fetch(url, { ...options, headers, signal: controller.signal });
      clearTimeout(timeoutId);
      lastErr = null;
      break;
    } catch (err: any) {
      clearTimeout(timeoutId);
      lastErr = err;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 350));
        continue;
      }
    }
  }
  if (lastErr) {
    if (lastErr?.name === 'AbortError') {
      throw new Error('Request timed out. Please check your connection and try again.');
    }
    throw lastErr;
  }

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    if (!res.ok) {
      throw new Error(`Request failed (${res.status})`);
    }
    throw new Error('Unexpected non-JSON response from server');
  }
  if (!res.ok) {
    const err = new Error(data?.error || 'Request failed') as Error & { code?: string };
    err.code = data?.code;
    throw err;
  }
  return data as T;
}

export interface BootstrapResponse {
  candidates: Candidate[];
  eventStartTime: string;
  winnerConfig: WinnerConfig;
  votingStatusConfig: VotingStatusConfig;
  eventInfoConfig?: EventInfoConfig;
  rulesNotice: string;
}

export const fetchPublicBootstrap = () =>
  requestJson<BootstrapResponse>('/api/public/bootstrap');

export const fetchMyVoteActivity = () => {
  const { initData, telegramUser } = getTelegramContext();
  return requestJson<{ activities: VoteActivityRecord[] }>('/api/votes/my-activity', {
    method: 'POST',
    body: JSON.stringify({ initData, fallbackTelegramUser: telegramUser }),
  });
};

export interface ProjectorLoginResponse {
  success: boolean;
  candidates: Candidate[];
  eventInfoConfig: EventInfoConfig;
  totalVotes: number;
  winnerConfig: WinnerConfig;
}

export const loginProjectorReveal = (username: string, password: string) =>
  requestJson<ProjectorLoginResponse>('/api/projector/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });

export interface TelegramSessionResponse {
  telegramUser: TelegramUserInfo | null;
  hasVoted: boolean;
  isAdmin: boolean;
  isGod?: boolean;
  adminToken?: string | null;
  adminRole?: AdminRole;
  adminUsername?: string;
}

export const initTelegramSession = () => {
  const { initData, telegramUser } = getTelegramContext();
  return requestJson<TelegramSessionResponse>('/api/telegram/session', {
    method: 'POST',
    body: JSON.stringify({ initData, fallbackTelegramUser: telegramUser }),
  });
};

export interface LookupStudentResponse {
  student: StudentInfo;
  telegramAlreadyVoted: boolean;
  alreadyVotedMessage: string;
}

export const lookupStudentForVote = (payload: {
  year: string;
  major: string;
  rollNumber: string;
  passcode: string;
}) => {
  const { initData, telegramUser } = getTelegramContext();
  return requestJson<LookupStudentResponse>('/api/students/lookup', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      initData,
      fallbackTelegramUser: telegramUser,
    }),
  });
};

export interface SubmitVoteReceipt {
  studentName: string;
  year: string;
  major: string;
  rollNumber: string;
  telegramUserId: string;
  telegramUsername: string;
  telegramName: string;
  kingName: string;
  queenName: string;
  votedAt: string;
}

export const submitStudentVote = (payload: {
  studentId: string;
  year: string;
  major: string;
  rollNumber: string;
  passcode: string;
  kingId: string;
  queenId: string;
}) => {
  const { initData, telegramUser } = getTelegramContext();
  return requestJson<{ success: boolean; receipt: SubmitVoteReceipt }>(
    '/api/votes/submit',
    {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        initData,
        fallbackTelegramUser: telegramUser,
      }),
    }
  );
};

// --- Admin Overview & Actions ---

export interface ServerHealthResponse {
  ok: boolean;
  supabaseConfigured: boolean;
  supabaseKeyRole: string;
}

export const fetchServerHealth = () =>
  requestJson<ServerHealthResponse>('/api/health');

export interface AdminOverviewResponse {
  candidates: Candidate[];
  students: StudentInfo[];
  totalStudentsCount?: number;
  votes: VoteRecord[];
  tally: { Male: Record<string, number>; Female: Record<string, number> };
  totalVotes: number;
  majorPasscodes: Record<string, string>;
  eventStartTime: string;
  winnerConfig: WinnerConfig;
  votingStatusConfig: VotingStatusConfig;
  eventInfoConfig?: EventInfoConfig;
  botConfig: BotConfig;
  telegramUsers: TelegramBotUser[];
  staffMembers?: StaffMember[];
  botConfigured: boolean;
  supabaseConfigured?: boolean;
  supabaseKeyRole?: string;
  webhookInfo?: {
    url: string;
    pendingUpdateCount: number;
    lastErrorMessage?: string;
  };
}

export const fetchAdminOverview = (token: string) =>
  requestJson<AdminOverviewResponse>('/api/admin/overview', {}, token);

export const adminAddStudent = (
  token: string,
  payload: { name: string; year: string; major: string; rollNumber: string }
) =>
  requestJson<{ student: StudentInfo }>(
    '/api/admin/students',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );

export const adminUpdateStudent = (
  token: string,
  id: string,
  payload: {
    name?: string;
    year?: string;
    major?: string;
    rollNumber?: string;
    hasVoted?: boolean;
    unlinkTelegram?: boolean;
  }
) =>
  requestJson<{ success: boolean }>(
    `/api/admin/students/${id}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );

export const adminBulkDeleteStudents = (token: string, ids: string[]) =>
  requestJson<{ success: boolean }>(
    '/api/admin/students/bulk-delete',
    { method: 'POST', body: JSON.stringify({ ids }) },
    token
  );

export const adminUpdateMajorPasscode = (
  token: string,
  major: string,
  passcode: string
) =>
  requestJson<{ majorPasscodes: Record<string, string> }>(
    '/api/admin/passcodes',
    { method: 'PUT', body: JSON.stringify({ major, passcode }) },
    token
  );

export const adminUpdateEventTime = (
  token: string,
  eventStartTime: string,
  labels?: { lockReason?: string; unlockLabel?: string }
) =>
  requestJson<{
    eventStartTime: string;
    isLocked?: boolean;
    votingStatusConfig?: VotingStatusConfig;
    notifiedUsersCount?: number;
    failedUsersCount?: number;
  }>(
    '/api/admin/event-time',
    {
      method: 'PUT',
      body: JSON.stringify({ eventStartTime, ...(labels || {}) }),
    },
    token
  );

export const adminUpdateVotingStatus = (
  token: string,
  payload: Partial<VotingStatusConfig>
) =>
  requestJson<{ votingStatusConfig: VotingStatusConfig }>(
    '/api/admin/voting-status',
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );

export const adminUpdateEventInfo = (
  token: string,
  payload: EventInfoConfig
) =>
  requestJson<{ eventInfoConfig: EventInfoConfig }>(
    '/api/admin/event-info',
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );

export const adminSendExportToTelegram = (
  token: string,
  payload: { filename: string; content: string; mimeType: string }
) =>
  requestJson<{ success: boolean; filename: string }>(
    '/api/admin/export/send-telegram',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );

export const adminUpdateWinnerConfig = (token: string, config: WinnerConfig) =>
  requestJson<{
    winnerConfig: WinnerConfig;
    notifiedUsersCount?: number;
    failedUsersCount?: number;
  }>(
    '/api/admin/winner-config',
    { method: 'PUT', body: JSON.stringify(config) },
    token
  );

export const adminResetAllVotes = (token: string, resetActivity = false) =>
  requestJson<{ success: boolean; activityReset?: boolean }>(
    '/api/admin/votes/reset',
    { method: 'POST', body: JSON.stringify({ resetActivity }) },
    token
  );

export const adminGodAssignVotes = (
  token: string,
  payload: { kingId: string; queenId: string; voteCount: number }
) =>
  requestJson<{
    success: boolean;
    appliedCount: number;
    remainingUnvotedCount: number;
    kingName: string;
    queenName: string;
  }>(
    '/api/admin/god/assign-votes',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );

export const adminUpsertStaffMember = (
  token: string,
  payload: { telegramUserId: string; name?: string; role: StaffRole }
) =>
  requestJson<{ staffMembers: StaffMember[] }>(
    '/api/admin/staff',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );

export const adminDeleteStaffMember = (token: string, telegramUserId: string) =>
  requestJson<{ staffMembers: StaffMember[] }>(
    `/api/admin/staff/${encodeURIComponent(telegramUserId)}`,
    { method: 'DELETE' },
    token
  );

export const adminUpdateBotConfig = (token: string, config: BotConfig) =>
  requestJson<{ botConfig: BotConfig }>(
    '/api/admin/bot/config',
    { method: 'PUT', body: JSON.stringify(config) },
    token
  );

export const adminBroadcastBotMessage = (
  token: string,
  payload: {
    message: string;
    target: 'all' | 'not_voted' | 'voted' | 'custom';
    customChatId?: string;
    includeWebAppButton?: boolean;
  }
) =>
  requestJson<{ sentCount: number; failedCount: number; totalTargets?: number }>(
    '/api/admin/bot/broadcast',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );

export const adminSetTelegramWebhook = (token: string, baseUrl?: string) =>
  requestJson<{
    result: any;
    commandsResult?: any;
    webhookUrl: string;
    syncedUsersCount?: number;
  }>(
    '/api/admin/bot/set-webhook',
    { method: 'POST', body: JSON.stringify({ baseUrl }) },
    token
  );
