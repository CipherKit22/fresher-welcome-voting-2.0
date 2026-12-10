import {
  BotConfig,
  Candidate,
  StudentInfo,
  TelegramBotUser,
  TelegramUserInfo,
  VoteRecord,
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

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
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
  rulesNotice: string;
}

export const fetchPublicBootstrap = () =>
  requestJson<BootstrapResponse>('/api/public/bootstrap');

export const initTelegramSession = () => {
  const { initData, telegramUser } = getTelegramContext();
  return requestJson<{ telegramUser: TelegramUserInfo | null; hasVoted: boolean }>(
    '/api/telegram/session',
    {
      method: 'POST',
      body: JSON.stringify({ initData, fallbackTelegramUser: telegramUser }),
    }
  );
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

// --- Admin Auth ---

export const fetchAdminStatus = () =>
  requestJson<{ envPasscodeActive: boolean; needsSetup: boolean }>(
    '/api/admin/status'
  );

export const bootstrapAdminAccount = (username: string, password: string) =>
  requestJson<{ token: string; role: 'SuperAdmin'; username: string }>(
    '/api/admin/bootstrap',
    {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }
  );

export const loginAdminAccount = (username: string, password: string) =>
  requestJson<{ token: string; role: 'SuperAdmin' | 'Admin'; username: string }>(
    '/api/admin/login',
    {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }
  );

// --- Admin Overview & Actions ---

export interface AdminOverviewResponse {
  candidates: Candidate[];
  students: StudentInfo[];
  votes: VoteRecord[];
  tally: { Male: Record<string, number>; Female: Record<string, number> };
  totalVotes: number;
  majorPasscodes: Record<string, string>;
  eventStartTime: string;
  winnerConfig: WinnerConfig;
  botConfig: BotConfig;
  telegramUsers: TelegramBotUser[];
  botConfigured: boolean;
}

export const fetchAdminOverview = (token: string) =>
  requestJson<AdminOverviewResponse>('/api/admin/overview', {}, token);

export const adminAddCandidate = (
  token: string,
  payload: Omit<Candidate, 'id'>
) =>
  requestJson<{ candidate: Candidate }>(
    '/api/admin/candidates',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );

export const adminUpdateCandidate = (
  token: string,
  id: string,
  payload: Partial<Candidate>
) =>
  requestJson<{ success: boolean }>(
    `/api/admin/candidates/${id}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );

export const adminDeleteCandidate = (token: string, id: string) =>
  requestJson<{ success: boolean }>(
    `/api/admin/candidates/${id}`,
    { method: 'DELETE' },
    token
  );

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

export const adminUpdateEventTime = (token: string, eventStartTime: string) =>
  requestJson<{ eventStartTime: string }>(
    '/api/admin/event-time',
    { method: 'PUT', body: JSON.stringify({ eventStartTime }) },
    token
  );

export const adminUpdateWinnerConfig = (token: string, config: WinnerConfig) =>
  requestJson<{ winnerConfig: WinnerConfig }>(
    '/api/admin/winner-config',
    { method: 'PUT', body: JSON.stringify(config) },
    token
  );

export const adminResetAllVotes = (token: string) =>
  requestJson<{ success: boolean }>(
    '/api/admin/votes/reset',
    { method: 'POST' },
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
    target: 'all' | 'custom';
    customChatId?: string;
    includeWebAppButton?: boolean;
  }
) =>
  requestJson<{ sentCount: number; failedCount: number }>(
    '/api/admin/bot/broadcast',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );

export const adminSetTelegramWebhook = (token: string, baseUrl?: string) =>
  requestJson<{ result: any; webhookUrl: string }>(
    '/api/admin/bot/set-webhook',
    { method: 'POST', body: JSON.stringify({ baseUrl }) },
    token
  );
