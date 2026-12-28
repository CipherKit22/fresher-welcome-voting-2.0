import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  BellOff,
  Bot,
  Check,
  Code2,
  Copy,
  Crown,
  Download,
  Edit3,
  Eye,
  FileText,
  KeyRound,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  AdminRole,
  BotConfig,
  Candidate,
  EventInfoConfig,
  EventScope,
  Major,
  StaffMember,
  StaffRole,
  StudentInfo,
  TelegramBotUser,
  VoteRecord,
  VotingStatusConfig,
  WinnerConfig,
  Year,
} from '../types';
import {
  APP_LOGO_PATH,
  APP_THEMES,
  DEFAULT_BOT_CONFIG,
  DEFAULT_EVENT_INFO,
  DEFAULT_MAJOR_PASSCODES,
  getDefaultEventInfoForScope,
  STUDENT_MAJORS,
  STUDENT_YEARS,
} from '../constants';
import {
  adminAddStudent,
  adminBroadcastBotMessage,
  adminBulkDeleteStudents,
  adminDeleteStaffMember,
  adminGodAssignVotes,
  adminResetAllVotes,
  adminSendExportToTelegram,
  adminSetTelegramWebhook,
  adminUpdateBotConfig,
  adminUpdateEventInfo,
  adminUpdateEventTime,
  adminUpdateMajorPasscode,
  adminUpdateStudent,
  adminUpdateVotingStatus,
  adminUpdateWinnerConfig,
  adminUpsertStaffMember,
  fetchAdminOverview,
  fetchServerHealth,
} from '../services/apiService';

interface AdminDashboardProps {
  adminToken: string;
  adminRole: AdminRole;
  adminUsername: string;
  onSwitchToVoting: () => void;
  onSessionExpired?: () => void;
}

type AdminTab =
  | 'results'
  | 'candidates'
  | 'students'
  | 'passcodes'
  | 'bot'
  | 'team'
  | 'announcement'
  | 'settings'
  | 'god';

const AdminDashboard: React.FC<AdminDashboardProps> = ({
  adminToken,
  adminRole,
  adminUsername,
  onSwitchToVoting,
  onSessionExpired,
}) => {
  const isGod = adminRole === AdminRole.God;
  const isCommittee = adminRole === AdminRole.Committee;
  const isVolunteer = adminRole === AdminRole.Volunteer;
  const isRestrictedViewer = isCommittee || isVolunteer;
  const [activeTab, setActiveTab] = useState<AdminTab>(
    adminRole === AdminRole.Volunteer ? 'students' : 'results'
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(
    null
  );

  // Core data
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [students, setStudents] = useState<StudentInfo[]>([]);
  const [totalStudentsCount, setTotalStudentsCount] = useState(0);
  const [votes, setVotes] = useState<VoteRecord[]>([]);
  const [tally, setTally] = useState<{
    Male: Record<string, number>;
    Female: Record<string, number>;
  }>({ Male: {}, Female: {} });
  const [totalVotes, setTotalVotes] = useState(0);
  const [majorPasscodes, setMajorPasscodes] = useState<Record<string, string>>({
    ...DEFAULT_MAJOR_PASSCODES,
  });
  const [eventStartTime, setEventStartTime] = useState('');
  const [editingEventTime, setEditingEventTime] = useState('');
  const [winnerConfig, setWinnerConfig] = useState<WinnerConfig>({
    isAnnounced: false,
    kingId: null,
    queenId: null,
  });
  const [votingStatusConfig, setVotingStatusConfig] = useState<VotingStatusConfig>({
    lockReason: '',
    unlockLabel: '',
    autoNotifyUsers: false,
  });
  const [eventInfoConfig, setEventInfoConfig] = useState<EventInfoConfig>(DEFAULT_EVENT_INFO);
  const [savingEventInfo, setSavingEventInfo] = useState(false);
  const [lockReasonInput, setLockReasonInput] = useState('');
  const [unlockLabelInput, setUnlockLabelInput] = useState('');
  const [savingVotingStatus, setSavingVotingStatus] = useState(false);

  const [confirmModal, setConfirmModal] = useState<
    | {
        type: 'lock' | 'unlock' | 'save-time' | 'announce-winners' | 'hide-winners';
        title: string;
        description: string;
        confirmLabel: string;
        tone: 'danger' | 'success' | 'primary';
        onConfirm: () => Promise<void>;
      }
    | {
        type: 'reset-votes';
        title: string;
        description: string;
      }
    | null
  >(null);
  const [resetAlsoActivity, setResetAlsoActivity] = useState(false);
  const [confirmSubmitting, setConfirmSubmitting] = useState(false);

  const [exportModal, setExportModal] = useState<{
    title: string;
    filename: string;
    content: string;
    mimeType: string;
  } | null>(null);
  const [exportSendingTelegram, setExportSendingTelegram] = useState(false);
  const [botConfig, setBotConfig] = useState<BotConfig>(DEFAULT_BOT_CONFIG);
  const [telegramUsers, setTelegramUsers] = useState<TelegramBotUser[]>([]);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [newStaffId, setNewStaffId] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>('Volunteer');
  const [staffSaving, setStaffSaving] = useState(false);

  // God Access state
  const [godKingId, setGodKingId] = useState('');
  const [godQueenId, setGodQueenId] = useState('');
  const [godVoteCount, setGodVoteCount] = useState('10');
  const [godConfirming, setGodConfirming] = useState(false);
  const [godSubmitting, setGodSubmitting] = useState(false);
  const [godFailedImages, setGodFailedImages] = useState<Record<string, boolean>>({});
  const [botConfigured, setBotConfigured] = useState(false);
  const [webhookInfo, setWebhookInfo] = useState<{
    url: string;
    pendingUpdateCount: number;
    lastErrorMessage?: string;
  } | null>(null);

  const [overviewError, setOverviewError] = useState<string>('');
  const [supabaseKeyRole, setSupabaseKeyRole] = useState<string>('');
  const [studentPage, setStudentPage] = useState(1);

  // Student filters & forms
  const [studentSearch, setStudentSearch] = useState('');
  const [filterYear, setFilterYear] = useState('All');
  const [filterMajor, setFilterMajor] = useState('All');
  const [filterStatus, setFilterStatus] = useState<'All' | 'Voted' | 'Pending'>('All');
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());

  // Verified Voter Log filters
  const [voteSearch, setVoteSearch] = useState('');
  const [voteFilterYear, setVoteFilterYear] = useState('All');
  const [voteFilterMajor, setVoteFilterMajor] = useState('All');

  const [showAddStudent, setShowAddStudent] = useState(false);
  const [newStuName, setNewStuName] = useState('');
  const [newStuRoll, setNewStuRoll] = useState('');
  const [newStuYear, setNewStuYear] = useState<Year>(Year.Y1);
  const [newStuMajor, setNewStuMajor] = useState<Major>(Major.CEIT);

  const [editingStudent, setEditingStudent] = useState<
    (StudentInfo & { unlinkTelegram?: boolean }) | null
  >(null);

  // Passcode inline edit
  const [editingPasscodeMajor, setEditingPasscodeMajor] = useState<string | null>(null);
  const [editingPasscodeValue, setEditingPasscodeValue] = useState('');

  // Bot broadcast form
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastTarget, setBroadcastTarget] = useState<
    'all' | 'not_voted' | 'voted' | 'custom'
  >('all');
  const [broadcastChatId, setBroadcastChatId] = useState('');
  const [broadcastIncludeBtn, setBroadcastIncludeBtn] = useState(true);
  const [broadcastSending, setBroadcastSending] = useState(false);
  const [webhookBaseUrl, setWebhookBaseUrl] = useState(
    typeof window !== 'undefined' ? window.location.origin : ''
  );

  // Winner selection state
  const [selectedKingId, setSelectedKingId] = useState('');
  const [selectedQueenId, setSelectedQueenId] = useState('');
  const [selectedPrinceId, setSelectedPrinceId] = useState('');
  const [selectedPrincessId, setSelectedPrincessId] = useState('');
  const [failedCandImages, setFailedCandImages] = useState<Record<string, boolean>>({});

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadOverview = async () => {
    setRefreshing(true);
    try {
      const data = await fetchAdminOverview(adminToken);
      setOverviewError('');
      setSupabaseKeyRole(data.supabaseKeyRole || '');
      setCandidates(data.candidates);
      setStudents(data.students);
      setTotalStudentsCount(
        typeof data.totalStudentsCount === 'number'
          ? data.totalStudentsCount
          : data.students.length
      );
      setVotes(data.votes);
      setTally(data.tally);
      setTotalVotes(data.totalVotes);
      setMajorPasscodes(data.majorPasscodes);
      setEventStartTime(data.eventStartTime);
      setWinnerConfig(data.winnerConfig);
      if (data.votingStatusConfig) {
        setVotingStatusConfig(data.votingStatusConfig);
        setLockReasonInput(data.votingStatusConfig.lockReason || '');
        setUnlockLabelInput(data.votingStatusConfig.unlockLabel || '');
      }
      if (data.eventInfoConfig) {
        setEventInfoConfig(data.eventInfoConfig);
      }
      setSelectedKingId(data.winnerConfig.kingId || '');
      setSelectedQueenId(data.winnerConfig.queenId || '');
      setSelectedPrinceId(data.winnerConfig.princeId || '');
      setSelectedPrincessId(data.winnerConfig.princessId || '');
      setBotConfig(data.botConfig);
      setTelegramUsers(data.telegramUsers);
      setStaffMembers(Array.isArray(data.staffMembers) ? data.staffMembers : []);
      setBotConfigured(data.botConfigured);
      setWebhookInfo(data.webhookInfo || null);

      if (data.eventStartTime) {
        const d = new Date(data.eventStartTime);
        if (!Number.isNaN(d.getTime())) {
          const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16);
          setEditingEventTime(localIso);
        }
      }
    } catch (err: any) {
      if (
        err?.message?.toLowerCase().includes('session') ||
        err?.message?.toLowerCase().includes('unauthorized')
      ) {
        if (onSessionExpired) onSessionExpired();
        else onSwitchToVoting();
      } else {
        const msg = err?.message || 'Failed to load dashboard';
        setOverviewError(msg);
        fetchServerHealth()
          .then((h) => setSupabaseKeyRole(h.supabaseKeyRole || ''))
          .catch(() => {});
        showToast(msg, 'error');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [adminToken]);

  useEffect(() => {
    setStudentPage(1);
  }, [studentSearch, filterYear, filterMajor, filterStatus]);

  const isLocked = eventStartTime
    ? Date.now() < new Date(eventStartTime).getTime()
    : false;

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminAddStudent(adminToken, {
        name: newStuName.trim(),
        year: newStuYear,
        major: newStuMajor,
        rollNumber: newStuRoll.trim(),
      });
      setNewStuName('');
      setNewStuRoll('');
      await loadOverview();
      showToast('Student added');
    } catch (err: any) {
      showToast(err?.message || 'Failed to add student', 'error');
    }
  };

  const handleSaveEditStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    try {
      await adminUpdateStudent(adminToken, editingStudent.id, {
        name: editingStudent.name,
        year: editingStudent.year,
        major: editingStudent.major,
        rollNumber: editingStudent.rollNumber,
        hasVoted: editingStudent.hasVoted,
        unlinkTelegram: editingStudent.unlinkTelegram,
      });
      setEditingStudent(null);
      await loadOverview();
      showToast('Student updated');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update student', 'error');
    }
  };

  const handleBulkDeleteStudents = async () => {
    if (selectedStudentIds.size === 0) return;
    try {
      await adminBulkDeleteStudents(adminToken, Array.from(selectedStudentIds));
      setSelectedStudentIds(new Set());
      await loadOverview();
      showToast('Selected students deleted');
    } catch (err: any) {
      showToast(err?.message || 'Delete failed', 'error');
    }
  };

  const handleSavePasscode = async (major: string) => {
    if (!editingPasscodeValue.trim()) return;
    try {
      await adminUpdateMajorPasscode(adminToken, major, editingPasscodeValue.trim());
      setEditingPasscodeMajor(null);
      setEditingPasscodeValue('');
      await loadOverview();
      showToast(`${major} passcode updated`);
    } catch (err: any) {
      showToast(err?.message || 'Update failed', 'error');
    }
  };

  const handleSaveBotConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminUpdateBotConfig(adminToken, botConfig);
      showToast('Bot messages saved');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save bot config', 'error');
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (broadcastSending) return;
    setBroadcastSending(true);
    try {
      const res = await adminBroadcastBotMessage(adminToken, {
        message: broadcastMessage,
        target: broadcastTarget,
        customChatId: broadcastChatId,
        includeWebAppButton: broadcastIncludeBtn,
      });
      setBroadcastMessage('');
      const failNote =
        res.failedCount > 0 ? ` (${res.failedCount} failed)` : '';
      showToast(`Sent to ${res.sentCount} recipient(s)${failNote}`);
    } catch (err: any) {
      showToast(err?.message || 'Broadcast failed', 'error');
    } finally {
      setBroadcastSending(false);
    }
  };

  const handleSetWebhook = async () => {
    try {
      const res = await adminSetTelegramWebhook(adminToken, webhookBaseUrl);
      if (res.result?.ok) {
        await loadOverview();
        const syncedNote =
          res.syncedUsersCount && res.syncedUsersCount > 0
            ? ` & synced ${res.syncedUsersCount} user(s)`
            : '';
        showToast(`Telegram Webhook, Commands & Menu Button updated${syncedNote}`);
      } else {
        showToast(res.result?.description || 'Webhook failed', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Webhook failed', 'error');
    }
  };

  const handleSaveWinners = async (announce: boolean) => {
    if (announce && (!selectedKingId || !selectedQueenId)) {
      showToast('Select both King and Queen first', 'error');
      return;
    }
    try {
      const res = await adminUpdateWinnerConfig(adminToken, {
        isAnnounced: announce,
        kingId: selectedKingId || null,
        queenId: selectedQueenId || null,
        princeId: selectedPrinceId || null,
        princessId: selectedPrincessId || null,
      });
      await loadOverview();
      if (announce) {
        const sentNote =
          typeof res.notifiedUsersCount === 'number' && res.notifiedUsersCount > 0
            ? ` (notified ${res.notifiedUsersCount} bot users)`
            : '';
        showToast(`Winners published${sentNote}`);
      } else {
        showToast('Winner reveal hidden');
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to update winners', 'error');
    }
  };

  const handleSaveEventInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingEventInfo) return;
    setSavingEventInfo(true);
    try {
      const res = await adminUpdateEventInfo(adminToken, eventInfoConfig);
      setEventInfoConfig(res.eventInfoConfig);
      showToast('Event & App info saved');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save event info', 'error');
    } finally {
      setSavingEventInfo(false);
    }
  };

  const handleToggleAutoNotify = async () => {
    if (savingVotingStatus) return;
    setSavingVotingStatus(true);
    try {
      const nextVal = !votingStatusConfig.autoNotifyUsers;
      const res = await adminUpdateVotingStatus(adminToken, {
        autoNotifyUsers: nextVal,
      });
      setVotingStatusConfig(res.votingStatusConfig);
      showToast(
        nextVal
          ? 'Bot Auto-Notify turned ON'
          : 'Bot Auto-Notify turned OFF'
      );
    } catch (err: any) {
      showToast(err?.message || 'Failed to update notification toggle', 'error');
    } finally {
      setSavingVotingStatus(false);
    }
  };

  const handleSaveLabels = async () => {
    if (savingVotingStatus) return;
    setSavingVotingStatus(true);
    try {
      const res = await adminUpdateVotingStatus(adminToken, {
        lockReason: lockReasonInput.trim(),
        unlockLabel: unlockLabelInput.trim(),
      });
      setVotingStatusConfig(res.votingStatusConfig);
      setLockReasonInput(res.votingStatusConfig.lockReason);
      setUnlockLabelInput(res.votingStatusConfig.unlockLabel);
      showToast('Round & lock labels saved');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save labels', 'error');
    } finally {
      setSavingVotingStatus(false);
    }
  };

  const handleUpdateTiming = async (
    isoTime: string,
    labels?: { lockReason?: string; unlockLabel?: string }
  ) => {
    try {
      const res = await adminUpdateEventTime(adminToken, isoTime, labels);
      await loadOverview();
      const sentNote =
        typeof res.notifiedUsersCount === 'number' && res.notifiedUsersCount > 0
          ? ` (notified ${res.notifiedUsersCount} bot users)`
          : '';
      showToast(`Voting schedule updated${sentNote}`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update time', 'error');
    }
  };

  const handleResetVotes = async (resetActivity: boolean) => {
    try {
      await adminResetAllVotes(adminToken, resetActivity);
      await loadOverview();
      showToast(
        resetActivity
          ? 'All votes, Telegram locks & user activity logs cleared'
          : 'All votes and Telegram voter locks cleared (activity logs kept)'
      );
    } catch (err: any) {
      showToast(err?.message || 'Reset failed', 'error');
    }
  };

  const requestConfirmTiming = (actionType: 'lock' | 'unlock' | 'save-time') => {
    const notifyNote = votingStatusConfig.autoNotifyUsers
      ? 'Bot Auto-Notify is ON — all bot users will receive a message.'
      : 'Bot Auto-Notify is OFF — no bot message will be sent.';

    if (actionType === 'unlock') {
      const labelNote = unlockLabelInput.trim()
        ? `Round Label: "${unlockLabelInput.trim()}". `
        : '';
      setConfirmModal({
        type: 'unlock',
        title: 'Confirm Unlock Voting',
        description: `Voting will be unlocked immediately so students can submit votes. ${labelNote}${notifyNote}`,
        confirmLabel: 'Yes, Unlock Voting',
        tone: 'success',
        onConfirm: () =>
          handleUpdateTiming(new Date().toISOString(), {
            lockReason: lockReasonInput.trim(),
            unlockLabel: unlockLabelInput.trim(),
          }),
      });
      return;
    }

    if (actionType === 'lock') {
      const reasonNote = lockReasonInput.trim()
        ? `Lock Reason: "${lockReasonInput.trim()}". `
        : '';
      setConfirmModal({
        type: 'lock',
        title: 'Confirm Lock Voting',
        description: `Voting will be locked immediately and students cannot submit votes. ${reasonNote}${notifyNote}`,
        confirmLabel: 'Yes, Lock Voting',
        tone: 'danger',
        onConfirm: () =>
          handleUpdateTiming(
            new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
            {
              lockReason: lockReasonInput.trim(),
              unlockLabel: unlockLabelInput.trim(),
            }
          ),
      });
      return;
    }

    if (!editingEventTime) {
      showToast('Select a valid date & time first', 'error');
      return;
    }
    const targetIso = new Date(editingEventTime).toISOString();
    setConfirmModal({
      type: 'save-time',
      title: 'Confirm Schedule Update',
      description: `Set voting start time to ${new Date(targetIso).toLocaleString()}. ${notifyNote}`,
      confirmLabel: 'Save Schedule',
      tone: 'primary',
      onConfirm: () =>
        handleUpdateTiming(targetIso, {
          lockReason: lockReasonInput.trim(),
          unlockLabel: unlockLabelInput.trim(),
        }),
    });
  };

  const requestConfirmWinners = (announce: boolean) => {
    if (announce && (!selectedKingId || !selectedQueenId)) {
      showToast('Select both King and Queen first', 'error');
      return;
    }
    const notifyNote =
      announce && votingStatusConfig.autoNotifyUsers
        ? 'Bot Auto-Notify is ON — all bot users will be notified.'
        : 'Bot Auto-Notify is OFF — no bot message will be sent.';

    setConfirmModal({
      type: announce ? 'announce-winners' : 'hide-winners',
      title: announce ? 'Confirm Winner Announcement' : 'Hide Winner Reveal?',
      description: announce
        ? `This will publish the selected King & Queen to the Winner Reveal page. ${notifyNote}`
        : 'This will hide the Winner Reveal page and re-open the voting view.',
      confirmLabel: announce ? 'Announce Winners' : 'Hide Winner Reveal',
      tone: announce ? 'primary' : 'danger',
      onConfirm: () => handleSaveWinners(announce),
    });
  };

  const handleAddStaffMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const tid = newStaffId.trim();
    if (!/^\d{4,20}$/.test(tid)) {
      showToast('Enter a valid numeric Telegram User ID', 'error');
      return;
    }
    setStaffSaving(true);
    try {
      const res = await adminUpsertStaffMember(adminToken, {
        telegramUserId: tid,
        name: newStaffName.trim() || undefined,
        role: newStaffRole,
      });
      setStaffMembers(res.staffMembers);
      setNewStaffId('');
      setNewStaffName('');
      showToast(`${newStaffRole} (${tid}) saved`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save staff member', 'error');
    } finally {
      setStaffSaving(false);
    }
  };

  const handleRemoveStaffMember = async (telegramUserId: string) => {
    setStaffSaving(true);
    try {
      const res = await adminDeleteStaffMember(adminToken, telegramUserId);
      setStaffMembers(res.staffMembers);
      showToast(`Removed ${telegramUserId}`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to remove staff member', 'error');
    } finally {
      setStaffSaving(false);
    }
  };

  const requestConfirmResetVotes = () => {
    setResetAlsoActivity(false);
    setConfirmModal({
      type: 'reset-votes',
      title: 'Reset All Votes?',
      description:
        'This will permanently clear all vote tallies, student voted flags, and Telegram voter locks.',
    });
  };

  const normalizeFilterVal = (val?: string | null) => (val || '').trim().toLowerCase();

  const {
    availableYears,
    availableMajors,
    yearCounts,
    majorCounts,
    votedMatchingCount,
    pendingMatchingCount,
    filteredStudents,
  } = useMemo(() => {
    const yearMap = new Map<string, string>();
    const majorMap = new Map<string, string>();
    const yCounts: Record<string, number> = {};
    const mCounts: Record<string, number> = {};

    STUDENT_YEARS.forEach((y) => yearMap.set(normalizeFilterVal(y), y));
    STUDENT_MAJORS.forEach((m) => majorMap.set(normalizeFilterVal(m), m));

    for (const s of students) {
      const yKey = normalizeFilterVal(s.year);
      if (yKey) {
        if (!yearMap.has(yKey)) yearMap.set(yKey, (s.year || '').trim());
        yCounts[yKey] = (yCounts[yKey] || 0) + 1;
      }
      const mKey = normalizeFilterVal(s.major);
      if (mKey) {
        if (!majorMap.has(mKey)) majorMap.set(mKey, (s.major || '').trim());
        mCounts[mKey] = (mCounts[mKey] || 0) + 1;
      }
    }

    const q = normalizeFilterVal(studentSearch);
    const selectedYearKey = normalizeFilterVal(filterYear);
    const selectedMajorKey = normalizeFilterVal(filterMajor);

    const matchingBase = students.filter((s) => {
      if (q) {
        const matchesQuery =
          normalizeFilterVal(s.name).includes(q) ||
          normalizeFilterVal(s.rollNumber).includes(q) ||
          normalizeFilterVal(s.telegramUsername).includes(q) ||
          normalizeFilterVal(s.telegramName).includes(q) ||
          normalizeFilterVal(s.telegramUserId).includes(q);
        if (!matchesQuery) return false;
      }
      if (filterYear !== 'All' && normalizeFilterVal(s.year) !== selectedYearKey) {
        return false;
      }
      if (filterMajor !== 'All' && normalizeFilterVal(s.major) !== selectedMajorKey) {
        return false;
      }
      return true;
    });

    let votedCount = 0;
    let pendingCount = 0;
    for (const s of matchingBase) {
      if (s.hasVoted) votedCount += 1;
      else pendingCount += 1;
    }

    const finalFiltered = matchingBase.filter((s) => {
      if (filterStatus === 'Voted' && !s.hasVoted) return false;
      if (filterStatus === 'Pending' && s.hasVoted) return false;
      return true;
    });

    return {
      availableYears: Array.from(yearMap.values()),
      availableMajors: Array.from(majorMap.values()),
      yearCounts: yCounts,
      majorCounts: mCounts,
      votedMatchingCount: votedCount,
      pendingMatchingCount: pendingCount,
      filteredStudents: finalFiltered,
    };
  }, [students, studentSearch, filterYear, filterMajor, filterStatus]);

  const hasActiveStudentFilters =
    studentSearch.trim().length > 0 ||
    filterYear !== 'All' ||
    filterMajor !== 'All' ||
    filterStatus !== 'All';

  const clearStudentFilters = () => {
    setStudentSearch('');
    setFilterYear('All');
    setFilterMajor('All');
    setFilterStatus('All');
  };

  const filteredVotes = useMemo(() => {
    const q = normalizeFilterVal(voteSearch);
    const yKey = normalizeFilterVal(voteFilterYear);
    const mKey = normalizeFilterVal(voteFilterMajor);
    return votes.filter((v) => {
      if (q) {
        const matchesQuery =
          normalizeFilterVal(v.studentName).includes(q) ||
          normalizeFilterVal(v.studentRollNumber).includes(q) ||
          normalizeFilterVal(v.telegramName).includes(q) ||
          normalizeFilterVal(v.telegramUsername).includes(q) ||
          normalizeFilterVal(v.telegramUserId).includes(q) ||
          normalizeFilterVal(v.voterId).includes(q);
        if (!matchesQuery) return false;
      }
      if (voteFilterYear !== 'All' && normalizeFilterVal(v.studentYear) !== yKey) {
        return false;
      }
      if (voteFilterMajor !== 'All' && normalizeFilterVal(v.studentMajor) !== mKey) {
        return false;
      }
      return true;
    });
  }, [votes, voteSearch, voteFilterYear, voteFilterMajor]);

  const exportStudentsCSV = () => {
    const header = 'Name,Year,Major,RollNumber,Status,TelegramName,TelegramUsername,TelegramID';
    const rows = filteredStudents.map(
      (s) =>
        `"${s.name}","${s.year}","${s.major}","${s.rollNumber}","${
          s.hasVoted ? 'Voted' : 'Pending'
        }","${s.telegramName || ''}","${s.telegramUsername || ''}","${
          s.telegramUserId || ''
        }"`
    );
    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `students_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadTextFile = (filename: string, content: string, mimeType: string) => {
    try {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        if (link.parentNode) link.parentNode.removeChild(link);
        URL.revokeObjectURL(url);
      }, 1000);
    } catch {
      // Telegram WebViews may block blob downloads; modal handles Telegram/Copy fallback
    }
  };

  const handleCopyExportText = async (text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showToast('Copied to clipboard');
        return;
      }
    } catch {
      // fallback below
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Copied to clipboard');
    } catch {
      showToast('Select the text and copy manually', 'error');
    } finally {
      document.body.removeChild(ta);
    }
  };

  const handleSendExportToTelegram = async () => {
    if (!exportModal || exportSendingTelegram) return;
    setExportSendingTelegram(true);
    try {
      await adminSendExportToTelegram(adminToken, {
        filename: exportModal.filename,
        content: exportModal.content,
        mimeType: exportModal.mimeType,
      });
      showToast(`Sent ${exportModal.filename} to your Telegram chat`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to send to Telegram', 'error');
    } finally {
      setExportSendingTelegram(false);
    }
  };

  const exportResultsCSV = () => {
    const totalStudents = totalStudentsCount || students.length;
    const header = 'Category,Rank,CandidateNumber,Name,Major,Votes,PercentageOfStudents';
    const buildRows = (gender: 'Male' | 'Female', label: string) =>
      candidates
        .filter((c) => c.gender === gender)
        .sort((a, b) => (tally[gender]?.[b.id] || 0) - (tally[gender]?.[a.id] || 0))
        .map((c, idx) => {
          const count = tally[gender]?.[c.id] || 0;
          const pct = totalStudents > 0 ? ((count / totalStudents) * 100).toFixed(1) : '0.0';
          return `"${label}",${idx + 1},${c.candidateNumber},"${c.name}","${c.major}",${count},${pct}%`;
        });
    const rows = [...buildRows('Male', 'King'), ...buildRows('Female', 'Queen')];
    const filename = `voting_results_${new Date().toISOString().slice(0, 10)}.csv`;
    const content = [header, ...rows].join('\n');
    const mimeType = 'text/csv;charset=utf-8;';
    downloadTextFile(filename, content, mimeType);
    setExportModal({ title: 'Export Standings (CSV)', filename, content, mimeType });
  };

  const exportResultsReport = () => {
    const totalStudents = totalStudentsCount || students.length;
    const turnout = totalStudents > 0 ? ((totalVotes / totalStudents) * 100).toFixed(1) : '0.0';
    const formatSection = (gender: 'Male' | 'Female', title: string) => {
      const list = candidates
        .filter((c) => c.gender === gender)
        .sort((a, b) => (tally[gender]?.[b.id] || 0) - (tally[gender]?.[a.id] || 0));
      return [
        `--- ${title} ---`,
        ...list.map((c, idx) => {
          const count = tally[gender]?.[c.id] || 0;
          const pct = totalStudents > 0 ? ((count / totalStudents) * 100).toFixed(1) : '0.0';
          return `${idx + 1}. #${c.candidateNumber} ${c.name} (${c.major}) — ${count} votes (${pct}%)`;
        }),
      ].join('\n');
    };

    const report = [
      eventInfoConfig.appTitle,
      eventInfoConfig.appSubtitle,
      `Event Scope: ${eventInfoConfig.eventScope === 'ALL' ? 'Whole TU Hmawbi' : eventInfoConfig.eventScope}`,
      `Exported At: ${new Date().toLocaleString()}`,
      `Total Votes Cast: ${totalVotes} / ${totalStudents} (${turnout}% turnout)`,
      '',
      formatSection('Male', 'King Standings'),
      '',
      formatSection('Female', 'Queen Standings'),
    ].join('\n');

    const filename = `voting_summary_${new Date().toISOString().slice(0, 10)}.txt`;
    const mimeType = 'text/plain;charset=utf-8;';
    downloadTextFile(filename, report, mimeType);
    setExportModal({ title: 'Voting Summary Report', filename, content: report, mimeType });
  };

  const exportVotesLogCSV = () => {
    const header = 'StudentName,Year,Major,RollNumber,KingID,QueenID,TelegramName,TelegramUsername,TelegramID,VotedAt';
    const rows = filteredVotes.map(
      (v) =>
        `"${v.studentName || ''}","${v.studentYear || ''}","${v.studentMajor || ''}","${v.studentRollNumber || ''}","${v.kingId || ''}","${v.queenId || ''}","${v.telegramName || ''}","${v.telegramUsername || ''}","${v.telegramUserId || ''}","${v.createdAt}"`
    );
    const filename = `voter_log_${new Date().toISOString().slice(0, 10)}.csv`;
    const content = [header, ...rows].join('\n');
    const mimeType = 'text/csv;charset=utf-8;';
    downloadTextFile(filename, content, mimeType);
    setExportModal({ title: 'Export Verified Voter Log (CSV)', filename, content, mimeType });
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = isCommittee
    ? [{ id: 'results', label: 'Voting Results', icon: <BarChart3 className="w-4 h-4" /> }]
    : isVolunteer
    ? [
        { id: 'students', label: 'Students', icon: <Users className="w-4 h-4" /> },
        { id: 'passcodes', label: 'Passcodes', icon: <KeyRound className="w-4 h-4" /> },
      ]
    : [
        { id: 'results', label: 'Results', icon: <BarChart3 className="w-4 h-4" /> },
        { id: 'candidates', label: 'King & Queen', icon: <Crown className="w-4 h-4" /> },
        { id: 'students', label: 'Students', icon: <Users className="w-4 h-4" /> },
        { id: 'passcodes', label: 'Passcodes', icon: <KeyRound className="w-4 h-4" /> },
        { id: 'team', label: 'Team', icon: <ShieldCheck className="w-4 h-4" /> },
        { id: 'bot', label: 'Bot Messages', icon: <Bot className="w-4 h-4" /> },
        { id: 'announcement', label: 'Winners', icon: <Crown className="w-4 h-4" /> },
        { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
        ...(isGod
          ? [{ id: 'god' as AdminTab, label: 'God Access', icon: <Zap className="w-4 h-4" /> }]
          : []),
      ];

  const renderTallyPanel = (gender: 'Male' | 'Female') => {
    const list = candidates
      .filter((c) => c.gender === gender)
      .sort((a, b) => (tally[gender]?.[b.id] || 0) - (tally[gender]?.[a.id] || 0));
    const totalStudents = totalStudentsCount || students.length;
    const maxCount = Math.max(1, ...list.map((c) => tally[gender]?.[c.id] || 0));

    return (
      <div className="bg-[#f5ebd6] border-[1.5px] border-dashed border-[#8c6723] rounded-[22px] p-5 space-y-4 shadow-[0_8px_22px_rgba(0,0,0,0.35)]">
        <div className="flex items-center justify-between border-b border-dashed border-[#8c6723]/35 pb-3 gap-2">
          <h3 className="font-display font-bold text-[#2a1d12] text-base">
            {gender === 'Male' ? 'King Standings' : 'Queen Standings'}
          </h3>
          <span className="text-xs text-[#59422f] tabular-nums">
            {list.length} candidates · % of {totalStudents} students
          </span>
        </div>

        <div className="space-y-3.5">
          {list.map((c, idx) => {
            const count = tally[gender]?.[c.id] || 0;
            const pctValue = totalStudents > 0 ? (count / totalStudents) * 100 : 0;
            const pct = pctValue.toFixed(1);
            const width =
              count > 0
                ? totalStudents > 0
                  ? Math.min(100, Math.max(3, pctValue))
                  : Math.max(4, (count / maxCount) * 100)
                : 0;

            return (
              <div key={c.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm gap-2">
                  <div className="font-medium text-[#2a1d12] truncate">
                    {idx === 0 && count > 0 && (
                      <span className="text-[#740001] font-bold mr-1.5">
                        {gender === 'Male' ? 'King ·' : 'Queen ·'}
                      </span>
                    )}
                    {idx === 1 && count > 0 && (
                      <span className="text-[#1b3557] font-bold mr-1.5">
                        {gender === 'Male' ? 'Prince ·' : 'Princess ·'}
                      </span>
                    )}
                    #{c.candidateNumber} {c.name}{' '}
                    <span className="text-[#59422f] text-xs">({c.major})</span>
                  </div>
                  <div className="font-mono text-xs text-[#2a1d12] tabular-nums shrink-0">
                    {count} / {totalStudents} ({pct}%)
                  </div>
                </div>
                <div className="w-full h-2.5 bg-[#e6d6b5] border border-[#8c6723]/40 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out ${
                      idx === 0 && count > 0
                        ? gender === 'Male'
                          ? 'bg-[#1b3557]'
                          : 'bg-[#740001]'
                        : gender === 'Male'
                        ? 'bg-[#365a8a]'
                        : 'bg-[#a12a2b]'
                    }`}
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar (Hogwarts Obsidian & Gold) */}
      <header className="bg-[#121622]/94 backdrop-blur-md border-b-[1.5px] border-dashed border-[#d4af37]/45 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={APP_LOGO_PATH}
              alt="TU Hmawbi Logo"
              referrerPolicy="no-referrer"
              onError={(e) => e.currentTarget.classList.add('hidden')}
              className="w-9 h-10 object-contain shrink-0 drop-shadow-[0_0_8px_rgba(212,175,55,0.4)]"
            />
            <div className="min-w-0">
              <h1 className="font-display text-base font-bold text-[#f5ebd6] truncate">
                {isVolunteer
                  ? 'Volunteer Console'
                  : isCommittee
                  ? 'Committee Voting Results'
                  : 'Committee Admin Console'}
              </h1>
              <p className="text-xs text-[#c9b896] truncate">
                {adminUsername} ·{' '}
                {isVolunteer
                  ? `Volunteer (View Only) · ${isLocked ? 'Voting Locked' : 'Voting Active'}`
                  : isCommittee
                  ? `Committee Member (View Only) · ${isLocked ? 'Voting Locked' : 'Voting Active'}`
                  : isLocked
                  ? 'Voting Locked'
                  : 'Voting Active'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadOverview}
              disabled={refreshing}
              className="min-h-[40px] px-3.5 rounded-full border border-[#d4af37]/50 bg-[#1a2032] hover:bg-[#232b42] text-[#f5ebd6] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-70 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#d4af37] ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{refreshing ? 'Refreshing' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              onClick={onSwitchToVoting}
              className="min-h-[40px] px-3.5 rounded-full bg-[#740001] hover:bg-[#8e1112] border border-[#d4af37] text-[#f5ebd6] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Eye className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>Voting View</span>
            </button>
          </div>
        </div>

        {/* Navigation Strip (Hidden for read-only committee members) */}
        {!isCommittee && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 overflow-x-auto border-t border-dashed border-[#d4af37]/25">
            <nav className="flex items-center gap-1.5 py-2">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                    activeTab === item.id
                      ? 'bg-[#740001] border-[#d4af37] text-[#f5ebd6]'
                      : 'border-transparent text-[#c9b896] hover:bg-[#1a2032] hover:text-[#f5ebd6]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </div>
        )}
      </header>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-[18px] border-[1.5px] border-dashed shadow-xl text-sm font-medium flex items-center gap-2 animate-fadeIn ${
            toast.type === 'success'
              ? 'bg-[#1a472a] border-[#d4af37] text-[#f5ebd6]'
              : 'bg-[#740001] border-[#d4af37] text-[#f5ebd6]'
          }`}
        >
          <span>{toast.msg}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 hover:opacity-70 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5 text-slate-900">
        {(overviewError || supabaseKeyRole === 'anon') && (
          <div className="bg-amber-50/95 border border-amber-200 rounded-[24px] p-4 sm:p-5 flex items-start gap-3 text-amber-950 shadow-xs">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm min-w-0 flex-1">
              <p className="font-bold">
                Database Connection Warning{overviewError ? `: ${overviewError}` : ''}
              </p>
              {supabaseKeyRole === 'anon' ? (
                <p className="text-amber-900 leading-relaxed">
                  Your server is currently configured with a Supabase <span className="font-mono font-semibold">anon / sb_publishable_</span> key, which cannot read <span className="font-mono">students</span> or <span className="font-mono">votes</span> under RLS. Open Supabase → Project Settings → API Keys, copy the secret <span className="font-mono font-semibold">service_role</span> (or <span className="font-mono font-semibold">sb_secret_...</span>) key, set it as <span className="font-mono font-semibold">SUPABASE_SERVICE_ROLE_KEY</span> in your server environment, and restart/redeploy.
                </p>
              ) : (
                <p className="text-amber-900 leading-relaxed">
                  Check that you ran <span className="font-mono">sql/supabase_full_setup.sql</span> in Supabase SQL Editor and set <span className="font-mono">SUPABASE_SERVICE_ROLE_KEY</span>, then click Refresh.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={loadOverview}
              className="min-h-[38px] px-3 rounded-xl bg-white border border-amber-300 text-xs font-semibold text-amber-900 hover:bg-amber-100 shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex items-center justify-center gap-3 py-4 text-sm font-medium text-[#f5ebd6]">
              <Loader2 className="w-5 h-5 text-[#d4af37] animate-spin" />
              <span>Loading dashboard analytics...</span>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-white/90 border border-sky-200/70 rounded-3xl p-4 h-24 skeleton-shimmer"
                >
                  <div className="h-3 w-24 bg-sky-100 rounded-md" />
                  <div className="h-7 w-16 bg-sky-100/80 rounded-lg mt-3" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {[0, 1].map((panel) => (
                <div
                  key={panel}
                  className="bg-white/90 border border-sky-200/70 rounded-3xl p-5 space-y-4 skeleton-shimmer"
                >
                  <div className="h-4 w-36 bg-sky-100 rounded-md" />
                  {[0, 1, 2, 3].map((bar) => (
                    <div key={bar} className="space-y-2">
                      <div className="h-3 w-48 bg-sky-100/80 rounded-md" />
                      <div className="h-2.5 w-full bg-sky-50 rounded-full" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* RESULTS TAB */}
            {!isVolunteer && (activeTab === 'results' || isCommittee) && (
              <div className="space-y-6 animate-fadeIn">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white/90 border border-sky-200/80 rounded-2xl px-4 py-3">
                  <div className="text-xs font-semibold text-slate-600">
                    {eventInfoConfig.appTitle} ·{' '}
                    <span className="text-sky-700">
                      {eventInfoConfig.eventScope === 'ALL'
                        ? 'Whole TU Hmawbi'
                        : `${eventInfoConfig.eventScope} Event`}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={exportResultsCSV}
                      className="min-h-[36px] px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export Standings CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={exportResultsReport}
                      className="min-h-[36px] px-3 rounded-xl border border-sky-200 bg-white hover:bg-sky-50 text-sky-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Save Summary (.txt)</span>
                    </button>
                    {!isCommittee && votes.length > 0 && (
                      <button
                        type="button"
                        onClick={exportVotesLogCSV}
                        className="min-h-[36px] px-3 rounded-xl border border-sky-200 bg-white hover:bg-sky-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export Voter Log</span>
                      </button>
                    )}
                  </div>
                </div>

                <div
                  className={`grid gap-4 ${
                    isCommittee ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 lg:grid-cols-4'
                  }`}
                >
                  <div className="bg-[#dff0f8] border-[1.5px] border-dashed border-[#343a38]/75 rounded-[20px] p-4">
                    <p className="text-xs text-[#3b4240] font-semibold">Total Votes Cast</p>
                    <p className="text-2xl font-bold text-[#1f2421] mt-1 tabular-nums">
                      {totalVotes}
                    </p>
                  </div>
                  <div className="bg-[#fffefe] border-[1.5px] border-dashed border-[#343a38]/75 rounded-[20px] p-4">
                    <p className="text-xs text-[#3b4240] font-semibold">Registered Students</p>
                    <p className="text-2xl font-bold text-[#1f2421] mt-1 tabular-nums">
                      {totalStudentsCount || students.length}
                    </p>
                  </div>
                  <div className="bg-[#fbdce6] border-[1.5px] border-dashed border-[#343a38]/75 rounded-[20px] p-4">
                    <p className="text-xs text-[#3b4240] font-semibold">Turnout Rate</p>
                    <p className="text-2xl font-bold text-[#1f2421] mt-1 tabular-nums">
                      {(totalStudentsCount || students.length) > 0
                        ? `${(
                            (totalVotes / (totalStudentsCount || students.length)) *
                            100
                          ).toFixed(1)}%`
                        : '0.0%'}
                    </p>
                  </div>
                  {!isCommittee && (
                    <div className="bg-[#dae4b8] border-[1.5px] border-dashed border-[#343a38]/75 rounded-[20px] p-4">
                      <p className="text-xs text-[#3b4240] font-semibold">Bot Subscribers</p>
                      <p className="text-2xl font-bold text-[#1f2421] mt-1 tabular-nums">
                        {telegramUsers.length}
                      </p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {renderTallyPanel('Male')}
                  {renderTallyPanel('Female')}
                </div>

                {!isCommittee && (
                <div className="bg-white/95 border border-sky-200/80 rounded-3xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-sky-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">
                        Verified Voter Log (Telegram & Student Audit)
                      </h3>
                      <span className="text-xs text-sky-700 tabular-nums">
                        {filteredVotes.length} of {votes.length} records
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={voteSearch}
                          onChange={(e) => setVoteSearch(e.target.value)}
                          placeholder="Search voter, roll, Telegram..."
                          className="min-h-[38px] pl-8 pr-3 border border-sky-200 rounded-xl text-xs bg-white w-48 sm:w-56"
                        />
                      </div>
                      <select
                        value={voteFilterYear}
                        onChange={(e) => setVoteFilterYear(e.target.value)}
                        aria-label="Filter voter log by year"
                        className="min-h-[38px] border border-sky-200 rounded-xl px-2.5 text-xs bg-white text-slate-700"
                      >
                        <option value="All">All Years</option>
                        {availableYears.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                      <select
                        value={voteFilterMajor}
                        onChange={(e) => setVoteFilterMajor(e.target.value)}
                        aria-label="Filter voter log by major"
                        className="min-h-[38px] border border-sky-200 rounded-xl px-2.5 text-xs bg-white text-slate-700"
                      >
                        <option value="All">All Majors</option>
                        {availableMajors.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                      {(voteSearch || voteFilterYear !== 'All' || voteFilterMajor !== 'All') && (
                        <button
                          type="button"
                          onClick={() => {
                            setVoteSearch('');
                            setVoteFilterYear('All');
                            setVoteFilterMajor('All');
                          }}
                          className="min-h-[38px] px-2.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-xs font-semibold text-sky-800 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-sky-50/70 border-b border-sky-100 text-xs text-slate-600">
                        <tr>
                          <th className="py-3 px-4 font-semibold">Student</th>
                          <th className="py-3 px-4 font-semibold">Class</th>
                          <th className="py-3 px-4 font-semibold">Telegram Name</th>
                          <th className="py-3 px-4 font-semibold">Telegram ID</th>
                          <th className="py-3 px-4 font-semibold text-right">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sky-100/70">
                        {filteredVotes.slice(0, 100).map((v) => (
                          <tr key={v.id} className="hover:bg-sky-50/40">
                            <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                              {v.studentName || v.voterId}
                            </td>
                            <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                              {v.studentYear} · {v.studentMajor} · Roll{' '}
                              {v.studentRollNumber}
                            </td>
                            <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                              {v.telegramName || '—'}{' '}
                              {v.telegramUsername ? `(${v.telegramUsername})` : ''}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                              {v.telegramUserId || '—'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                              {new Date(v.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                        {filteredVotes.length === 0 && (
                          <tr>
                            <td
                              colSpan={5}
                              className="py-8 text-center text-slate-400 text-sm"
                            >
                              {votes.length === 0
                                ? 'No votes recorded yet.'
                                : 'No votes match the selected filter.'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
                )}
              </div>
            )}

            {/* CANDIDATES TAB (Code-Managed in candidatesConfig.ts) */}
            {!isRestrictedViewer && activeTab === 'candidates' && (
              <div className="space-y-6 animate-fadeIn">
                <div className="bg-white/95 border border-sky-200/80 rounded-3xl p-5 flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-700 shrink-0">
                    <Code2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">
                      King & Queen Candidates (Managed in Code)
                    </h3>
                    <p className="text-sm text-slate-600 mt-1">
                      King & Queen names, numbers, and photo URLs are configured directly inside{' '}
                      <span className="font-mono text-xs bg-sky-50 px-1.5 py-0.5 rounded border border-sky-100">
                        candidatesConfig.ts
                      </span>
                      .
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {candidates.map((c) => (
                    <div
                      key={c.id}
                      className="bg-white/95 border border-sky-200/80 rounded-3xl overflow-hidden flex flex-col"
                    >
                      <div className="aspect-[3/4] bg-sky-50 flex items-center justify-center">
                        {c.image && !failedCandImages[c.id] ? (
                          <img
                            src={c.image}
                            alt={c.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedCandImages((prev) => ({ ...prev, [c.id]: true }))
                            }
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="flex flex-col items-center text-sky-600 px-3 text-center">
                            <Crown className="w-9 h-9 mb-2" />
                            <span className="text-xs font-medium text-sky-700">
                              {c.image || 'No photo set in code'}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <p className="text-xs text-sky-700 font-semibold">
                          {c.gender === 'Male' ? 'King' : 'Queen'} · No.{' '}
                          {c.candidateNumber}
                        </p>
                        <h4 className="font-bold text-slate-900 text-sm truncate mt-0.5">
                          {c.name}
                        </h4>
                        <p className="text-xs text-slate-500">{c.major}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STUDENTS TAB (No Teachers, Full Student Editing) */}
            {!isCommittee && activeTab === 'students' && (
              <div className="space-y-4 animate-fadeIn">
                <div className="bg-white/95 border border-sky-200/80 rounded-3xl p-4 sm:p-5 space-y-3.5 shadow-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                    <div className="sm:col-span-2 lg:col-span-1">
                      <label className="block text-[11px] font-semibold text-sky-800 uppercase tracking-wide mb-1">
                        Search
                      </label>
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={studentSearch}
                          onChange={(e) => setStudentSearch(e.target.value)}
                          placeholder="Name, roll no., Telegram..."
                          className="w-full min-h-[44px] border border-sky-200 rounded-2xl pl-9 pr-8 py-2 text-sm bg-white"
                        />
                        {studentSearch && (
                          <button
                            type="button"
                            onClick={() => setStudentSearch('')}
                            aria-label="Clear search"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-sky-800 uppercase tracking-wide mb-1">
                        Year
                      </label>
                      <select
                        value={filterYear}
                        onChange={(e) => setFilterYear(e.target.value)}
                        className="w-full min-h-[44px] border border-sky-200 rounded-2xl px-3 py-2 text-sm bg-white text-slate-800"
                      >
                        <option value="All">All Years ({students.length})</option>
                        {availableYears.map((y) => (
                          <option key={y} value={y}>
                            {y} ({yearCounts[normalizeFilterVal(y)] || 0})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-sky-800 uppercase tracking-wide mb-1">
                        Major
                      </label>
                      <select
                        value={filterMajor}
                        onChange={(e) => setFilterMajor(e.target.value)}
                        className="w-full min-h-[44px] border border-sky-200 rounded-2xl px-3 py-2 text-sm bg-white text-slate-800"
                      >
                        <option value="All">All Majors ({students.length})</option>
                        {availableMajors.map((m) => (
                          <option key={m} value={m}>
                            {m} ({majorCounts[normalizeFilterVal(m)] || 0})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-sky-800 uppercase tracking-wide mb-1">
                        Vote Status
                      </label>
                      <div
                        role="group"
                        aria-label="Filter by vote status"
                        className="grid grid-cols-3 gap-1 p-1 bg-sky-50/80 border border-sky-200 rounded-2xl min-h-[44px]"
                      >
                        <button
                          type="button"
                          onClick={() => setFilterStatus('All')}
                          className={`px-2 py-1.5 rounded-xl text-xs font-semibold transition-colors tabular-nums cursor-pointer ${
                            filterStatus === 'All'
                              ? 'bg-sky-600 text-white shadow-xs'
                              : 'text-slate-700 hover:bg-white'
                          }`}
                        >
                          All ({votedMatchingCount + pendingMatchingCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => setFilterStatus('Voted')}
                          className={`px-2 py-1.5 rounded-xl text-xs font-semibold transition-colors tabular-nums cursor-pointer ${
                            filterStatus === 'Voted'
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'text-slate-700 hover:bg-white'
                          }`}
                        >
                          Voted ({votedMatchingCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => setFilterStatus('Pending')}
                          className={`px-2 py-1.5 rounded-xl text-xs font-semibold transition-colors tabular-nums cursor-pointer ${
                            filterStatus === 'Pending'
                              ? 'bg-amber-600 text-white shadow-xs'
                              : 'text-slate-700 hover:bg-white'
                          }`}
                        >
                          Not Voted ({pendingMatchingCount})
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-sky-100">
                    <div className="flex flex-wrap items-center gap-2">
                      {hasActiveStudentFilters && (
                        <button
                          type="button"
                          onClick={clearStudentFilters}
                          className="min-h-[40px] px-3.5 rounded-2xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Clear Filters</span>
                        </button>
                      )}
                    </div>

                    {!isVolunteer && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setShowAddStudent((v) => !v)}
                          className="min-h-[40px] px-4 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{showAddStudent ? 'Close Form' : 'Add Student'}</span>
                        </button>
                        {selectedStudentIds.size > 0 && (
                          <button
                            type="button"
                            onClick={handleBulkDeleteStudents}
                            className="min-h-[40px] px-4 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            Delete ({selectedStudentIds.size})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={exportStudentsCSV}
                          className="min-h-[40px] px-4 rounded-2xl border border-sky-200 bg-white hover:bg-sky-50 text-sky-800 text-xs font-semibold cursor-pointer"
                        >
                          Export CSV
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {!isVolunteer && showAddStudent && (
                  <form
                    onSubmit={handleAddStudent}
                    className="bg-white/95 border border-sky-200 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
                  >
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Year
                      </label>
                      <select
                        value={newStuYear}
                        onChange={(e) => setNewStuYear(e.target.value as Year)}
                        className="w-full min-h-[42px] border border-sky-200 rounded-2xl px-3 py-2 text-sm bg-white"
                      >
                        {STUDENT_YEARS.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Major
                      </label>
                      <select
                        value={newStuMajor}
                        onChange={(e) => setNewStuMajor(e.target.value as Major)}
                        className="w-full min-h-[42px] border border-sky-200 rounded-2xl px-3 py-2 text-sm bg-white"
                      >
                        {STUDENT_MAJORS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Roll No.
                      </label>
                      <input
                        type="text"
                        required
                        value={newStuRoll}
                        onChange={(e) => setNewStuRoll(e.target.value)}
                        placeholder="e.g. 1"
                        className="w-full min-h-[42px] border border-sky-200 rounded-2xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Name
                      </label>
                      <input
                        type="text"
                        required
                        value={newStuName}
                        onChange={(e) => setNewStuName(e.target.value)}
                        placeholder="Student Name"
                        className="w-full min-h-[42px] border border-sky-200 rounded-2xl px-3 py-2 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="min-h-[42px] bg-sky-600 hover:bg-sky-700 text-white rounded-2xl px-4 py-2 text-xs font-semibold cursor-pointer"
                    >
                      Save Student
                    </button>
                  </form>
                )}

                {(() => {
                  const pageSize = 100;
                  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
                  const safePage = Math.min(studentPage, totalPages);
                  const startIdx = (safePage - 1) * pageSize;
                  const pagedStudents = filteredStudents.slice(startIdx, startIdx + pageSize);
                  const showingFrom = filteredStudents.length === 0 ? 0 : startIdx + 1;
                  const showingTo = startIdx + pagedStudents.length;

                  return (
                    <div className="bg-white/95 border border-sky-200/80 rounded-[24px] overflow-hidden shadow-xs">
                      <div className="px-4 py-3 border-b border-sky-100 text-xs text-sky-700 flex flex-wrap items-center justify-between gap-2">
                        <span className="tabular-nums font-medium">
                          Showing {showingFrom}–{showingTo} of {filteredStudents.length} matching students
                          {students.length !== filteredStudents.length
                            ? ` (${students.length} total)`
                            : ''}
                        </span>
                        {totalPages > 1 && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={safePage <= 1}
                              onClick={() => setStudentPage((p) => Math.max(1, p - 1))}
                              className="min-h-[32px] px-2.5 rounded-xl border border-sky-200 bg-white disabled:opacity-40 text-xs font-semibold text-sky-800 cursor-pointer"
                            >
                              Prev
                            </button>
                            <span className="tabular-nums text-slate-600">
                              Page {safePage} / {totalPages}
                            </span>
                            <button
                              type="button"
                              disabled={safePage >= totalPages}
                              onClick={() => setStudentPage((p) => Math.min(totalPages, p + 1))}
                              className="min-h-[32px] px-2.5 rounded-xl border border-sky-200 bg-white disabled:opacity-40 text-xs font-semibold text-sky-800 cursor-pointer"
                            >
                              Next
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-sky-50/70 border-b border-sky-100 text-xs text-slate-600">
                            <tr>
                              {!isVolunteer && (
                              <th className="py-3 px-4 w-10">
                                <input
                                  type="checkbox"
                                  checked={
                                    pagedStudents.length > 0 &&
                                    pagedStudents.every((s) => selectedStudentIds.has(s.id))
                                  }
                                  onChange={() => {
                                    const allSelected =
                                      pagedStudents.length > 0 &&
                                      pagedStudents.every((s) => selectedStudentIds.has(s.id));
                                    const next = new Set(selectedStudentIds);
                                    if (allSelected) {
                                      pagedStudents.forEach((s) => next.delete(s.id));
                                    } else {
                                      pagedStudents.forEach((s) => next.add(s.id));
                                    }
                                    setSelectedStudentIds(next);
                                  }}
                                />
                              </th>
                              )}
                              <th className="py-3 px-4 font-semibold">Name</th>
                              <th className="py-3 px-4 font-semibold">Year & Major</th>
                              <th className="py-3 px-4 font-semibold">Roll</th>
                              {!isVolunteer && (
                                <th className="py-3 px-4 font-semibold">Telegram Account</th>
                              )}
                              <th className="py-3 px-4 font-semibold">Status</th>
                              {!isVolunteer && (
                                <th className="py-3 px-4 font-semibold text-right">Actions</th>
                              )}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-sky-100/70">
                            {pagedStudents.map((s) => (
                              <tr key={s.id} className="hover:bg-sky-50/40">
                                {!isVolunteer && (
                                <td className="py-3 px-4">
                                  <input
                                    type="checkbox"
                                    checked={selectedStudentIds.has(s.id)}
                                    onChange={() => {
                                      const next = new Set(selectedStudentIds);
                                      if (next.has(s.id)) next.delete(s.id);
                                      else next.add(s.id);
                                      setSelectedStudentIds(next);
                                    }}
                                  />
                                </td>
                                )}
                                <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                                  {s.name}
                                </td>
                                <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                                  {s.year} · {s.major}
                                </td>
                                <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                                  {s.rollNumber}
                                </td>
                                {!isVolunteer && (
                                <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                                  {s.telegramUserId ? (
                                    <span>
                                      {s.telegramName}{' '}
                                      {s.telegramUsername ? `(${s.telegramUsername})` : ''} ·{' '}
                                      <span className="font-mono">{s.telegramUserId}</span>
                                    </span>
                                  ) : (
                                    <span className="text-slate-400">—</span>
                                  )}
                                </td>
                                )}
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <span
                                    className={`text-xs font-semibold ${
                                      s.hasVoted ? 'text-emerald-700' : 'text-sky-700'
                                    }`}
                                  >
                                    {s.hasVoted ? 'Voted' : 'Pending'}
                                  </span>
                                </td>
                                {!isVolunteer && (
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingStudent({ ...s, unlinkTelegram: false })
                                    }
                                    className="min-h-[34px] px-3 rounded-xl border border-sky-200 hover:bg-sky-50 text-xs font-semibold text-sky-800 inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>Edit</span>
                                  </button>
                                </td>
                                )}
                              </tr>
                            ))}
                            {pagedStudents.length === 0 && (
                              <tr>
                                <td
                                  colSpan={isVolunteer ? 4 : 7}
                                  className="py-10 px-4 text-center text-sm text-slate-500"
                                >
                                  {students.length > 0 ? (
                                    <div className="space-y-2">
                                      <p>No students match your current search or filters.</p>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setStudentSearch('');
                                          setFilterYear('All');
                                          setFilterMajor('All');
                                          setFilterStatus('All');
                                        }}
                                        className="min-h-[36px] px-3.5 rounded-xl border border-sky-200 bg-sky-50 text-xs font-semibold text-sky-800 hover:bg-sky-100 cursor-pointer"
                                      >
                                        Reset Filters
                                      </button>
                                    </div>
                                  ) : overviewError ? (
                                    <span>
                                      Students could not be loaded because of the database error shown above.
                                    </span>
                                  ) : (
                                    <span>
                                      No students found in the database yet. Add students via SQL Editor or click Add Student above.
                                    </span>
                                  )}
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* PASSCODES TAB (Single Passcode Per Major) */}
            {!isCommittee && activeTab === 'passcodes' && (
              <div className="space-y-4 animate-fadeIn">
                <div className="bg-white/95 border border-sky-200/80 rounded-3xl p-5">
                  <h3 className="font-bold text-slate-900 text-base">
                    Major Passcodes (1 Passcode per Major)
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    {isVolunteer
                      ? 'View-only list of Major passcodes for assisting students.'
                      : 'Each Major shares a single passcode across all student years.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {STUDENT_MAJORS.map((m) => {
                    const code = majorPasscodes[m] || DEFAULT_MAJOR_PASSCODES[m];
                    const isEditing = !isVolunteer && editingPasscodeMajor === m;

                    return (
                      <div
                        key={m}
                        className="bg-white/95 border border-sky-200/80 rounded-3xl p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs text-sky-700 font-medium">
                              Engineering Major
                            </p>
                            <h4 className="text-lg font-bold text-slate-900">{m}</h4>
                          </div>
                          {!isEditing && (
                            <span className="font-mono text-base font-bold text-sky-900 bg-sky-50 px-3 py-1.5 rounded-xl border border-sky-200">
                              {code}
                            </span>
                          )}
                        </div>

                        {!isVolunteer &&
                          (isEditing ? (
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={editingPasscodeValue}
                                onChange={(e) => setEditingPasscodeValue(e.target.value)}
                                className="flex-1 min-h-[40px] border border-sky-300 rounded-xl px-3 py-2 text-sm font-mono"
                                placeholder="New passcode"
                              />
                              <button
                                type="button"
                                onClick={() => handleSavePasscode(m)}
                                className="min-h-[40px] px-3 bg-sky-600 text-white rounded-xl text-xs font-semibold cursor-pointer"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingPasscodeMajor(null)}
                                className="min-h-[40px] px-3 border border-sky-200 rounded-xl text-xs font-semibold text-slate-600 cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPasscodeMajor(m);
                                setEditingPasscodeValue(code);
                              }}
                              className="w-full min-h-[40px] border border-sky-200 hover:bg-sky-50 rounded-2xl text-xs font-semibold text-sky-800 cursor-pointer"
                            >
                              Change {m} Passcode
                            </button>
                          ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TEAM TAB (Committee & Volunteer Management) */}
            {!isRestrictedViewer && activeTab === 'team' && (
              <div className="space-y-6 animate-fadeIn">
                <form
                  onSubmit={handleAddStaffMember}
                  className="bg-white/95 border border-sky-200/80 rounded-3xl p-6 space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-sky-600" />
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">
                        Add Committee or Volunteer by Telegram ID
                      </h3>
                      <p className="text-xs text-slate-500">
                        Committee members can view live voting results. Volunteers can view student voting status and major passcodes (read-only).
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Telegram User ID
                      </label>
                      <input
                        type="text"
                        required
                        value={newStaffId}
                        onChange={(e) => setNewStaffId(e.target.value)}
                        placeholder="e.g. 1909055711"
                        className="w-full min-h-[42px] border border-sky-200 rounded-2xl px-3 py-2 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Name / Label (Optional)
                      </label>
                      <input
                        type="text"
                        value={newStaffName}
                        onChange={(e) => setNewStaffName(e.target.value)}
                        placeholder="e.g. Mg Mg (CEIT)"
                        className="w-full min-h-[42px] border border-sky-200 rounded-2xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Role
                      </label>
                      <select
                        value={newStaffRole}
                        onChange={(e) => setNewStaffRole(e.target.value as StaffRole)}
                        className="w-full min-h-[42px] border border-sky-200 rounded-2xl px-3 py-2 text-sm bg-white"
                      >
                        <option value="Volunteer">Volunteer (Passcodes & Students)</option>
                        <option value="Committee">Committee (Results View)</option>
                      </select>
                    </div>
                    <div className="flex items-end">
                      <button
                        type="submit"
                        disabled={staffSaving}
                        className="w-full min-h-[42px] bg-sky-600 hover:bg-sky-700 text-white rounded-2xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add / Update</span>
                      </button>
                    </div>
                  </div>
                </form>

                <div className="bg-white/95 border border-sky-200/80 rounded-3xl overflow-hidden">
                  <div className="p-5 border-b border-sky-100 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">
                        Committee & Volunteers ({staffMembers.length})
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Live activity, last seen time, and voting status of all assigned staff.
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-sky-50/70 border-b border-sky-100 text-xs text-slate-600">
                        <tr>
                          <th className="py-3 px-4 font-semibold">Member</th>
                          <th className="py-3 px-4 font-semibold">Telegram ID</th>
                          <th className="py-3 px-4 font-semibold">Role</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                          <th className="py-3 px-4 font-semibold">Last Activity</th>
                          <th className="py-3 px-4 font-semibold">Voted</th>
                          <th className="py-3 px-4 font-semibold text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sky-100/70">
                        {staffMembers.map((m) => {
                          const lastMs = m.lastActiveAt
                            ? new Date(m.lastActiveAt).getTime()
                            : 0;
                          const diffMs = lastMs ? Date.now() - lastMs : Infinity;
                          const statusInfo = !lastMs
                            ? {
                                label: 'Never Opened',
                                cls: 'bg-amber-50 text-amber-800 border-amber-200',
                              }
                            : diffMs < 5 * 60 * 1000
                            ? {
                                label: 'Active Now',
                                cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                              }
                            : diffMs < 60 * 60 * 1000
                            ? {
                                label: 'Recently Active',
                                cls: 'bg-sky-50 text-sky-800 border-sky-200',
                              }
                            : {
                                label: 'Offline',
                                cls: 'bg-slate-100 text-slate-600 border-slate-200',
                              };

                          return (
                            <tr key={m.telegramUserId} className="hover:bg-sky-50/40">
                              <td className="py-3 px-4 whitespace-nowrap">
                                <div className="font-semibold text-slate-900">
                                  {m.name || m.telegramName || `User ${m.telegramUserId}`}
                                </div>
                                {(m.telegramName || m.telegramUsername) && (
                                  <div className="text-xs text-slate-500">
                                    {m.telegramName || ''}{' '}
                                    {m.telegramUsername ? `(${m.telegramUsername})` : ''}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                                {m.telegramUserId}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                    m.role === 'Committee'
                                      ? 'bg-purple-50 text-purple-800 border-purple-200'
                                      : 'bg-teal-50 text-teal-800 border-teal-200'
                                  }`}
                                >
                                  {m.role}
                                </span>
                                {m.isEnv && (
                                  <span className="ml-1.5 text-[10px] font-mono text-slate-400">
                                    env
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusInfo.cls}`}
                                >
                                  {statusInfo.label}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                                {m.lastActiveAt ? (
                                  <div>
                                    <div className="font-medium text-slate-800">
                                      {m.lastAction || 'Active'} ({m.accessCount || 1}x)
                                    </div>
                                    <div className="text-[11px] text-slate-400">
                                      {new Date(m.lastActiveAt).toLocaleString()}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-slate-400">No activity yet</span>
                                )}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <span
                                  className={`text-xs font-semibold ${
                                    m.hasVoted ? 'text-emerald-700' : 'text-slate-500'
                                  }`}
                                >
                                  {m.hasVoted ? 'Voted' : 'Not Voted'}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                {!m.isEnv ? (
                                  <button
                                    type="button"
                                    disabled={staffSaving}
                                    onClick={() =>
                                      handleRemoveStaffMember(m.telegramUserId)
                                    }
                                    className="min-h-[34px] px-3 rounded-xl border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-700 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Remove</span>
                                  </button>
                                ) : (
                                  <span className="text-[11px] text-slate-400">
                                    Env Configured
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                        {staffMembers.length === 0 && (
                          <tr>
                            <td
                              colSpan={7}
                              className="py-10 text-center text-sm text-slate-500"
                            >
                              No Committee or Volunteer members added yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* BOT MESSAGES & BROADCAST TAB */}
            {!isRestrictedViewer && activeTab === 'bot' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fadeIn">
                <form
                  onSubmit={handleSaveBotConfig}
                  className="bg-white/95 border border-sky-200/80 rounded-3xl p-5 sm:p-6 space-y-4"
                >
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">
                      Telegram Bot Automated Messages
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Customize messages sent by the Telegram Bot and shown in the Web App.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      /start Welcome Message
                    </label>
                    <textarea
                      rows={3}
                      value={botConfig.welcomeMessage}
                      onChange={(e) =>
                        setBotConfig({ ...botConfig, welcomeMessage: e.target.value })
                      }
                      className="w-full border border-sky-200 rounded-2xl p-3 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Web App Launch Button Label
                    </label>
                    <input
                      type="text"
                      value={botConfig.openAppButtonText}
                      onChange={(e) =>
                        setBotConfig({ ...botConfig, openAppButtonText: e.target.value })
                      }
                      className="w-full min-h-[42px] border border-sky-200 rounded-2xl px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Vote Confirmation Receipt DM
                    </label>
                    <p className="text-[11px] text-slate-400 mb-1">
                      Placeholders: {'{name}'}, {'{year}'}, {'{major}'}, {'{roll}'},{' '}
                      {'{king}'}, {'{queen}'}
                    </p>
                    <textarea
                      rows={4}
                      value={botConfig.voteConfirmationMessage}
                      onChange={(e) =>
                        setBotConfig({
                          ...botConfig,
                          voteConfirmationMessage: e.target.value,
                        })
                      }
                      className="w-full border border-sky-200 rounded-2xl p-3 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Already-Voted Warning Message
                    </label>
                    <textarea
                      rows={2}
                      value={botConfig.alreadyVotedMessage}
                      onChange={(e) =>
                        setBotConfig({
                          ...botConfig,
                          alreadyVotedMessage: e.target.value,
                        })
                      }
                      className="w-full border border-sky-200 rounded-2xl p-3 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Welcome Screen Rules Text
                    </label>
                    <textarea
                      rows={3}
                      value={botConfig.rulesNotice}
                      onChange={(e) =>
                        setBotConfig({ ...botConfig, rulesNotice: e.target.value })
                      }
                      className="w-full border border-sky-200 rounded-2xl p-3 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[44px] bg-sky-600 hover:bg-sky-700 text-white rounded-2xl text-sm font-semibold cursor-pointer"
                  >
                    Save Bot Messages
                  </button>
                </form>

                <div className="space-y-6">
                  <form
                    onSubmit={handleSendBroadcast}
                    className="bg-white/95 border border-sky-200/80 rounded-3xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-slate-900 text-base">
                          Send Message via Bot
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Broadcast any announcement to users who started the bot.
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          botConfigured ? 'text-emerald-700' : 'text-sky-700'
                        }`}
                      >
                        {botConfigured ? 'Bot Token Active' : 'Bot Token Missing'}
                      </span>
                    </div>

                    {(() => {
                      const validUsers = telegramUsers.filter((u) =>
                        /^\d+$/.test(u.telegramUserId)
                      );
                      const notVotedCount = validUsers.filter((u) => !u.hasVoted).length;
                      const votedCount = validUsers.filter((u) => u.hasVoted).length;
                      return (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setBroadcastTarget('all')}
                            className={`min-h-[44px] rounded-2xl text-xs font-semibold border px-3 cursor-pointer tabular-nums ${
                              broadcastTarget === 'all'
                                ? 'bg-sky-600 text-white border-sky-600'
                                : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                            }`}
                          >
                            All Started Users ({validUsers.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setBroadcastTarget('not_voted')}
                            className={`min-h-[44px] rounded-2xl text-xs font-semibold border px-3 cursor-pointer tabular-nums ${
                              broadcastTarget === 'not_voted'
                                ? 'bg-sky-600 text-white border-sky-600'
                                : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                            }`}
                          >
                            Not Voted Yet ({notVotedCount})
                          </button>
                          <button
                            type="button"
                            onClick={() => setBroadcastTarget('voted')}
                            className={`min-h-[44px] rounded-2xl text-xs font-semibold border px-3 cursor-pointer tabular-nums ${
                              broadcastTarget === 'voted'
                                ? 'bg-sky-600 text-white border-sky-600'
                                : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                            }`}
                          >
                            Already Voted ({votedCount})
                          </button>
                          <button
                            type="button"
                            onClick={() => setBroadcastTarget('custom')}
                            className={`min-h-[44px] rounded-2xl text-xs font-semibold border px-3 cursor-pointer ${
                              broadcastTarget === 'custom'
                                ? 'bg-sky-600 text-white border-sky-600'
                                : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                            }`}
                          >
                            Specific Chat / Channel
                          </button>
                        </div>
                      );
                    })()}

                    {broadcastTarget === 'custom' && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Chat ID or @channelusername
                        </label>
                        <input
                          type="text"
                          value={broadcastChatId}
                          onChange={(e) => setBroadcastChatId(e.target.value)}
                          placeholder="e.g. @tuhmawbi_channel or 123456789"
                          className="w-full min-h-[44px] border border-sky-200 rounded-2xl px-3 py-2 text-sm"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Message Content
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={broadcastMessage}
                        onChange={(e) => setBroadcastMessage(e.target.value)}
                        placeholder="Type announcement to send from the Telegram bot..."
                        className="w-full border border-sky-200 rounded-2xl p-3 text-sm"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer min-h-[32px]">
                      <input
                        type="checkbox"
                        checked={broadcastIncludeBtn}
                        onChange={(e) => setBroadcastIncludeBtn(e.target.checked)}
                      />
                      <span>Attach "{botConfig.openAppButtonText}" Web App button</span>
                    </label>

                    <button
                      type="submit"
                      disabled={broadcastSending}
                      className="w-full min-h-[44px] bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white rounded-2xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {broadcastSending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span>
                        {broadcastSending ? 'Sending Message...' : 'Send Bot Message'}
                      </span>
                    </button>
                  </form>

                  <div className="bg-white/95 border border-sky-200/80 rounded-3xl p-5 sm:p-6 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-slate-900 text-base">
                        Telegram Bot Webhook & Menu Setup
                      </h3>
                      <span
                        className={`text-xs font-semibold ${
                          webhookInfo?.url ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {webhookInfo?.url ? 'Webhook Active' : 'Not Registered'}
                      </span>
                    </div>
                    {webhookInfo && !webhookInfo.url && (
                      <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                        Webhook is not registered yet, so Telegram is not forwarding <span className="font-mono">/start</span> messages to your server. Click the button below to connect it.
                      </div>
                    )}
                    {webhookInfo?.url && (
                      <p className="text-[11px] text-slate-500 font-mono break-all">
                        Current: {webhookInfo.url}
                      </p>
                    )}
                    {webhookInfo?.lastErrorMessage && (
                      <div className="rounded-2xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
                        Last Telegram delivery error: {webhookInfo.lastErrorMessage}
                      </div>
                    )}
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Registers the webhook, bot commands (
                      <span className="font-mono">/start</span>,{' '}
                      <span className="font-mono">/status</span>,{' '}
                      <span className="font-mono">/rules</span>), and Web App launch button.
                    </p>
                    <input
                      type="url"
                      value={webhookBaseUrl}
                      onChange={(e) => setWebhookBaseUrl(e.target.value)}
                      placeholder="https://your-app-url"
                      className="w-full min-h-[44px] border border-sky-200 rounded-2xl px-3 py-2 text-sm font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleSetWebhook}
                      className="w-full min-h-[44px] border border-sky-200 hover:bg-sky-50 text-sky-800 rounded-2xl text-xs font-semibold cursor-pointer"
                    >
                      Register Webhook, Commands & Menu Button
                    </button>
                  </div>

                  <div className="bg-white/95 border border-sky-200/80 rounded-3xl p-5 sm:p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-900 text-base">
                        Bot Users ({telegramUsers.length})
                      </h3>
                      <span className="text-xs text-slate-500">
                        Started bot or opened app
                      </span>
                    </div>
                    {telegramUsers.length === 0 ? (
                      <p className="text-xs text-slate-500 py-3">
                        No users have started the bot yet. Once students send /start or open the Mini App, they appear here for broadcasts.
                      </p>
                    ) : (
                      <div className="max-h-64 overflow-y-auto divide-y divide-sky-100 border border-sky-100 rounded-2xl">
                        {telegramUsers.map((u) => (
                          <div
                            key={u.telegramUserId}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">
                                {u.telegramName || `User ${u.telegramUserId}`}
                              </p>
                              <p className="text-slate-500 font-mono truncate">
                                {u.telegramUsername ? `${u.telegramUsername} · ` : ''}
                                ID: {u.telegramUserId}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`font-semibold ${
                                  u.hasVoted ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {u.hasVoted ? 'Voted' : 'Not Voted'}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setBroadcastTarget('custom');
                                  setBroadcastChatId(u.telegramUserId);
                                }}
                                className="min-h-[34px] px-2.5 border border-sky-200 hover:bg-sky-50 text-sky-800 rounded-xl font-semibold cursor-pointer"
                              >
                                Message
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* WINNER ANNOUNCEMENT TAB */}
            {!isRestrictedViewer && activeTab === 'announcement' && (() => {
              const sortedMales = [...candidates]
                .filter((c) => c.gender === 'Male')
                .sort((a, b) => (tally.Male?.[b.id] || 0) - (tally.Male?.[a.id] || 0));
              const sortedFemales = [...candidates]
                .filter((c) => c.gender === 'Female')
                .sort((a, b) => (tally.Female?.[b.id] || 0) - (tally.Female?.[a.id] || 0));

              const handleAutoSelectTop2 = () => {
                setSelectedKingId(sortedMales[0]?.id || '');
                setSelectedPrinceId(sortedMales[1]?.id || '');
                setSelectedQueenId(sortedFemales[0]?.id || '');
                setSelectedPrincessId(sortedFemales[1]?.id || '');
                showToast('Auto-selected 1st (King/Queen) & 2nd (Prince/Princess) by votes');
              };

              return (
              <div className="max-w-3xl mx-auto bg-white/95 border border-sky-200/80 rounded-3xl p-6 space-y-6 animate-fadeIn">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900 text-lg">
                      King, Queen, Prince &amp; Princess Winner Announcement
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">
                      1st most votes = King/Queen, 2nd most votes = Prince/Princess (editable before announcing).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoSelectTop2}
                    className="min-h-[40px] px-4 bg-[#1a472a] hover:bg-[#235e37] text-[#f5ebd6] border border-[#d4af37]/70 rounded-xl text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Auto-Select Top 2 by Votes
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Select King (1st Male)
                    </label>
                    <select
                      value={selectedKingId}
                      onChange={(e) => setSelectedKingId(e.target.value)}
                      className="w-full min-h-[44px] border border-sky-200 rounded-2xl px-3 py-2 text-sm bg-white"
                    >
                      <option value="">-- Choose King --</option>
                      {sortedMales.map((c) => (
                        <option key={c.id} value={c.id}>
                          #{c.candidateNumber} {c.name} ({c.major}) — {tally.Male?.[c.id] || 0} votes
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Select Queen (1st Female)
                    </label>
                    <select
                      value={selectedQueenId}
                      onChange={(e) => setSelectedQueenId(e.target.value)}
                      className="w-full min-h-[44px] border border-sky-200 rounded-2xl px-3 py-2 text-sm bg-white"
                    >
                      <option value="">-- Choose Queen --</option>
                      {sortedFemales.map((c) => (
                        <option key={c.id} value={c.id}>
                          #{c.candidateNumber} {c.name} ({c.major}) — {tally.Female?.[c.id] || 0} votes
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Select Prince (2nd Male)
                    </label>
                    <select
                      value={selectedPrinceId}
                      onChange={(e) => setSelectedPrinceId(e.target.value)}
                      className="w-full min-h-[44px] border border-sky-200 rounded-2xl px-3 py-2 text-sm bg-white"
                    >
                      <option value="">-- Choose Prince --</option>
                      {sortedMales.map((c) => (
                        <option key={c.id} value={c.id}>
                          #{c.candidateNumber} {c.name} ({c.major}) — {tally.Male?.[c.id] || 0} votes
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Select Princess (2nd Female)
                    </label>
                    <select
                      value={selectedPrincessId}
                      onChange={(e) => setSelectedPrincessId(e.target.value)}
                      className="w-full min-h-[44px] border border-sky-200 rounded-2xl px-3 py-2 text-sm bg-white"
                    >
                      <option value="">-- Choose Princess --</option>
                      {sortedFemales.map((c) => (
                        <option key={c.id} value={c.id}>
                          #{c.candidateNumber} {c.name} ({c.major}) — {tally.Female?.[c.id] || 0} votes
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-sky-100">
                  {!winnerConfig.isAnnounced ? (
                    <button
                      type="button"
                      onClick={() => requestConfirmWinners(true)}
                      className="flex-1 min-h-[48px] bg-sky-600 hover:bg-sky-700 text-white rounded-2xl text-sm font-semibold cursor-pointer"
                    >
                      Announce Winners & Reveal Page
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => requestConfirmWinners(false)}
                      className="flex-1 min-h-[48px] border border-sky-200 hover:bg-sky-50 text-sky-900 rounded-2xl text-sm font-semibold cursor-pointer"
                    >
                      Hide Winner Reveal & Re-open Voting
                    </button>
                  )}
                </div>
              </div>
              );
            })()}

            {/* SETTINGS TAB */}
            {!isRestrictedViewer && activeTab === 'settings' && (
              <div className="max-w-2xl mx-auto space-y-6 animate-fadeIn">
                {/* Event & App Branding */}
                <form
                  onSubmit={handleSaveEventInfo}
                  className="bg-white/95 border border-sky-200/80 rounded-3xl p-6 space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-sky-600" />
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">
                        Event & App Branding (Whole Welcome / Major Welcome)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Choose whether this voting is for Whole TU Hmawbi or a specific Major (e.g. CEIT Welcome), and customize all app texts.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Event Scope Preset
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'ALL', label: 'Whole TU Hmawbi' },
                          { id: 'CEIT', label: 'CEIT' },
                          { id: 'Civil', label: 'Civil' },
                          { id: 'Archi', label: 'Archi' },
                          { id: 'EP', label: 'EP' },
                          { id: 'EC', label: 'EC' },
                          { id: 'Mech', label: 'Mech' },
                          { id: 'MC', label: 'MC' },
                        ] as { id: EventScope; label: string }[]
                      ).map((sc) => (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() =>
                            setEventInfoConfig(
                              getDefaultEventInfoForScope(
                                sc.id,
                                eventInfoConfig.theme || 'harry-potter'
                              )
                            )
                          }
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                            eventInfoConfig.eventScope === sc.id
                              ? 'bg-sky-600 border-sky-600 text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-sky-50'
                          }`}
                        >
                          {sc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* App Theme Switcher */}
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      App Theme (Switch Instantly for Any Major Event)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {APP_THEMES.map((t) => {
                        const active = (eventInfoConfig.theme || 'harry-potter') === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setEventInfoConfig({ ...eventInfoConfig, theme: t.id });
                              if (typeof document !== 'undefined') {
                                document.documentElement.dataset.theme = t.id;
                              }
                            }}
                            className={`text-left rounded-2xl border p-3.5 transition-all cursor-pointer flex items-start gap-3 ${
                              active
                                ? 'bg-sky-50 border-sky-600 ring-2 ring-sky-200'
                                : 'bg-white border-slate-200 hover:border-sky-300'
                            }`}
                          >
                            <div className="flex items-center gap-1 shrink-0 pt-0.5">
                              {t.swatches.map((hex, i) => (
                                <span
                                  key={i}
                                  className="w-4 h-4 rounded-full border border-black/15"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-slate-900">
                                {t.label}
                              </p>
                              <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                                {t.desc}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        App Title
                      </label>
                      <input
                        type="text"
                        required
                        value={eventInfoConfig.appTitle}
                        onChange={(e) =>
                          setEventInfoConfig({ ...eventInfoConfig, appTitle: e.target.value })
                        }
                        className="w-full min-h-[40px] border border-sky-200 rounded-2xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        App Subtitle
                      </label>
                      <input
                        type="text"
                        required
                        value={eventInfoConfig.appSubtitle}
                        onChange={(e) =>
                          setEventInfoConfig({
                            ...eventInfoConfig,
                            appSubtitle: e.target.value,
                          })
                        }
                        className="w-full min-h-[40px] border border-sky-200 rounded-2xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Eligibility Badge Text
                      </label>
                      <input
                        type="text"
                        required
                        value={eventInfoConfig.badgeText}
                        onChange={(e) =>
                          setEventInfoConfig({ ...eventInfoConfig, badgeText: e.target.value })
                        }
                        className="w-full min-h-[40px] border border-sky-200 rounded-2xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Winner Page Heading
                      </label>
                      <input
                        type="text"
                        required
                        value={eventInfoConfig.winnerHeading}
                        onChange={(e) =>
                          setEventInfoConfig({
                            ...eventInfoConfig,
                            winnerHeading: e.target.value,
                          })
                        }
                        className="w-full min-h-[40px] border border-sky-200 rounded-2xl px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Footer Text
                    </label>
                    <input
                      type="text"
                      required
                      value={eventInfoConfig.footerText}
                      onChange={(e) =>
                        setEventInfoConfig({ ...eventInfoConfig, footerText: e.target.value })
                      }
                      className="w-full min-h-[40px] border border-sky-200 rounded-2xl px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingEventInfo}
                      className="min-h-[42px] px-5 bg-sky-600 hover:bg-sky-700 text-white rounded-2xl text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {savingEventInfo ? 'Saving...' : 'Save Event Info'}
                    </button>
                  </div>
                </form>

                {/* Current Voting Status Overview */}
                <div
                  className={`rounded-3xl p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isLocked
                      ? 'bg-red-50/90 border-red-200'
                      : 'bg-emerald-50/90 border-emerald-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                        isLocked
                          ? 'bg-red-100 text-red-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {isLocked ? (
                        <Lock className="w-5 h-5" />
                      ) : (
                        <Unlock className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-sm font-bold ${
                            isLocked ? 'text-red-900' : 'text-emerald-900'
                          }`}
                        >
                          {isLocked ? 'Voting is Currently LOCKED' : 'Voting is Currently UNLOCKED'}
                        </span>
                      </div>
                      <p
                        className={`text-xs mt-0.5 ${
                          isLocked ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {isLocked
                          ? votingStatusConfig.lockReason
                            ? `Lock Reason: ${votingStatusConfig.lockReason}`
                            : 'No lock reason label set'
                          : votingStatusConfig.unlockLabel
                          ? `Current Round: ${votingStatusConfig.unlockLabel}`
                          : 'No round label set'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 ${
                      votingStatusConfig.autoNotifyUsers
                        ? 'bg-sky-100 text-sky-800 border border-sky-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {votingStatusConfig.autoNotifyUsers ? (
                      <Bell className="w-3.5 h-3.5" />
                    ) : (
                      <BellOff className="w-3.5 h-3.5" />
                    )}
                    Bot Auto-Notify: {votingStatusConfig.autoNotifyUsers ? 'ON' : 'OFF'}
                  </span>
                </div>

                {/* Bot Auto-Notification Toggle */}
                <div className="bg-white/95 border border-sky-200/80 rounded-3xl p-6 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {votingStatusConfig.autoNotifyUsers ? (
                        <Bell className="w-4 h-4 text-sky-600" />
                      ) : (
                        <BellOff className="w-4 h-4 text-slate-400" />
                      )}
                      <h3 className="font-bold text-slate-900 text-base">
                        Bot Auto-Notify on Major Actions
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Off ထားချိန်တွင် Lock / Unlock / Winner Reveal လုပ်သည့်အခါ Bot မှ User များထံ စာမပို့ပါ။ On ထားမှသာ အလိုအလျောက် စာပို့ပါမည်။
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={votingStatusConfig.autoNotifyUsers}
                    disabled={savingVotingStatus}
                    onClick={handleToggleAutoNotify}
                    className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:opacity-50 ${
                      votingStatusConfig.autoNotifyUsers ? 'bg-sky-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        votingStatusConfig.autoNotifyUsers ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Round & Lock Labels */}
                <div className="bg-white/95 border border-sky-200/80 rounded-3xl p-6 space-y-5">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">
                      Round & Lock Labels
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Lock နေချိန်တွင် ဘာအတွက် lock နေကြောင်းနှင့် Unlock နေချိန်တွင် ဘာအချိန် (Round) ဖြစ်ကြောင်း သတ်မှတ်နိုင်ပါသည်။
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Unlock Round Label (မဲပေးချိန် အမည်)
                    </label>
                    <input
                      type="text"
                      value={unlockLabelInput}
                      onChange={(e) => setUnlockLabelInput(e.target.value)}
                      placeholder="e.g. Traditional Round, Evening Round, Performance Round"
                      className="w-full min-h-[42px] border border-sky-200 rounded-2xl px-3.5 py-2 text-sm"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {[
                        'Traditional Round',
                        'Evening Round',
                        'Performance Round',
                        'Final Round',
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setUnlockLabelInput(preset)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer transition-colors ${
                            unlockLabelInput === preset
                              ? 'bg-emerald-100 border-emerald-300 text-emerald-900'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Lock Reason Label (Lock ချရသည့် အကြောင်းအရာ)
                    </label>
                    <input
                      type="text"
                      value={lockReasonInput}
                      onChange={(e) => setLockReasonInput(e.target.value)}
                      placeholder="e.g. Break Time, Preparing Evening Round, Counting Votes"
                      className="w-full min-h-[42px] border border-sky-200 rounded-2xl px-3.5 py-2 text-sm"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {[
                        'Break Time',
                        'Preparing Next Round',
                        'Counting Votes',
                        'Voting Closed',
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setLockReasonInput(preset)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer transition-colors ${
                            lockReasonInput === preset
                              ? 'bg-red-100 border-red-300 text-red-900'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={savingVotingStatus}
                      onClick={handleSaveLabels}
                      className="min-h-[40px] px-4 bg-slate-800 hover:bg-slate-900 text-white rounded-2xl text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Save Labels Only
                    </button>
                  </div>
                </div>

                {/* Voting Schedule & Lock */}
                <div className="bg-white/95 border border-sky-200/80 rounded-3xl p-6 space-y-4">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">
                      Voting Schedule & Lock Actions
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      မတော်တဆ ထိမိခြင်းမဖြစ်စေရန် ခလုတ်နှိပ်တိုင်း Confirm ထပ်မံမေးမြန်းပါမည်။
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="datetime-local"
                      value={editingEventTime}
                      onChange={(e) => setEditingEventTime(e.target.value)}
                      className="flex-1 min-h-[44px] border border-sky-200 rounded-2xl px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => requestConfirmTiming('save-time')}
                      className="min-h-[44px] px-5 bg-sky-600 hover:bg-sky-700 text-white rounded-2xl text-xs font-semibold cursor-pointer"
                    >
                      Save Time
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => requestConfirmTiming('unlock')}
                      className="min-h-[48px] bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Unlock className="w-4 h-4" />
                      <span>Unlock & Start Now</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => requestConfirmTiming('lock')}
                      className="min-h-[48px] bg-red-600 hover:bg-red-700 text-white rounded-2xl text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      <span>Lock Voting</span>
                    </button>
                  </div>
                </div>

                {/* Reset All Votes */}
                <div className="bg-red-50 border border-red-200 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-red-900 text-base">Reset All Votes</h3>
                    <p className="text-xs text-red-700 mt-1">
                      Clears all vote tallies, student voted flags, and Telegram voter locks.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={requestConfirmResetVotes}
                    className="min-h-[44px] px-5 bg-red-600 hover:bg-red-700 text-white rounded-2xl text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Reset Votes
                  </button>
                </div>
              </div>
            )}

            {/* GOD ACCESS TAB (Private) */}
            {activeTab === 'god' && isGod && (() => {
              const maleList = candidates
                .filter((c) => c.gender === 'Male')
                .sort((a, b) => a.candidateNumber - b.candidateNumber);
              const femaleList = candidates
                .filter((c) => c.gender === 'Female')
                .sort((a, b) => a.candidateNumber - b.candidateNumber);
              const totalStudentsVal = totalStudentsCount || students.length;
              const votedStudentIds = new Set(votes.map((v) => String(v.voterId)));
              const remainingPoolCount = students.filter(
                (s) => !s.hasVoted && !votedStudentIds.has(String(s.id))
              ).length;
              const alreadyVotedCount = Math.max(0, totalStudentsVal - remainingPoolCount);

              const selectedKing = maleList.find((c) => c.id === godKingId) || null;
              const selectedQueen = femaleList.find((c) => c.id === godQueenId) || null;
              const parsedCount = Math.floor(Number(godVoteCount));
              const isValidCount = Number.isInteger(parsedCount) && parsedCount >= 1;
              const exceedsPool = isValidCount && parsedCount > remainingPoolCount;
              const canExecute = Boolean(
                selectedKing &&
                  selectedQueen &&
                  isValidCount &&
                  !exceedsPool &&
                  remainingPoolCount > 0
              );

              const kingCurrentVotes = selectedKing ? tally.Male?.[selectedKing.id] || 0 : 0;
              const queenCurrentVotes = selectedQueen
                ? tally.Female?.[selectedQueen.id] || 0
                : 0;

              const handleGodAssign = async () => {
                if (!canExecute || !selectedKing || !selectedQueen || godSubmitting) return;
                setGodSubmitting(true);
                try {
                  const res = await adminGodAssignVotes(adminToken, {
                    kingId: selectedKing.id,
                    queenId: selectedQueen.id,
                    voteCount: parsedCount,
                  });
                  setGodConfirming(false);
                  await loadOverview();
                  showToast(
                    `Assigned ${res.appliedCount} votes to ${res.kingName} & ${res.queenName}. (${res.remainingUnvotedCount} unvoted remaining)`,
                    'success'
                  );
                } catch (err: any) {
                  showToast(err?.message || 'Failed to assign votes', 'error');
                } finally {
                  setGodSubmitting(false);
                }
              };

              return (
                <div className="space-y-6 animate-fadeIn">
                  <div className="bg-amber-950/90 border border-amber-400/70 rounded-3xl p-5 flex items-center justify-between gap-4 text-amber-50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-400/60 flex items-center justify-center shrink-0">
                        <Zap className="w-5 h-5 text-amber-300" />
                      </div>
                      <div>
                        <h3 className="font-bold text-base text-amber-100">
                          God Access · Direct Remaining-Voter Allocation
                        </h3>
                        <p className="text-xs text-amber-200/80 mt-0.5">
                          Private operator panel. Assigns randomly shuffled unvoted students directly to a chosen King &amp; Queen.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 3 Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-[#f5ebd6] border-[1.5px] border-dashed border-[#8c6723] rounded-2xl p-5">
                      <p className="text-xs font-semibold text-[#59422f] uppercase tracking-wider">
                        Total Students
                      </p>
                      <p className="text-3xl font-bold text-[#2a1d12] mt-1 tabular-nums">
                        {totalStudentsVal}
                      </p>
                    </div>
                    <div className="bg-[#e2ece4] border-[1.5px] border-dashed border-[#1a472a]/60 rounded-2xl p-5">
                      <p className="text-xs font-semibold text-[#1a472a] uppercase tracking-wider">
                        Already Voted
                      </p>
                      <p className="text-3xl font-bold text-[#192b20] mt-1 tabular-nums">
                        {alreadyVotedCount}
                      </p>
                    </div>
                    <div className="bg-[#f3e1dc] border-[1.5px] border-dashed border-[#740001]/60 rounded-2xl p-5">
                      <p className="text-xs font-semibold text-[#740001] uppercase tracking-wider">
                        Remaining Unvoted Pool
                      </p>
                      <p className="text-3xl font-bold text-[#470000] mt-1 tabular-nums">
                        {remainingPoolCount}
                      </p>
                    </div>
                  </div>

                  {/* King & Queen Candidate Selector Grids */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* King (Male) */}
                    <div className="bg-[#f5ebd6] border-[1.5px] border-dashed border-[#8c6723] rounded-3xl p-5 space-y-3">
                      <h4 className="font-bold text-[#2a1d12] text-sm flex items-center gap-2">
                        <Crown className="w-4 h-4 text-[#222f5b]" />
                        <span>Select King (Male)</span>
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {maleList.map((c) => {
                          const selected = godKingId === c.id;
                          const votesCount = tally.Male?.[c.id] || 0;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setGodKingId(c.id);
                                setGodConfirming(false);
                              }}
                              className={`text-left rounded-2xl border p-2.5 flex items-center gap-3 transition-all cursor-pointer ${
                                selected
                                  ? 'bg-[#222f5b] border-[#d4af37] text-[#f5ebd6] shadow-md'
                                  : 'bg-white/80 hover:bg-white border-[#8c6723]/30 text-[#2a1d12]'
                              }`}
                            >
                              {c.image && !godFailedImages[c.id] ? (
                                <img
                                  src={c.image}
                                  alt={c.name}
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setGodFailedImages((p) => ({ ...p, [c.id]: true }))
                                  }
                                  className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[#8c6723]/30"
                                />
                              ) : (
                                <div className="w-11 h-11 rounded-xl bg-slate-200 flex items-center justify-center shrink-0 text-slate-600">
                                  <Crown className="w-5 h-5" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="font-bold text-xs truncate">
                                  #{c.candidateNumber} {c.name}
                                </p>
                                <p
                                  className={`text-[11px] truncate ${
                                    selected ? 'text-[#d8c8a8]' : 'text-[#59422f]'
                                  }`}
                                >
                                  {c.major}
                                </p>
                              </div>
                              <span
                                className={`font-mono text-xs font-bold px-2 py-0.5 rounded-full tabular-nums ${
                                  selected
                                    ? 'bg-[#d4af37] text-[#121622]'
                                    : 'bg-[#e4e9f2] text-[#222f5b]'
                                }`}
                              >
                                {votesCount}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Queen (Female) */}
                    <div className="bg-[#f5ebd6] border-[1.5px] border-dashed border-[#8c6723] rounded-3xl p-5 space-y-3">
                      <h4 className="font-bold text-[#2a1d12] text-sm flex items-center gap-2">
                        <Crown className="w-4 h-4 text-[#740001]" />
                        <span>Select Queen (Female)</span>
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {femaleList.map((c) => {
                          const selected = godQueenId === c.id;
                          const votesCount = tally.Female?.[c.id] || 0;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setGodQueenId(c.id);
                                setGodConfirming(false);
                              }}
                              className={`text-left rounded-2xl border p-2.5 flex items-center gap-3 transition-all cursor-pointer ${
                                selected
                                  ? 'bg-[#740001] border-[#d4af37] text-[#f5ebd6] shadow-md'
                                  : 'bg-white/80 hover:bg-white border-[#8c6723]/30 text-[#2a1d12]'
                              }`}
                            >
                              {c.image && !godFailedImages[c.id] ? (
                                <img
                                  src={c.image}
                                  alt={c.name}
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setGodFailedImages((p) => ({ ...p, [c.id]: true }))
                                  }
                                  className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[#8c6723]/30"
                                />
                              ) : (
                                <div className="w-11 h-11 rounded-xl bg-slate-200 flex items-center justify-center shrink-0 text-slate-600">
                                  <Crown className="w-5 h-5" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="font-bold text-xs truncate">
                                  #{c.candidateNumber} {c.name}
                                </p>
                                <p
                                  className={`text-[11px] truncate ${
                                    selected ? 'text-[#e6c8c8]' : 'text-[#59422f]'
                                  }`}
                                >
                                  {c.major}
                                </p>
                              </div>
                              <span
                                className={`font-mono text-xs font-bold px-2 py-0.5 rounded-full tabular-nums ${
                                  selected
                                    ? 'bg-[#d4af37] text-[#121622]'
                                    : 'bg-[#f3e1dc] text-[#740001]'
                                }`}
                              >
                                {votesCount}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Vote Count, Presets, Preview & Two-Step Confirmation */}
                  <div className="bg-white/95 border border-amber-300 rounded-3xl p-6 space-y-5">
                    <div className="space-y-2.5">
                      <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Votes to Allocate
                      </label>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <input
                          type="number"
                          min={1}
                          max={Math.max(1, remainingPoolCount)}
                          step={1}
                          value={godVoteCount}
                          onChange={(e) => {
                            setGodVoteCount(e.target.value);
                            setGodConfirming(false);
                          }}
                          className="w-36 min-h-[44px] border border-amber-300 rounded-2xl px-3.5 py-2 text-base font-mono font-bold text-slate-900 focus:outline-none focus:border-amber-600"
                        />
                        {[10, 25, 50, 100].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              setGodVoteCount(String(preset));
                              setGodConfirming(false);
                            }}
                            className="min-h-[40px] px-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-xs font-bold text-amber-900 cursor-pointer"
                          >
                            +{preset}
                          </button>
                        ))}
                        <button
                          type="button"
                          disabled={remainingPoolCount === 0}
                          onClick={() => {
                            setGodVoteCount(String(remainingPoolCount));
                            setGodConfirming(false);
                          }}
                          className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-amber-300 cursor-pointer disabled:opacity-40"
                        >
                          All Remaining ({remainingPoolCount})
                        </button>
                      </div>
                      {exceedsPool && (
                        <p className="text-xs font-semibold text-red-600">
                          Requested {parsedCount} votes exceeds the remaining unvoted pool ({remainingPoolCount}).
                        </p>
                      )}
                      {remainingPoolCount === 0 && (
                        <p className="text-xs font-semibold text-red-600">
                          No remaining unvoted students left in the pool.
                        </p>
                      )}
                    </div>

                    {/* Live Execution Preview */}
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Live Execution Preview
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="bg-white rounded-xl border border-slate-200 p-3">
                          <span className="text-[11px] font-semibold text-slate-500">
                            King
                          </span>
                          <p className="font-bold text-slate-900 truncate">
                            {selectedKing
                              ? `#${selectedKing.candidateNumber} ${selectedKing.name}`
                              : 'Not selected'}
                          </p>
                          <p className="font-mono text-xs text-blue-700 mt-0.5 tabular-nums">
                            {selectedKing && isValidCount
                              ? `${kingCurrentVotes} → ${kingCurrentVotes + parsedCount} (+${parsedCount})`
                              : `${kingCurrentVotes} votes`}
                          </p>
                        </div>
                        <div className="bg-white rounded-xl border border-slate-200 p-3">
                          <span className="text-[11px] font-semibold text-slate-500">
                            Queen
                          </span>
                          <p className="font-bold text-slate-900 truncate">
                            {selectedQueen
                              ? `#${selectedQueen.candidateNumber} ${selectedQueen.name}`
                              : 'Not selected'}
                          </p>
                          <p className="font-mono text-xs text-rose-700 mt-0.5 tabular-nums">
                            {selectedQueen && isValidCount
                              ? `${queenCurrentVotes} → ${queenCurrentVotes + parsedCount} (+${parsedCount})`
                              : `${queenCurrentVotes} votes`}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Two-step Confirmation Action */}
                    {!godConfirming ? (
                      <button
                        type="button"
                        disabled={!canExecute}
                        onClick={() => setGodConfirming(true)}
                        className="w-full min-h-[48px] rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Zap className="w-4 h-4" />
                        <span>
                          Assign {isValidCount ? parsedCount : 0} Remaining Votes Now
                        </span>
                      </button>
                    ) : (
                      <div className="flex flex-col sm:flex-row gap-3">
                        <button
                          type="button"
                          disabled={godSubmitting}
                          onClick={() => setGodConfirming(false)}
                          className="sm:w-36 min-h-[48px] rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm cursor-pointer disabled:opacity-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={godSubmitting || !canExecute}
                          onClick={handleGodAssign}
                          className="flex-1 min-h-[48px] rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                          {godSubmitting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Zap className="w-4 h-4" />
                          )}
                          <span>
                            Confirm &amp; Cast {parsedCount} Votes Immediately
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </>
        )}
      </main>

      {/* Edit Student Modal */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditStudent}
            className="bg-white border border-sky-200 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-lg">Edit Student</h3>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Name
              </label>
              <input
                type="text"
                required
                value={editingStudent.name}
                onChange={(e) =>
                  setEditingStudent({ ...editingStudent, name: e.target.value })
                }
                className="w-full min-h-[42px] border border-sky-200 rounded-2xl px-3 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Year
                </label>
                <select
                  value={editingStudent.year}
                  onChange={(e) =>
                    setEditingStudent({ ...editingStudent, year: e.target.value })
                  }
                  className="w-full min-h-[42px] border border-sky-200 rounded-2xl px-3 text-sm bg-white"
                >
                  {STUDENT_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Major
                </label>
                <select
                  value={editingStudent.major}
                  onChange={(e) =>
                    setEditingStudent({ ...editingStudent, major: e.target.value })
                  }
                  className="w-full min-h-[42px] border border-sky-200 rounded-2xl px-3 text-sm bg-white"
                >
                  {STUDENT_MAJORS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Roll Number
              </label>
              <input
                type="text"
                required
                value={editingStudent.rollNumber}
                onChange={(e) =>
                  setEditingStudent({ ...editingStudent, rollNumber: e.target.value })
                }
                className="w-full min-h-[42px] border border-sky-200 rounded-2xl px-3 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={editingStudent.hasVoted}
                onChange={(e) =>
                  setEditingStudent({
                    ...editingStudent,
                    hasVoted: e.target.checked,
                    unlinkTelegram: !e.target.checked,
                  })
                }
              />
              <span>Has Voted (uncheck to reset vote & unlink Telegram ID)</span>
            </label>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="flex-1 min-h-[44px] border border-sky-200 rounded-2xl text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] bg-sky-600 text-white rounded-2xl text-sm font-semibold cursor-pointer"
              >
                Save Student
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Export / Save Results Modal (works inside Telegram Mini App & Browsers) */}
      {exportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-sky-200/80 animate-fadeIn">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  {exportModal.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-mono">
                  {exportModal.filename}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExportModal(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <textarea
              readOnly
              value={exportModal.content}
              rows={10}
              onClick={(e) => e.currentTarget.select()}
              className="w-full border border-sky-200 rounded-2xl p-3 text-xs font-mono text-slate-800 bg-sky-50/40 focus:outline-none"
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={exportSendingTelegram}
                onClick={handleSendExportToTelegram}
                className="flex-1 min-h-[42px] px-4 bg-sky-600 hover:bg-sky-700 text-white rounded-2xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {exportSendingTelegram ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>Send File to My Telegram</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopyExportText(exportModal.content)}
                className="min-h-[42px] px-4 border border-sky-200 hover:bg-sky-50 text-sky-900 rounded-2xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>Copy</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    exportModal.filename,
                    exportModal.content,
                    exportModal.mimeType
                  )
                }
                className="min-h-[42px] px-4 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-2xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Settings & Major Actions */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl border border-sky-200/80 animate-fadeIn">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${
                    confirmModal.type === 'reset-votes' || confirmModal.tone === 'danger'
                      ? 'bg-red-100 text-red-700'
                      : confirmModal.tone === 'success'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-sky-100 text-sky-700'
                  }`}
                >
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  {confirmModal.title}
                </h3>
              </div>
              <button
                type="button"
                disabled={confirmSubmitting}
                onClick={() => setConfirmModal(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {confirmModal.description}
            </p>

            {confirmModal.type === 'reset-votes' && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-2">
                <label className="flex items-start gap-2.5 text-xs text-amber-950 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={resetAlsoActivity}
                    onChange={(e) => setResetAlsoActivity(e.target.checked)}
                    className="mt-0.5 rounded border-amber-400"
                  />
                  <span>
                    <strong className="block font-semibold">
                      Also reset all users&apos; Voting Activity Logs?
                    </strong>
                    <span className="text-amber-800 block mt-0.5">
                      Uncheck to keep users&apos; past voting history across rounds. Check to erase all activity logs too.
                    </span>
                  </span>
                </label>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                disabled={confirmSubmitting}
                onClick={() => setConfirmModal(null)}
                className="flex-1 min-h-[44px] border border-slate-200 hover:bg-slate-50 rounded-2xl text-sm font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmSubmitting}
                onClick={async () => {
                  setConfirmSubmitting(true);
                  try {
                    if (confirmModal.type === 'reset-votes') {
                      await handleResetVotes(resetAlsoActivity);
                    } else {
                      await confirmModal.onConfirm();
                    }
                    setConfirmModal(null);
                  } finally {
                    setConfirmSubmitting(false);
                  }
                }}
                className={`flex-1 min-h-[44px] rounded-2xl text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                  confirmModal.type === 'reset-votes' || confirmModal.tone === 'danger'
                    ? 'bg-red-600 hover:bg-red-700'
                    : confirmModal.tone === 'success'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-sky-600 hover:bg-sky-700'
                }`}
              >
                {confirmSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {confirmModal.type === 'reset-votes'
                    ? 'Confirm Reset'
                    : confirmModal.confirmLabel}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
