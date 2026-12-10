import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Bot,
  Check,
  Crown,
  Edit3,
  KeyRound,
  LogOut,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  AdminRole,
  BotConfig,
  Candidate,
  Major,
  StudentInfo,
  TelegramBotUser,
  VoteRecord,
  WinnerConfig,
  Year,
} from '../types';
import {
  DEFAULT_BOT_CONFIG,
  DEFAULT_MAJOR_PASSCODES,
  STUDENT_MAJORS,
  STUDENT_YEARS,
} from '../constants';
import {
  adminAddCandidate,
  adminAddStudent,
  adminBroadcastBotMessage,
  adminBulkDeleteStudents,
  adminDeleteCandidate,
  adminResetAllVotes,
  adminSetTelegramWebhook,
  adminUpdateBotConfig,
  adminUpdateCandidate,
  adminUpdateEventTime,
  adminUpdateMajorPasscode,
  adminUpdateStudent,
  adminUpdateWinnerConfig,
  fetchAdminOverview,
} from '../services/apiService';

interface AdminDashboardProps {
  adminToken: string;
  adminRole: AdminRole;
  adminUsername: string;
  onLogout: () => void;
}

type AdminTab =
  | 'results'
  | 'candidates'
  | 'students'
  | 'passcodes'
  | 'bot'
  | 'announcement'
  | 'settings';

const resizeImage = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 800;
        let width = img.width;
        let height = img.height;
        if (width > height && width > MAX_SIZE) {
          height *= MAX_SIZE / width;
          width = MAX_SIZE;
        } else if (height >= width && height > MAX_SIZE) {
          width *= MAX_SIZE / height;
          height = MAX_SIZE;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });

const AdminDashboard: React.FC<AdminDashboardProps> = ({
  adminToken,
  adminUsername,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('results');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(
    null
  );

  // Core data
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [students, setStudents] = useState<StudentInfo[]>([]);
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
  const [botConfig, setBotConfig] = useState<BotConfig>(DEFAULT_BOT_CONFIG);
  const [telegramUsers, setTelegramUsers] = useState<TelegramBotUser[]>([]);
  const [botConfigured, setBotConfigured] = useState(false);

  // Candidate forms
  const [newCandName, setNewCandName] = useState('');
  const [newCandNumber, setNewCandNumber] = useState('');
  const [newCandMajor, setNewCandMajor] = useState<Major>(Major.CEIT);
  const [newCandGender, setNewCandGender] = useState<'Male' | 'Female'>('Male');
  const [newCandImageFile, setNewCandImageFile] = useState<File | null>(null);
  const [editingCandidate, setEditingCandidate] = useState<Candidate | null>(null);
  const [editCandImageFile, setEditCandImageFile] = useState<File | null>(null);

  // Student filters & forms
  const [studentSearch, setStudentSearch] = useState('');
  const [filterYear, setFilterYear] = useState('All');
  const [filterMajor, setFilterMajor] = useState('All');
  const [filterStatus, setFilterStatus] = useState<'All' | 'Voted' | 'Pending'>('All');
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());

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
  const [broadcastTarget, setBroadcastTarget] = useState<'all' | 'custom'>('all');
  const [broadcastChatId, setBroadcastChatId] = useState('');
  const [broadcastIncludeBtn, setBroadcastIncludeBtn] = useState(true);
  const [webhookBaseUrl, setWebhookBaseUrl] = useState(
    typeof window !== 'undefined' ? window.location.origin : ''
  );

  // Winner selection state
  const [selectedKingId, setSelectedKingId] = useState('');
  const [selectedQueenId, setSelectedQueenId] = useState('');

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadOverview = async () => {
    try {
      const data = await fetchAdminOverview(adminToken);
      setCandidates(data.candidates);
      setStudents(data.students);
      setVotes(data.votes);
      setTally(data.tally);
      setTotalVotes(data.totalVotes);
      setMajorPasscodes(data.majorPasscodes);
      setEventStartTime(data.eventStartTime);
      setWinnerConfig(data.winnerConfig);
      setSelectedKingId(data.winnerConfig.kingId || '');
      setSelectedQueenId(data.winnerConfig.queenId || '');
      setBotConfig(data.botConfig);
      setTelegramUsers(data.telegramUsers);
      setBotConfigured(data.botConfigured);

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
      if (err?.message?.toLowerCase().includes('session')) {
        onLogout();
      } else {
        showToast(err?.message || 'Failed to load dashboard', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [adminToken]);

  const isLocked = eventStartTime
    ? Date.now() < new Date(eventStartTime).getTime()
    : false;

  // --- Handlers ---

  const handleAddCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let image = '/src/assets/images/candidate_king_one_1796904566987.jpg';
      if (newCandGender === 'Female') {
        image = '/src/assets/images/candidate_queen_one_1796904565661.jpg';
      }
      if (newCandImageFile) {
        image = await resizeImage(newCandImageFile);
      }
      await adminAddCandidate(adminToken, {
        name: newCandName.trim(),
        candidateNumber: parseInt(newCandNumber, 10) || 1,
        major: newCandMajor,
        year: Year.Y1,
        gender: newCandGender,
        image,
      });
      setNewCandName('');
      setNewCandNumber('');
      setNewCandImageFile(null);
      await loadOverview();
      showToast('Candidate added');
    } catch (err: any) {
      showToast(err?.message || 'Failed to add candidate', 'error');
    }
  };

  const handleSaveEditCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCandidate) return;
    try {
      let nextImage = editingCandidate.image;
      if (editCandImageFile) {
        nextImage = await resizeImage(editCandImageFile);
      }
      await adminUpdateCandidate(adminToken, editingCandidate.id, {
        name: editingCandidate.name,
        candidateNumber: editingCandidate.candidateNumber,
        major: editingCandidate.major,
        gender: editingCandidate.gender,
        image: nextImage,
      });
      setEditingCandidate(null);
      setEditCandImageFile(null);
      await loadOverview();
      showToast('Candidate updated');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update candidate', 'error');
    }
  };

  const handleDeleteCandidate = async (id: string) => {
    try {
      await adminDeleteCandidate(adminToken, id);
      await loadOverview();
      showToast('Candidate deleted');
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete candidate', 'error');
    }
  };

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
    try {
      const res = await adminBroadcastBotMessage(adminToken, {
        message: broadcastMessage,
        target: broadcastTarget,
        customChatId: broadcastChatId,
        includeWebAppButton: broadcastIncludeBtn,
      });
      setBroadcastMessage('');
      showToast(`Sent to ${res.sentCount} recipient(s)`);
    } catch (err: any) {
      showToast(err?.message || 'Broadcast failed', 'error');
    }
  };

  const handleSetWebhook = async () => {
    try {
      const res = await adminSetTelegramWebhook(adminToken, webhookBaseUrl);
      if (res.result?.ok) {
        showToast('Telegram Webhook & Menu Button updated');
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
      await adminUpdateWinnerConfig(adminToken, {
        isAnnounced: announce,
        kingId: selectedKingId || null,
        queenId: selectedQueenId || null,
      });
      await loadOverview();
      showToast(announce ? 'Winners published' : 'Winner reveal hidden');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update winners', 'error');
    }
  };

  const handleUpdateTiming = async (isoTime: string) => {
    try {
      await adminUpdateEventTime(adminToken, isoTime);
      await loadOverview();
      showToast('Voting schedule updated');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update time', 'error');
    }
  };

  const handleResetVotes = async () => {
    try {
      await adminResetAllVotes(adminToken);
      await loadOverview();
      showToast('All votes and Telegram voter locks cleared');
    } catch (err: any) {
      showToast(err?.message || 'Reset failed', 'error');
    }
  };

  const filteredStudents = students.filter((s) => {
    if (
      studentSearch &&
      !s.name.toLowerCase().includes(studentSearch.toLowerCase()) &&
      !s.rollNumber.toLowerCase().includes(studentSearch.toLowerCase()) &&
      !(s.telegramUsername || '').toLowerCase().includes(studentSearch.toLowerCase())
    ) {
      return false;
    }
    if (filterYear !== 'All' && s.year !== filterYear) return false;
    if (filterMajor !== 'All' && s.major !== filterMajor) return false;
    if (filterStatus === 'Voted' && !s.hasVoted) return false;
    if (filterStatus === 'Pending' && s.hasVoted) return false;
    return true;
  });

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

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'results', label: 'Results', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'candidates', label: 'King & Queen', icon: <Crown className="w-4 h-4" /> },
    { id: 'students', label: 'Students', icon: <Users className="w-4 h-4" /> },
    { id: 'passcodes', label: 'Passcodes', icon: <KeyRound className="w-4 h-4" /> },
    { id: 'bot', label: 'Bot Messages', icon: <Bot className="w-4 h-4" /> },
    { id: 'announcement', label: 'Winners', icon: <Crown className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const renderTallyPanel = (gender: 'Male' | 'Female') => {
    const list = candidates
      .filter((c) => c.gender === gender)
      .sort((a, b) => (tally[gender]?.[b.id] || 0) - (tally[gender]?.[a.id] || 0));
    const maxCount = Math.max(1, ...list.map((c) => tally[gender]?.[c.id] || 0));

    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-bold text-slate-900 text-base">
            {gender === 'Male' ? 'King Standings' : 'Queen Standings'}
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">
            {list.length} candidates
          </span>
        </div>

        <div className="space-y-3.5">
          {list.map((c, idx) => {
            const count = tally[gender]?.[c.id] || 0;
            const pct = totalVotes > 0 ? ((count / totalVotes) * 100).toFixed(1) : '0.0';
            const width = count > 0 ? Math.max(4, (count / maxCount) * 100) : 0;

            return (
              <div key={c.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm gap-2">
                  <div className="font-medium text-slate-900 truncate">
                    {idx === 0 && count > 0 && (
                      <span className="text-amber-600 font-semibold mr-1.5">Lead ·</span>
                    )}
                    #{c.candidateNumber} {c.name}{' '}
                    <span className="text-slate-400 text-xs">({c.major})</span>
                  </div>
                  <div className="font-mono text-xs text-slate-700 tabular-nums shrink-0">
                    {count} ({pct}%)
                  </div>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      idx === 0 && count > 0 ? 'bg-amber-600' : 'bg-slate-800'
                    }`}
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            );
          })}
          {list.length === 0 && (
            <p className="text-sm text-slate-400 py-4 text-center">No candidates yet.</p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/src/assets/images/university_crest_1796904567328.jpg"
              alt="TU Hmawbi"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-base font-bold text-slate-900 truncate">
                Committee Admin Console
              </h1>
              <p className="text-xs text-slate-500 truncate">
                {adminUsername} · {isLocked ? 'Voting Locked' : 'Voting Active'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadOverview}
              className="min-h-[40px] px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[40px] px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Strip */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 overflow-x-auto border-t border-slate-100">
          <nav className="flex items-center gap-1 py-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium flex items-center gap-2 animate-fadeIn ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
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

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {loading ? (
          <div className="py-16 text-center text-sm text-slate-500">
            Loading admin data...
          </div>
        ) : (
          <>
            {/* RESULTS TAB */}
            {activeTab === 'results' && (
              <div className="space-y-6 animate-fadeIn">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-slate-200 rounded-2xl p-4">
                    <p className="text-xs text-slate-500">Total Votes Cast</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                      {totalVotes}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-4">
                    <p className="text-xs text-slate-500">Registered Students</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                      {students.length}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-4">
                    <p className="text-xs text-slate-500">Turnout Rate</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                      {students.length > 0
                        ? `${((totalVotes / students.length) * 100).toFixed(1)}%`
                        : '0.0%'}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-4">
                    <p className="text-xs text-slate-500">Bot Subscribers</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                      {telegramUsers.length}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {renderTallyPanel('Male')}
                  {renderTallyPanel('Female')}
                </div>

                {/* Recent Vote Audit Table */}
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 text-base">
                      Verified Voter Log (Telegram & Student Audit)
                    </h3>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {votes.length} records
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                        <tr>
                          <th className="py-3 px-4 font-semibold">Student</th>
                          <th className="py-3 px-4 font-semibold">Class</th>
                          <th className="py-3 px-4 font-semibold">Telegram Name</th>
                          <th className="py-3 px-4 font-semibold">Telegram ID</th>
                          <th className="py-3 px-4 font-semibold text-right">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {votes.slice(0, 50).map((v) => (
                          <tr key={v.id} className="hover:bg-slate-50/70">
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
                        {votes.length === 0 && (
                          <tr>
                            <td
                              colSpan={5}
                              className="py-8 text-center text-slate-400 text-sm"
                            >
                              No votes recorded yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* CANDIDATES TAB (King & Queen Selection Editing) */}
            {activeTab === 'candidates' && (
              <div className="space-y-6 animate-fadeIn">
                <form
                  onSubmit={handleAddCandidate}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
                >
                  <h3 className="font-bold text-slate-900 text-base">
                    Add King / Queen Candidate
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        No.
                      </label>
                      <input
                        type="number"
                        required
                        value={newCandNumber}
                        onChange={(e) => setNewCandNumber(e.target.value)}
                        placeholder="1"
                        className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Candidate Name
                      </label>
                      <input
                        type="text"
                        required
                        value={newCandName}
                        onChange={(e) => setNewCandName(e.target.value)}
                        placeholder="Full name"
                        className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Category
                      </label>
                      <select
                        value={newCandGender}
                        onChange={(e) =>
                          setNewCandGender(e.target.value as 'Male' | 'Female')
                        }
                        className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                      >
                        <option value="Male">King (Male)</option>
                        <option value="Female">Queen (Female)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Major
                      </label>
                      <select
                        value={newCandMajor}
                        onChange={(e) => setNewCandMajor(e.target.value as Major)}
                        className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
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
                        Photo
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          setNewCandImageFile(e.target.files?.[0] || null)
                        }
                        className="w-full text-xs text-slate-600"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="min-h-[42px] bg-slate-900 hover:bg-slate-800 text-white px-5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Candidate</span>
                    </button>
                  </div>
                </form>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {candidates.map((c) => (
                    <div
                      key={c.id}
                      className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
                    >
                      <div className="aspect-[3/4] bg-slate-100 relative">
                        <img
                          src={c.image}
                          alt={c.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <p className="text-xs text-amber-700 font-medium">
                            {c.gender === 'Male' ? 'King' : 'Queen'} · No.{' '}
                            {c.candidateNumber}
                          </p>
                          <h4 className="font-bold text-slate-900 text-sm truncate">
                            {c.name}
                          </h4>
                          <p className="text-xs text-slate-500">{c.major}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCandidate(c);
                              setEditCandImageFile(null);
                            }}
                            className="flex-1 min-h-[38px] border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCandidate(c.id)}
                            className="min-h-[38px] px-2.5 border border-red-200 hover:bg-red-50 rounded-lg text-red-600 inline-flex items-center justify-center cursor-pointer"
                            aria-label="Delete candidate"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STUDENTS TAB (No Teachers, Full Student Editing) */}
            {activeTab === 'students' && (
              <div className="space-y-4 animate-fadeIn">
                <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 flex-1">
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Search name, roll, Telegram..."
                      className="min-h-[42px] border border-slate-300 rounded-xl px-3 py-2 text-sm"
                    />
                    <select
                      value={filterYear}
                      onChange={(e) => setFilterYear(e.target.value)}
                      className="min-h-[42px] border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                    >
                      <option value="All">All Years</option>
                      {STUDENT_YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                    <select
                      value={filterMajor}
                      onChange={(e) => setFilterMajor(e.target.value)}
                      className="min-h-[42px] border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                    >
                      <option value="All">All Majors</option>
                      {STUDENT_MAJORS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <select
                      value={filterStatus}
                      onChange={(e) =>
                        setFilterStatus(e.target.value as 'All' | 'Voted' | 'Pending')
                      }
                      className="min-h-[42px] border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                    >
                      <option value="All">All Status</option>
                      <option value="Voted">Voted</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowAddStudent((v) => !v)}
                      className="min-h-[42px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{showAddStudent ? 'Close Form' : 'Add Student'}</span>
                    </button>
                    {selectedStudentIds.size > 0 && (
                      <button
                        type="button"
                        onClick={handleBulkDeleteStudents}
                        className="min-h-[42px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Delete ({selectedStudentIds.size})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={exportStudentsCSV}
                      className="min-h-[42px] px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Export CSV
                    </button>
                  </div>
                </div>

                {showAddStudent && (
                  <form
                    onSubmit={handleAddStudent}
                    className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
                  >
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Year
                      </label>
                      <select
                        value={newStuYear}
                        onChange={(e) => setNewStuYear(e.target.value as Year)}
                        className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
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
                        className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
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
                        className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 py-2 text-sm"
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
                        className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="min-h-[42px] bg-slate-900 hover:bg-slate-800 text-white rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                    >
                      Save Student
                    </button>
                  </form>
                )}

                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 text-xs text-slate-500 flex items-center justify-between">
                    <span>Showing {filteredStudents.length} students</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                        <tr>
                          <th className="py-3 px-4 w-10">
                            <input
                              type="checkbox"
                              checked={
                                filteredStudents.length > 0 &&
                                filteredStudents.every((s) => selectedStudentIds.has(s.id))
                              }
                              onChange={() => {
                                const allSelected = filteredStudents.every((s) =>
                                  selectedStudentIds.has(s.id)
                                );
                                if (allSelected) {
                                  setSelectedStudentIds(new Set());
                                } else {
                                  setSelectedStudentIds(
                                    new Set(filteredStudents.map((s) => s.id))
                                  );
                                }
                              }}
                            />
                          </th>
                          <th className="py-3 px-4 font-semibold">Name</th>
                          <th className="py-3 px-4 font-semibold">Year & Major</th>
                          <th className="py-3 px-4 font-semibold">Roll</th>
                          <th className="py-3 px-4 font-semibold">Telegram Account</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                          <th className="py-3 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredStudents.slice(0, 100).map((s) => (
                          <tr key={s.id} className="hover:bg-slate-50/70">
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
                            <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                              {s.name}
                            </td>
                            <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                              {s.year} · {s.major}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                              {s.rollNumber}
                            </td>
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
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`text-xs font-semibold ${
                                  s.hasVoted ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {s.hasVoted ? 'Voted' : 'Pending'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingStudent({ ...s, unlinkTelegram: false })
                                }
                                className="min-h-[34px] px-3 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* PASSCODES TAB (Single Passcode Per Major) */}
            {activeTab === 'passcodes' && (
              <div className="space-y-4 animate-fadeIn">
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <h3 className="font-bold text-slate-900 text-base">
                    Major Passcodes (1 Passcode per Major)
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Each Major shares a single passcode across all student years.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {STUDENT_MAJORS.map((m) => {
                    const code = majorPasscodes[m] || DEFAULT_MAJOR_PASSCODES[m];
                    const isEditing = editingPasscodeMajor === m;

                    return (
                      <div
                        key={m}
                        className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs text-slate-500">Engineering Major</p>
                            <h4 className="text-lg font-bold text-slate-900">{m}</h4>
                          </div>
                          {!isEditing && (
                            <span className="font-mono text-base font-bold text-slate-900 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                              {code}
                            </span>
                          )}
                        </div>

                        {isEditing ? (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={editingPasscodeValue}
                              onChange={(e) => setEditingPasscodeValue(e.target.value)}
                              className="flex-1 min-h-[40px] border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono"
                              placeholder="New passcode"
                            />
                            <button
                              type="button"
                              onClick={() => handleSavePasscode(m)}
                              className="min-h-[40px] px-3 bg-slate-900 text-white rounded-xl text-xs font-semibold cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPasscodeMajor(null)}
                              className="min-h-[40px] px-3 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 cursor-pointer"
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
                            className="w-full min-h-[40px] border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
                          >
                            Change {m} Passcode
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* BOT MESSAGES & BROADCAST TAB */}
            {activeTab === 'bot' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fadeIn">
                {/* Automated Bot Messages Editor */}
                <form
                  onSubmit={handleSaveBotConfig}
                  className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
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
                      className="w-full border border-slate-300 rounded-xl p-3 text-sm"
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
                      className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 py-2 text-sm"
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
                      className="w-full border border-slate-300 rounded-xl p-3 text-sm"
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
                      className="w-full border border-slate-300 rounded-xl p-3 text-sm"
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
                      className="w-full border border-slate-300 rounded-xl p-3 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[44px] bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-semibold cursor-pointer"
                  >
                    Save Bot Messages
                  </button>
                </form>

                {/* Broadcast & Webhook Controls */}
                <div className="space-y-6">
                  <form
                    onSubmit={handleSendBroadcast}
                    className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-900 text-base">
                        Send Message via Bot
                      </h3>
                      <span
                        className={`text-xs font-semibold ${
                          botConfigured ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {botConfigured ? 'Bot Token Active' : 'Bot Token Missing'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setBroadcastTarget('all')}
                        className={`min-h-[40px] rounded-xl text-xs font-semibold border cursor-pointer ${
                          broadcastTarget === 'all'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        All Bot Users ({telegramUsers.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setBroadcastTarget('custom')}
                        className={`min-h-[40px] rounded-xl text-xs font-semibold border cursor-pointer ${
                          broadcastTarget === 'custom'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        Specific Chat / Channel
                      </button>
                    </div>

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
                          className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 py-2 text-sm"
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
                        className="w-full border border-slate-300 rounded-xl p-3 text-sm"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={broadcastIncludeBtn}
                        onChange={(e) => setBroadcastIncludeBtn(e.target.checked)}
                      />
                      <span>Attach "{botConfig.openAppButtonText}" Web App button</span>
                    </label>

                    <button
                      type="submit"
                      className="w-full min-h-[44px] bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>Send Bot Message</span>
                    </button>
                  </form>

                  {/* Webhook Setup */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3">
                    <h3 className="font-bold text-slate-900 text-base">
                      Telegram Bot Webhook Setup
                    </h3>
                    <p className="text-xs text-slate-500">
                      Connect your bot webhook so `/start` opens this Web App directly inside Telegram. Set <span className="font-mono">TELEGRAM_BOT_TOKEN</span> in Secrets first.
                    </p>
                    <input
                      type="url"
                      value={webhookBaseUrl}
                      onChange={(e) => setWebhookBaseUrl(e.target.value)}
                      placeholder="https://your-app-url"
                      className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleSetWebhook}
                      className="w-full min-h-[42px] border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Register Webhook & Menu Button
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* WINNER ANNOUNCEMENT TAB */}
            {activeTab === 'announcement' && (
              <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 space-y-6 animate-fadeIn">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">
                    King & Queen Winner Announcement
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Select the final King & Queen winners to reveal on the app.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-slate-700">
                      Select King
                    </label>
                    <select
                      value={selectedKingId}
                      onChange={(e) => setSelectedKingId(e.target.value)}
                      className="w-full min-h-[44px] border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                    >
                      <option value="">-- Choose King --</option>
                      {candidates
                        .filter((c) => c.gender === 'Male')
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            #{c.candidateNumber} {c.name} ({c.major})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-slate-700">
                      Select Queen
                    </label>
                    <select
                      value={selectedQueenId}
                      onChange={(e) => setSelectedQueenId(e.target.value)}
                      className="w-full min-h-[44px] border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                    >
                      <option value="">-- Choose Queen --</option>
                      {candidates
                        .filter((c) => c.gender === 'Female')
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            #{c.candidateNumber} {c.name} ({c.major})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-100">
                  {!winnerConfig.isAnnounced ? (
                    <button
                      type="button"
                      onClick={() => handleSaveWinners(true)}
                      className="flex-1 min-h-[48px] bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-semibold cursor-pointer"
                    >
                      Announce Winners & Reveal Page
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSaveWinners(false)}
                      className="flex-1 min-h-[48px] border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-xl text-sm font-semibold cursor-pointer"
                    >
                      Hide Winner Reveal & Re-open Voting
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* SETTINGS TAB */}
            {activeTab === 'settings' && (
              <div className="max-w-2xl mx-auto space-y-6 animate-fadeIn">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <h3 className="font-bold text-slate-900 text-base">
                    Voting Schedule & Lock
                  </h3>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="datetime-local"
                      value={editingEventTime}
                      onChange={(e) => setEditingEventTime(e.target.value)}
                      className="flex-1 min-h-[44px] border border-slate-300 rounded-xl px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        editingEventTime &&
                        handleUpdateTiming(new Date(editingEventTime).toISOString())
                      }
                      className="min-h-[44px] px-5 bg-slate-900 text-white rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Save Time
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleUpdateTiming(new Date().toISOString())}
                      className="min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Unlock & Start Now
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateTiming(
                          new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
                        )
                      }
                      className="min-h-[44px] bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Lock Voting
                    </button>
                  </div>
                </div>

                <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-red-900 text-base">Reset All Votes</h3>
                    <p className="text-xs text-red-700 mt-1">
                      Clears all vote tallies, student voted flags, and Telegram voter locks.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetVotes}
                    className="min-h-[44px] px-5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Reset Votes
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Edit Candidate Modal */}
      {editingCandidate && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditCandidate}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-lg">Edit Candidate</h3>
              <button
                type="button"
                onClick={() => setEditingCandidate(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  No.
                </label>
                <input
                  type="number"
                  required
                  value={editingCandidate.candidateNumber}
                  onChange={(e) =>
                    setEditingCandidate({
                      ...editingCandidate,
                      candidateNumber: parseInt(e.target.value, 10) || 0,
                    })
                  }
                  className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 text-sm"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  required
                  value={editingCandidate.name}
                  onChange={(e) =>
                    setEditingCandidate({ ...editingCandidate, name: e.target.value })
                  }
                  className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Category
                </label>
                <select
                  value={editingCandidate.gender}
                  onChange={(e) =>
                    setEditingCandidate({
                      ...editingCandidate,
                      gender: e.target.value as 'Male' | 'Female',
                    })
                  }
                  className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 text-sm bg-white"
                >
                  <option value="Male">King (Male)</option>
                  <option value="Female">Queen (Female)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Major
                </label>
                <select
                  value={editingCandidate.major}
                  onChange={(e) =>
                    setEditingCandidate({ ...editingCandidate, major: e.target.value })
                  }
                  className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 text-sm bg-white"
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
                Replace Photo (Optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setEditCandImageFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingCandidate(null)}
                className="flex-1 min-h-[44px] border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] bg-slate-900 text-white rounded-xl text-sm font-semibold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Student Modal */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditStudent}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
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
                className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 text-sm"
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
                  className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 text-sm bg-white"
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
                  className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 text-sm bg-white"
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
                className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3 text-sm"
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
                className="flex-1 min-h-[44px] border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] bg-slate-900 text-white rounded-xl text-sm font-semibold cursor-pointer"
              >
                Save Student
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
