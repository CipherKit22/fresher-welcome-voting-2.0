export enum Year {
  Y1 = "1st year",
  Y2 = "2nd year",
  Y3 = "3rd year",
  Y4 = "4th year",
  Y5S1 = "5th year 1st sem",
  Y5S2 = "5th year 2nd sem",
  Y6 = "6th year",
  Master1 = "Master 1st Year",
  Master2 = "Master 2nd Year"
}

export enum Major {
  Civil = "Civil",
  Archi = "Archi",
  EP = "EP",
  EC = "EC",
  CEIT = "CEIT",
  Mech = "Mech",
  MC = "MC"
}

export enum AdminRole {
  God = "God",
  SuperAdmin = "SuperAdmin",
  Admin = "Admin",
  Committee = "Committee",
  Volunteer = "Volunteer"
}

export type StaffRole = 'Committee' | 'Volunteer';

export interface StaffMember {
  telegramUserId: string;
  name: string;
  role: StaffRole;
  addedAt: string;
  lastActiveAt?: string | null;
  lastAction?: string | null;
  accessCount?: number;
  telegramUsername?: string | null;
  telegramName?: string | null;
  hasVoted?: boolean;
  isEnv?: boolean;
}

export interface TelegramUserInfo {
  telegramUserId: string;
  telegramUsername: string;
  telegramName: string;
  isTelegramWebApp: boolean;
}

export interface StudentInfo {
  id: string;
  name: string;
  year: Year | string;
  major: Major | string;
  rollNumber: string;
  hasVoted: boolean;
  passcode?: string;
  telegramUserId?: string | null;
  telegramUsername?: string | null;
  telegramName?: string | null;
  votedAt?: string | null;
}

export interface Candidate {
  id: string;
  name: string;
  candidateNumber: number;
  major: Major | string;
  year?: string;
  gender: 'Male' | 'Female';
  image: string;
}

export interface Votes {
  male: string | null;
  female: string | null;
}

export interface WinnerConfig {
  isAnnounced: boolean;
  kingId: string | null;
  queenId: string | null;
  princeId?: string | null;
  princessId?: string | null;
}

export interface VotingStatusConfig {
  lockReason: string;
  unlockLabel: string;
  autoNotifyUsers: boolean;
}

export interface VoteActivityRecord {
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

export type EventScope =
  | 'ALL'
  | 'CEIT'
  | 'Civil'
  | 'Archi'
  | 'EP'
  | 'EC'
  | 'Mech'
  | 'MC';

export type AppTheme = 'harry-potter' | 'royal-gold' | 'modern-tech' | 'rose-garden';

export interface EventInfoConfig {
  eventScope: EventScope;
  appTitle: string;
  appSubtitle: string;
  badgeText: string;
  footerText: string;
  winnerHeading: string;
  theme?: AppTheme;
}

export interface BotConfig {
  welcomeMessage: string;
  openAppButtonText: string;
  voteConfirmationMessage: string;
  alreadyVotedMessage: string;
  rulesNotice: string;
}

export interface TelegramBotUser {
  telegramUserId: string;
  telegramUsername: string;
  telegramName: string;
  lastSeenAt: string;
  hasVoted: boolean;
}

export interface VoteRecord {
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
