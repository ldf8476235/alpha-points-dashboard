import React, { useState, useEffect, useMemo } from 'react';
import { TrendingUp, Gift, AlertCircle, CheckCircle2, Plus, ArrowLeft, Save, Settings, Sun, Moon, ChevronDown, RefreshCw, Clock } from 'lucide-react';
import { Label, Input, Button, Modal } from './components/ui';
import { submitReport, fetchDashboardData, saveDefaultSource, fetchDefaultSources, fetchAirdropList, fetchAirdropsData } from './services/api';
import { SubmitPayload, UserData, DailyReport, AirdropItem } from './types';

// Helper to format date as MM/DD
const formatDate = (date: Date) => {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${m}/${d}`;
};

// Helper to format date as yyyy-mm-dd
const formatYmd = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
// Helper to format date as X月X日
const formatDateCn = (date: Date) => {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return `${m}月${d}日`;
};

const formatRelativeDate = (dateStr: string) => {
  if (!dateStr) return '--';
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const diffTime = target.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 1) return '明天';
  if (diffDays === 2) return '后天';

  return formatDate(target);
};

const WEEKDAYS_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

interface DateColumn {
  label: string;
  type: 'forecast' | 'history';
  fullDate: Date;
}

// Generate date columns (Past 15 days only)
const generateDateColumns = (): DateColumn[] => {
  const columns: DateColumn[] = [];
  const today = new Date();

  // Forecast column removed as per request (12/06 delete)

  // Past 15 days (History)
  for (let i = 1; i <= 15; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    columns.push({ label: formatDate(d), type: 'history', fullDate: d });
  }
  return columns;
};

const AVATARS = [
  '🦁', '🐯', '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼',
  '🐨', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🐤', '🐣',
  '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🪲',
  '🐞', '🦋', '🐌', '🐢', '🐍', '🦎', '🦖', '🦕', '🐙', '🦑',
  '🦀', '🐡', '🐠', '🐟', '🐬', '🐳', '🦈', '🐊', '🦭', '🐪'
];

// Special avatar mapping
const SPECIAL_AVATARS: Record<string, string> = {
  "晕猪": "🐷",
  "刘宁": "🐼",
  "陈泽天": "🐯",
  "吴桂英": "🦄",
  "小鱼": "🐟",
  "鱼头": "🐠",
  "月饼": "🥮",
  "黄冰冰": "🧊"
};

// --- Edit User View Component ---
interface EditUserViewProps {
  user: UserData;
  onBack: () => void;
  // onSave now receives the full map of daily points
  onSave: (dailyPoints: Record<string, string>) => Promise<boolean>;
  historyDates: string[]; // Labels like "12/04"
  defaultSources: Record<string, number>;
  onDefaultSourceUpdate: (username: string, defaultSource: number) => void;
}

const EditUserView: React.FC<EditUserViewProps> = ({ user, onBack, onSave, historyDates, defaultSources, onDefaultSourceUpdate }) => {
  const [targetDaily, setTargetDaily] = useState<string>('17');
  const [dailyPoints, setDailyPoints] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [editStatus, setEditStatus] = useState<{ type: 'success' | 'error' | null, text: string }>({ type: null, text: '' });
  const [isClaiming, setIsClaiming] = useState(false);
  const [claimStatus, setClaimStatus] = useState<{ type: 'success' | 'error' | null, text: string }>({ type: null, text: '' });

  // Initialize with user history
  useEffect(() => {
    const initialPoints: Record<string, string> = {};
    historyDates.forEach(date => {
      // Default to 17 if no history, or use existing value
      const val = user.historyMap?.[date];
      initialPoints[date] = val !== undefined ? String(val) : '17';
    });
    setDailyPoints(initialPoints);
  }, [user, historyDates]);

  useEffect(() => {
    const ds = defaultSources[user.username];
    if (ds !== undefined) {
      setTargetDaily(String(ds));
    } else if (user.defaultSource !== undefined) {
      setTargetDaily(String(user.defaultSource));
    } else {
      setTargetDaily('17');
    }
  }, [user, defaultSources]);

  // Calculate current total based on inputs
  const currentTotal = useMemo(() => {
    let sum = 0;
    Object.values(dailyPoints).forEach(v => {
      const n = parseFloat(v);
      if (!isNaN(n)) sum += n;
    });
    return Math.round(sum * 100) / 100;
  }, [dailyPoints]);

  const handleSave = async () => {
    setIsSaving(true);
    setEditStatus({ type: null, text: '' });
    const defaultSource = parseFloat(targetDaily);
    let defaultSaved = false;
    let pointsSaved = false;

    try {
      if (!isNaN(defaultSource)) {
        const res = await saveDefaultSource({
          username: user.username,
          defaultSource
        });
        if (!res || res.code !== 200) {
          throw new Error(res?.msg || '保存预期日得分失败');
        }
        onDefaultSourceUpdate(user.username, defaultSource);
        defaultSaved = true;
      }

      // Pass the dailyPoints map directly to parent
      pointsSaved = await onSave(dailyPoints);
      setEditStatus({ type: 'success', text: '保存成功' });
    } catch (error) {
      console.error("Failed to save default source or daily points", error);
      const message = error instanceof Error && error.message ? error.message : '保存失败，请重试';
      setEditStatus({ type: 'error', text: message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAirdropClaim = async () => {
    setIsClaiming(true);
    setClaimStatus({ type: null, text: '' });
    const todayLabel = formatDate(new Date());
    const payload: SubmitPayload = {
      username: user.username,
      airdrop: 1,
      balance: 0,
      reportDate: todayLabel.replace('/', '-')
    };
    try {
      const res = await submitReport(payload);
      if (res.code !== 200) {
        throw new Error(res.msg || '空投领取上报失败');
      }
      setClaimStatus({ type: 'success', text: `已上报 ${todayLabel} 空投领取` });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '空投领取上报失败';
      setClaimStatus({ type: 'error', text: msg });
    } finally {
      setIsClaiming(false);
    }
  };

  // Dates are already generated Newest -> Oldest in historyDates.
  const datesToRender = historyDates;

  return (
    <div className="animate-in fade-in slide-in-from-right-4 duration-300">
      {/* Header */}
      <div className="mb-6 flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-surface border border-base shadow-strong flex items-center justify-center">
          <RefreshCw className="w-6 h-6 text-accent" />
        </div>
        <div className="flex flex-col">
          <h2 className="text-2xl font-extrabold tracking-tight" style={{ color: '#F1BA3F' }}>空投领取汇报</h2>
          <span className="text-sm font-mono text-accent tracking-widest">User Data Update</span>
        </div>
      </div>

      {/* Back & Summary */}
      <div className="flex items-center justify-between mb-8">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-muted hover:text-primary transition-colors group"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span className="text-lg">Back to Matrix</span>
        </button>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-2xl font-bold text-primary">{user.username}</div>
            <div className="text-accent font-mono font-bold">当前总分: {currentTotal}</div>
          </div>
          <div className="w-12 h-12 rounded-full bg-accent text-inverse flex items-center justify-center text-3xl border-4 border-base shadow-lg">
            {user.avatar}
          </div>
        </div>
      </div>

      {/* Main Edit Area */}
      <div className="bg-surface border border-base rounded-xl p-8 shadow-2xl space-y-8 transition-colors duration-300">

        {/* Airdrop claim */}
        <div className="space-y-2">
          <div>
            <h3 className="text-lg font-semibold text-muted">1.今日空投领取</h3>
            <p className="text-xs text-muted">日期：{formatDateCn(new Date())}</p>
          </div>
          <div className="flex items-center justify-between bg-soft border border-base rounded-lg p-4">
            <div className="flex-1">
              {claimStatus.text && (
                <span className={`text-sm ${claimStatus.type === 'success' ? 'text-green-500' : 'text-red-500'}`}>
                  {claimStatus.text}
                </span>
              )}
            </div>
            <Button
              variant="primary"
              onClick={handleAirdropClaim}
              disabled={isClaiming}
              className="px-4 py-2"
            >
              {isClaiming ? '上报中...' : '已领取空投'}
            </Button>
          </div>
        </div>

        {/* Top Controls Row */}
        <div className="flex flex-col md:flex-row gap-8 justify-between items-start md:items-end border-b border-base pb-8">
          {/* Target Daily Section */}
          <div className="w-full md:w-auto space-y-3">
            <div className="flex items-center gap-3">
              <Label htmlFor="targetDaily" className="text-lg">2. 明日预估总分 (Target Daily)</Label>
              <span className="px-2 py-0.5 rounded text-[10px] bg-accent-soft text-accent border border-accent-soft">
                规则计算器 (Rules)
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Input
                id="targetDaily"
                value={targetDaily}
                onChange={(e) => setTargetDaily(e.target.value)}
                className="w-32 font-mono text-xl text-center font-bold"
              />
            </div>
            <p className="text-xs text-muted">推演假设：未来 15 天每天都获得此分数 (若无空投扣减)。</p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Button variant="secondary" onClick={onBack} className="flex-1 md:flex-none">
              <Settings className="w-4 h-4" />
              返回
            </Button>
            <Button onClick={handleSave} disabled={isSaving} className="flex-1 md:flex-none px-8">
              <Save className="w-4 h-4" />
              {isSaving ? '保存中...' : '保存'}
            </Button>
          </div>
        </div>

        {editStatus.text && (
          <div className={`p-3 rounded-lg text-sm flex items-center gap-2 ${editStatus.type === 'success' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
            {editStatus.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {editStatus.text}
          </div>
        )}

        {/* History List */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-muted">3. 修正过去 15 天每日积分</h3>

          <div className="flex flex-col gap-3">
            {datesToRender.map((date) => (
              <div key={date} className="group flex items-center gap-4 bg-soft p-3 rounded-lg border border-transparent hover:border-base transition-colors max-w-xl">
                <div className="text-sm text-muted font-mono group-hover:text-accent transition-colors w-24 text-center">{date}</div>
                <input
                  type="number"
                  step="1"
                  value={dailyPoints[date] || ''}
                  onChange={(e) => setDailyPoints(prev => ({ ...prev, [date]: e.target.value }))}
                  className="flex-1 bg-input border border-transparent focus:border-accent text-primary rounded px-4 py-2 text-center font-bold font-mono focus:outline-none transition-all"
                />
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'dark';
    const stored = localStorage.getItem('alpha_theme');
    if (stored === 'light' || stored === 'dark') return stored;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  });
  const [avatarAssignments, setAvatarAssignments] = useState<Record<string, string>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const stored = localStorage.getItem('alpha_avatar_map');
      return stored ? JSON.parse(stored) : {};
    } catch (e) {
      console.warn('Failed to parse avatar map', e);
      return {};
    }
  });

  // State for form
  const [username, setUsername] = useState<string>('');
  const [dailyPoints, setDailyPoints] = useState<Record<string, string>>({});

  // App logic state
  const [loading, setLoading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | null, text: string }>({ type: null, text: '' });

  // Table Data
  const [tableData, setTableData] = useState<UserData[]>([]);
  const [scoreSortDirection, setScoreSortDirection] = useState<'asc' | 'desc'>('desc');
  const [showHistoryColumns, setShowHistoryColumns] = useState(true);
  const [defaultSourceMap, setDefaultSourceMap] = useState<Record<string, number>>({});
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [airdropClaimedUsers, setAirdropClaimedUsers] = useState<string[]>([]);
  const [bulkAirdropStatus, setBulkAirdropStatus] = useState<{ type: 'success' | 'error' | null, text: string }>({ type: null, text: '' });
  const [isBulkAirdroping, setIsBulkAirdroping] = useState(false);
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [searchTerm, setSearchTerm] = useState('');
  const defaultSourceRef = React.useRef<Record<string, number>>({});
  const headerSelectRef = React.useRef<HTMLInputElement>(null);

  // New state for External Airdrops
  const [todayAirdrops, setTodayAirdrops] = useState<AirdropItem[]>([]);
  const [previewAirdrops, setPreviewAirdrops] = useState<AirdropItem[]>([]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.classList.remove('theme-light', 'theme-dark');
    document.body.classList.add(`theme-${theme}`);
    localStorage.setItem('alpha_theme', theme);
  }, [theme]);

  // Refresh current time every 30s
  useEffect(() => {
    const id = setInterval(() => setCurrentTime(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('alpha_avatar_map', JSON.stringify(avatarAssignments));
    } catch (e) {
      console.warn('Failed to persist avatar map', e);
    }
  }, [avatarAssignments]);

  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  const dateColumns = useMemo(() => generateDateColumns(), []);

  const claimedAirdropSet = useMemo(() => new Set(airdropClaimedUsers), [airdropClaimedUsers]);

  const annotatedTableData = useMemo(
    () => tableData.map(u => claimedAirdropSet.has(u.username) ? { ...u, airdrop: 1 } : u),
    [tableData, claimedAirdropSet]
  );

  const filteredTableData = useMemo(() => {
    const raw = searchTerm.trim().toLowerCase();
    if (!raw) return annotatedTableData;

    const terms = raw
      .split(/[,，\s]+/)
      .map(t => t.trim())
      .filter(Boolean);

    if (terms.length === 0) return annotatedTableData;

    return annotatedTableData.filter(u => {
      const name = u.username.toLowerCase();
      return terms.some(term => name.includes(term));
    });
  }, [annotatedTableData, searchTerm]);

  const sortedTableData = useMemo(() => {
    const data = [...filteredTableData];
    data.sort((a, b) => {
      const aVal = a.source ?? 0;
      const bVal = b.source ?? 0;
      return scoreSortDirection === 'asc' ? aVal - bVal : bVal - aVal;
    });
    return data;
  }, [filteredTableData, scoreSortDirection]);

  const allSelected = useMemo(() => {
    if (sortedTableData.length === 0) return false;
    return sortedTableData.every(u => selectedUsers.has(u.username));
  }, [sortedTableData, selectedUsers]);

  const toggleSelectAll = () => {
    setSelectedUsers(prev => {
      if (allSelected) return new Set();
      const next = new Set(prev);
      sortedTableData.forEach(u => next.add(u.username));
      return next;
    });
  };

  const visibleDateColumns = useMemo(
    () => (showHistoryColumns ? dateColumns : []),
    [showHistoryColumns, dateColumns]
  );

  const stickyLayout = useMemo(() => {
    const base = showHistoryColumns
      ? { select: 64, rank: 64, name: 130, daily: 130, forecast: 120 }
      : { select: 64, rank: 50, name: 50, daily: 50, forecast: 50 };
    return {
      rank: { width: base.rank, left: 0 },
      select: { width: base.select, left: base.rank },
      name: { width: base.name, left: base.rank + base.select },
      daily: { width: base.daily, left: base.rank + base.select + base.name },
      forecast: { width: base.forecast, left: base.rank + base.select + base.name + base.daily },
    };
  }, [showHistoryColumns]);
  const isCompact = !showHistoryColumns;

  // Filter only history dates for the form
  const historyDates = useMemo(() =>
    dateColumns.filter(c => c.type === 'history').map(c => c.label),
    [dateColumns]);

  // Load Data function
  const loadDashboardData = async () => {
    try {
      const res = await fetchDashboardData();
      if (res.code === 200 && res.data) {
        const processed = processApiData(res.data);
        setTableData(processed);
      }
    } catch (e) {
      console.error("Failed to load dashboard data", e);
    }
  };

  const loadDefaultSources = async () => {
    const list = await fetchDefaultSources();
    const map: Record<string, number> = {};
    list.forEach(item => {
      if (item.username) {
        map[item.username] = item.defaultSource;
      }
    });
    defaultSourceRef.current = map;
    setDefaultSourceMap(map);
  };

  const formatAirdropField = (value: string | number | null | undefined) => {
    if (value === null || value === undefined) return '--';
    if (typeof value === 'string') {
      return value.trim() === '' ? '--' : value;
    }
    return value;
  };

  const projectColumnClass = "w-[110px] max-w-[110px] whitespace-nowrap";

  const loadAirdropList = async () => {
    try {
      const list = await fetchAirdropList();
      setAirdropClaimedUsers(Array.from(new Set(list)));
    } catch (e) {
      console.error("Failed to load airdrop list", e);
    }
  };

  const loadExternalAirdrops = async () => {
    try {
      const data = await fetchAirdropsData();
      const list = data?.airdrops || [];
      if (!Array.isArray(list)) return;

      const todayStr = formatYmd(new Date());
      const todayList: AirdropItem[] = [];
      const previewList: AirdropItem[] = [];

      list.forEach((item: AirdropItem) => {
        // Simple logic: if item.data === todayStr -> today, else -> preview
        // Note: item.data is the date string yyyy-mm-dd
        if (item.date === todayStr) {
          // if (item.token != '') {
          todayList.push(item);
          // }
        } else {
          if (item.date > todayStr) {
            previewList.push(item);
          }
        }
      });
      // console.log(todayList);

      setTodayAirdrops(todayList);
      setPreviewAirdrops(previewList);

    } catch (e) {
      console.error("Failed to load external airdrops", e);
    }
  };

  // Process API data: Convert Date-based array to User-based array
  const processApiData = (apiData: DailyReport[]): UserData[] => {
    const reservedAvatars = new Set<string>(Object.values(SPECIAL_AVATARS));
    const usedAvatars = new Set<string>(reservedAvatars);
    const newAssignments: Record<string, string> = { ...avatarAssignments };

    const getAvatarForUser = (username: string): string => {
      const special = SPECIAL_AVATARS[username];
      if (special) {
        usedAvatars.add(special);
        newAssignments[username] = special;
        return special;
      }

      const existing = newAssignments[username];
      if (existing && !usedAvatars.has(existing)) {
        usedAvatars.add(existing);
        return existing;
      }

      const available = AVATARS.find(av => !usedAvatars.has(av));
      const chosen = available || AVATARS[(username.charCodeAt(0) + username.length) % AVATARS.length];

      newAssignments[username] = chosen;
      usedAvatars.add(chosen);
      return chosen;
    };

    const userMap: Record<string, UserData> = {};

    apiData.forEach(day => {
      // API date format is "MM-DD", convert to "MM/DD" to match columns
      const dateStr = day.reportDate.replace('-', '/');

      day.userInfo.forEach(u => {
        if (!userMap[u.user]) {
          userMap[u.user] = {
            username: u.user,
            source: 0,
            balance: 0,
            airdrop: 0, // Default 0
            historyMap: {},
            // Use special avatar if defined, otherwise random
            avatar: getAvatarForUser(u.user),
            defaultSource: defaultSourceRef.current[u.user] ?? 17
          };
        }

        // Record daily points
        if (userMap[u.user].historyMap) {
          userMap[u.user].historyMap![dateStr] = u.source;
        }

        // Accumulate total source
        userMap[u.user].source += u.source;
      });
    });

    // Convert map to array, sort by source desc, and assign rank
    const processed = Object.values(userMap)
      .map(u => ({
        ...u,
        source: Math.round(u.source * 100) / 100 // Round to 2 decimals
      }))
      .sort((a, b) => b.source - a.source)
      .map((u, i) => ({ ...u, rank: i + 1 }));

    if (JSON.stringify(newAssignments) !== JSON.stringify(avatarAssignments)) {
      setAvatarAssignments(newAssignments);
    }

    return processed;
  };

  // Initial Data Load
  useEffect(() => {
    loadDefaultSources();
    loadDashboardData();
    loadAirdropList();
    loadExternalAirdrops();

    // Check local storage for username
    const storedUsername = localStorage.getItem('alpha_username');
    if (storedUsername) {
      setUsername(storedUsername);
    }
  }, []);

  // Initialize dailyPoints with '17' default
  useEffect(() => {
    setDailyPoints(prev => {
      if (Object.keys(prev).length > 0) return prev;

      const defaults: Record<string, string> = {};
      historyDates.forEach(d => defaults[d] = '17');
      return defaults;
    });
  }, [historyDates]);

  // Sync header checkbox indeterminate state
  useEffect(() => {
    if (headerSelectRef.current) {
      headerSelectRef.current.indeterminate = selectedUsers.size > 0 && !allSelected;
    }
  }, [selectedUsers, allSelected]);

  const currentTimeDisplay = useMemo(() => {
    const y = currentTime.getFullYear();
    const m = currentTime.getMonth() + 1;
    const d = currentTime.getDate();
    const hh = String(currentTime.getHours()).padStart(2, '0');
    const mm = String(currentTime.getMinutes()).padStart(2, '0');
    const weekday = WEEKDAYS_CN[currentTime.getDay()];
    return `${y}年${m}月${String(d).padStart(2, '0')}日${weekday} ${hh}:${mm}`;
  }, [currentTime]);

  // Calculate total from inputs
  const { total } = useMemo(() => {
    let sum = 0;

    Object.entries(dailyPoints).forEach(([dateLabel, valStr]) => {
      const val = parseFloat(valStr as string);
      if (!isNaN(val)) {
        sum += val;
      }
    });

    return { total: Math.round(sum * 100) / 100 };
  }, [dailyPoints]);

  const handlePointChange = (dateLabel: string, value: string) => {
    setDailyPoints(prev => ({
      ...prev,
      [dateLabel]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setStatusMessage({ type: 'error', text: '请输入账户名称' });
      return;
    }
    if (total <= 0) {
      setStatusMessage({ type: 'error', text: '请填写有效的积分数据' });
      return;
    }

    setLoading(true);
    setStatusMessage({ type: null, text: '' });
    const trimmedName = username.trim();
    localStorage.setItem('alpha_username', trimmedName);

    // Submit each day's score individually with its date
    const submitPromises = Object.entries(dailyPoints).map(([dateLabel, valStr]) => {
      const val = parseFloat(valStr);
      if (isNaN(val)) return Promise.resolve();

      const payload: SubmitPayload = {
        username: trimmedName,
        source: val,
        balance: 0,
        airdrop: 0,
        reportDate: dateLabel.replace('/', '-')
      };

      return submitReport(payload);
    });

    try {
      await Promise.all(submitPromises);
      setStatusMessage({ type: 'success', text: `提交成功!` });

      // Refresh data after submission
      await loadDashboardData();

      setTimeout(() => {
        setIsModalOpen(false);
        setStatusMessage({ type: null, text: '' });
      }, 1000);

    } catch (error) {
      setStatusMessage({ type: 'error', text: '提交失败，请重试' });
    } finally {
      setLoading(false);
    }
  };

  const handleBulkAirdrop = async () => {
    if (selectedUsers.size === 0) return;
    setIsBulkAirdroping(true);
    setBulkAirdropStatus({ type: null, text: '' });
    const todayLabel = formatDate(new Date()).replace('/', '-');
    const payloads = Array.from(selectedUsers).map(username =>
      submitReport({
        username,
        balance: 0,
        airdrop: 1,
        reportDate: todayLabel
      })
    );

    try {
      const results = await Promise.all(payloads);
      const failed = results.filter(r => !r || r.code !== 200);
      if (failed.length > 0) {
        throw new Error('部分上报失败');
      }
      setBulkAirdropStatus({ type: 'success', text: `已上报 ${selectedUsers.size} 个空投` });
      setSelectedUsers(new Set());
      await loadAirdropList();
    } catch (e) {
      const msg = e instanceof Error && e.message ? e.message : '上报失败';
      setBulkAirdropStatus({ type: 'error', text: msg });
    } finally {
      setIsBulkAirdroping(false);
    }
  };

  // Logic to save edited daily points
  const handleEditSave = async (pointsMap: Record<string, string>) => {
    if (!selectedUser) throw new Error('未选择用户');

    const submitPromises = Object.entries(pointsMap).map(([dateLabel, valStr]) => {
      const val = parseFloat(valStr);
      if (isNaN(val)) return Promise.resolve(undefined);

      const reportDate = dateLabel.replace('/', '-');

      const payload: SubmitPayload = {
        username: selectedUser.username,
        source: val,
        balance: 0,
        airdrop: selectedUser.airdrop || 0,
        reportDate
      };

      return submitReport(payload);
    });

    try {
      const results = await Promise.all(submitPromises);
      const failed = results.filter(res => res && res.code !== 200);
      if (failed.length > 0) {
        throw new Error('每日积分保存失败');
      }
      try {
        await loadDashboardData();
      } catch (refreshErr) {
        console.warn('刷新数据失败，但保存已完成', refreshErr);
      }
      setSelectedUser(null);
      return true;
    } catch (error) {
      console.error("Failed to save edit", error);
      throw error;
    }
  };

  return (
    <div className="min-h-screen bg-page text-primary font-sans transition-colors duration-300">

      {/* Top Navigation Bar */}
      <nav className="border-b border-base bg-nav px-6 py-4 sticky top-0 z-40 transition-colors duration-300">
        <div className="max-w-[1920px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* <div className="bg-[#FCD535] p-1.5 rounded text-[#1e2329] font-bold text-xl leading-none">
              B
            </div> */}
            <h1 className="text-xl font-bold tracking-tight text-primary">Alpha Points Dashboard</h1>
          </div>
          <div className="flex items-center gap-6">
            <div className="hidden md:flex text-sm text-muted font-mono">
              T+15 Trend Forecaster
            </div>
            <Button
              variant="outline"
              onClick={toggleTheme}
              className="h-10 px-3 text-sm"
              title={theme === 'light' ? '切换到深色模式' : '切换到明亮模式'}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              <span>{theme === 'light' ? '暗色' : '明亮'}</span>
            </Button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="p-6 max-w-[1920px] mx-auto">
        {selectedUser ? (
          /* --- EDIT VIEW --- */
          <EditUserView
            user={selectedUser}
            onBack={() => setSelectedUser(null)}
            onSave={handleEditSave}
            historyDates={historyDates}
            defaultSources={defaultSourceMap}
            onDefaultSourceUpdate={(username, defaultSource) => {
              defaultSourceRef.current = { ...defaultSourceRef.current, [username]: defaultSource };
              setDefaultSourceMap(prev => ({ ...prev, [username]: defaultSource }));
            }}
          />
        ) : (
          /* --- DASHBOARD VIEW --- */
          <div className="animate-in fade-in slide-in-from-left-4 duration-300">
            {/* Current time card */}
            <div className="mb-6">
              <div className="relative overflow-hidden rounded-xl border border-base bg-surface shadow-lg p-4 md:p-5 flex items-center gap-4">
                <div className="relative flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-contrast border border-base shadow-inner flex items-center justify-center">
                    <Clock className="w-6 h-6 text-accent" />
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-[0.18em] font-semibold text-muted">Current Time</div>
                    <div className="text-[17px] font-extrabold text-primary leading-tight whitespace-nowrap">
                      {currentTimeDisplay}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* New Tables: Today's Airdrop & Airdrop Preview */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {/* Table 1: Today's Airdrop */}
              <div className="bg-surface border border-base rounded-xl p-5 shadow-lg flex flex-col items-start relative overflow-hidden group hover:border-accent/30 transition-colors duration-300">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 rounded-lg bg-soft text-accent">
                    <Gift className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-primary">今日空投</h3>
                </div>
                <div className="w-full overflow-x-auto">
                  <table className="w-full text-sm text-left table-fixed">
                    <thead>
                      <tr className="text-muted border-b border-base text-xs font-mono uppercase tracking-wider">
                        <th className={`pb-3 text-sm font-medium ${projectColumnClass}`}>项目</th>
                        <th className="pb-3 text-sm font-medium text-center">积分</th>
                        <th className="pb-3 text-sm font-medium text-center">数量</th>
                        <th className="pb-3 text-sm font-medium text-center">时间</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-base/50">
                      {todayAirdrops.length > 0 ? (
                        todayAirdrops.map((item, idx) => (
                          <tr key={idx} className="hover:bg-soft/50 transition-colors">
                            <td className={`py-3 text-sm pl-1 font-bold text-primary ${projectColumnClass} truncate`}>{formatAirdropField(item.token)}</td>
                            <td className="py-3 text-sm text-center text-accent font-mono">{formatAirdropField(item.points)}</td>
                            <td className="py-3 text-sm text-center text-muted font-mono">{formatAirdropField(item.amount)}</td>
                            <td className="py-3 text-sm text-center text-muted">{formatAirdropField(item.time)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="text-center text-muted py-8 text-xs">
                            暂无今日空投数据
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Table 2: Airdrop Preview */}
              <div className="bg-surface border border-base rounded-xl p-5 shadow-lg flex flex-col items-start relative overflow-hidden group hover:border-primary/30 transition-colors duration-300">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 rounded-lg bg-soft text-primary">
                    <Clock className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-primary">空投预告</h3>
                </div>
                <div className="w-full overflow-x-auto">
                  <table className="w-full text-sm text-left table-fixed">
                    <thead>
                      <tr className="text-muted border-b border-base text-xs font-mono uppercase tracking-wider">
                        <th className={`pb-3 text-sm font-medium ${projectColumnClass}`}>项目</th>
                        <th className="pb-3 text-sm font-medium text-center">积分</th>
                        <th className="pb-3 text-sm font-medium text-center">数量</th>
                        <th className="pb-3 text-sm font-medium text-center">时间</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-base/50">
                      {previewAirdrops.length > 0 ? (
                        previewAirdrops.map((item, idx) => (
                          <tr key={idx} className="hover:bg-soft/50 transition-colors">
                            <td className={`py-3 pl-1 font-bold text-sm text-primary ${projectColumnClass} truncate`}>{item.token}</td>
                            <td className="py-3 text-center text-sm text-accent font-mono">{formatAirdropField(item.points)}</td>
                            <td className="py-3 text-center text-sm text-muted font-mono">{formatAirdropField(item.amount)}</td>
                            <td className="py-3 text-center text-sm text-muted">{formatRelativeDate(item.date)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="text-center text-muted py-8 text-xs">
                            暂无预告数据
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Header Section with enhanced styling */}
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-6">
              <div className="flex items-center gap-5">
                <div className="relative group">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-[#FCD535] to-[#f0b90b] rounded-xl blur opacity-20 group-hover:opacity-40 transition duration-500"></div>
                  <div className="relative p-3 bg-surface border border-base rounded-xl shadow-inner transition-colors duration-300">
                    <TrendingUp className="w-8 h-8 text-accent" />
                  </div>
                </div>
                <div>
                  <h2 className="text-3xl font-extrabold text-primary tracking-tight leading-tight">
                    积分滚动预测
                  </h2>
                  <div className="flex items-center gap-3 text-sm mt-1.5">
                    <span className="font-mono font-bold text-accent tracking-wider text-xs uppercase"> Integral Rolling Prediction</span>
                    {/* <span className="w-px h-3" style={{ backgroundColor: 'var(--border-strong)' }}></span> */}
                    {/* <span className="text-muted">T+15 滚动预测模型</span> */}
                  </div>
                </div>
              </div>

              <Button
                onClick={() => setIsModalOpen(true)}
                className="h-12 px-6 shadow-[0_0_20px_-5px_rgba(252,213,53,0.3)] hover:shadow-[0_0_25px_-5px_rgba(252,213,53,0.5)] transition-all active:scale-95"
              >
                <Plus className="w-5 h-5" />
                <span className="tGlobalext-base font-bold">添加账户</span>
              </Button>
            </div>

            {/* Sub-header / Description text update */}
            <div className="mb-4 flex items-center gap-3 flex-wrap">
              <p className="text-muted text-sm">今日总积分｜明日预测｜15天历史积分</p>
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="按姓名搜索（可用逗号分隔，如晕猪,小鱼,刘宁）"
                className="h-9 w-48 text-sm bg-surface border-base focus:border-accent"
              />
              <Button
                variant="outline"
                className="h-9 px-3 text-sm"
                onClick={() => setShowHistoryColumns(prev => !prev)}
              >
                <ChevronDown className={`w-4 h-4 transition-transform ${showHistoryColumns ? 'rotate-180' : ''}`} />
                <span>{showHistoryColumns ? '收起历史' : '展开历史'}</span>
              </Button>
              <Button
                variant="primary"
                className="h-9 px-3 text-sm"
                onClick={handleBulkAirdrop}
                disabled={isBulkAirdroping || selectedUsers.size === 0}
              >
                <Gift className="w-4 h-4" />
                <span>已领空投</span>
              </Button>
              {bulkAirdropStatus.text && (
                <span className={`text-sm ${bulkAirdropStatus.type === 'success' ? 'text-green-500' : 'text-red-500'}`}>
                  {bulkAirdropStatus.text}
                </span>
              )}
            </div>

            {/* Claimed airdrop list */}
            <div className="mb-6 flex items-start gap-2 flex-wrap">
              <span className="text-sm font-semibold text-primary">今日已领空投：</span>
              {airdropClaimedUsers.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {airdropClaimedUsers.map(name => (
                    <span
                      key={name}
                      className="px-2.5 py-1 text-xs rounded-full bg-soft border border-base text-primary shadow-sm"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-sm text-muted">暂无数据</span>
              )}
            </div>

            {/* Dashboard Table */}
            <div className="bg-surface rounded-xl border border-base overflow-hidden shadow-2xl transition-colors duration-300">
              <div className="overflow-x-auto">
                <table
                  className="w-full text-sm border-collapse"
                  style={{
                    minWidth: showHistoryColumns ? 'max-content' : 'auto',
                    tableLayout: showHistoryColumns ? 'auto' : 'fixed'
                  }}
                >
                  <thead>
                    <tr className="bg-contrast text-muted transition-colors duration-300">
                      {/* Fixed Columns Headers */}
                      {/* Rank Column */}
                      <th
                        className={`bg-contrast ${isCompact ? 'p-1' : 'p-4'} text-center text-[15px] border-b border-r border-base border-opacity-40`}
                        style={{ width: `${stickyLayout.rank.width}px`, minWidth: `${stickyLayout.rank.width}px`, overflow: 'hidden' }}
                      >
                        序号
                      </th>

                      {/* Select Column */}
                      <th
                        className={`bg-contrast ${isCompact ? 'p-1' : 'p-4'} text-center text-[15px] border-b border-r border-base border-opacity-40`}
                        style={{ width: `${stickyLayout.select.width}px`, minWidth: `${stickyLayout.select.width}px`, overflow: 'hidden' }}
                      >
                        <input
                          ref={headerSelectRef}
                          type="checkbox"
                          checked={allSelected}
                          onChange={toggleSelectAll}
                          className="w-5 h-5 accent-accent cursor-pointer"
                          onClick={(e) => e.stopPropagation()}
                        />
                      </th>

                      {/* Name Column */}
                      <th
                        className={`sticky z-20 bg-contrast ${isCompact ? 'p-1' : 'p-4'} text-left text-[15px] min-w-0 border-b border-r border-base border-opacity-40`}
                        style={{ width: `${stickyLayout.name.width}px`, minWidth: `${stickyLayout.name.width}px`, left: 0, overflow: 'hidden' }}
                      >
                        账户名称
                      </th>

                      {/* Today Points (Daily) Column: Left 164, Width 100px */}
                      <th
                        className="bg-contrast p-4 text-center text-[15px] min-w-0 border-b border-r border-base border-opacity-40"
                        style={{ width: `${stickyLayout.daily.width}px` }}
                      >
                        <button
                          type="button"
                          onClick={() => setScoreSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')}
                          className="flex flex-col items-center w-full gap-1 text-primary bg-transparent hover:text-primary focus:outline-none"
                        >
                          <span className="flex items-center gap-1">
                            今日总积分
                            <span className="text-xs text-accent">{scoreSortDirection === 'asc' ? '↑' : '↓'}</span>
                          </span>
                          {/* <span className="text-[10px] opacity-60">Daily</span> */}
                        </button>
                      </th>

                      {/* Total Points (Source) Column: Left 264 (164+100), Width 120px */}
                      <th
                        className="bg-contrast p-4 text-center text-[15px] min-w-0 border-b border-base border-opacity-40"
                        style={{ width: `${stickyLayout.forecast.width}px` }}
                      >
                        <div className="flex flex-col text-center items-center">
                          <span>T+1 Forecast</span>
                          {/* <span className="text-xs opacity-60 text-[#FCD535]">T+1 Forecast</span> */}
                        </div>
                      </th>

                      {/* Dynamic Date Columns Headers */}
                      {visibleDateColumns.map((col, idx) => (
                        <th key={idx} className={`p-4 text-center text-[15px] min-w-[80px] border-b border-strong border-opacity-40 ${idx < 1 ? 'bg-contrast' : ''} ${idx === dateColumns.length - 1 ? 'pr-8' : ''}`}>
                          <div className="flex flex-col">
                            <span className="text-primary font-bold">{col.label}</span>
                            <span className="text-[10px] opacity-60 scale-90">{col.type === 'forecast' ? 'T+1' : ''}</span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base divide-opacity-40">
                    {sortedTableData.length === 0 ? (
                      <tr>
                        <td colSpan={visibleDateColumns.length + 5} className="p-8 text-center text-muted">
                          Loading data...
                        </td>
                      </tr>
                    ) : (
                      sortedTableData.map((row, idx) => {
                        const todayTotal = Math.round(((row.source ?? 0)) * 100) / 100;
                        const forecastDates = historyDates.slice(0, 14);
                        const defaultSource = defaultSourceMap[row.username] ?? row.defaultSource ?? 17;
                        const last14Sum = forecastDates.reduce((sum, label) => sum + (row.historyMap?.[label] ?? 0), 0);
                        const forecastBase = last14Sum + defaultSource;
                        const forecastAdjusted = claimedAirdropSet.has(row.username) ? forecastBase - 15 : forecastBase;
                        const tPlusOneForecast = Math.round(forecastAdjusted * 100) / 100;
                        const displayRank = idx + 1;

                        return (
                          <tr
                            key={idx}
                            onClick={() => setSelectedUser(row)}
                            className="hover:bg-hover transition-colors group text-center cursor-pointer"
                          >
                            {/* Fixed Columns Body */}
                            <td
                              className={`bg-surface group-hover:bg-hover ${isCompact ? 'p-1.5' : 'p-4'} text-muted text-[15px] border-r border-base`}
                              style={{ width: `${stickyLayout.rank.width}px`, minWidth: `${stickyLayout.rank.width}px`, overflow: 'hidden' }}
                            >
                              {displayRank}
                            </td>
                            <td
                              className={`bg-surface group-hover:bg-hover ${isCompact ? 'p-1.5' : 'p-4'} text-center border-r border-base`}
                              style={{ width: `${stickyLayout.select.width}px`, minWidth: `${stickyLayout.select.width}px`, overflow: 'hidden' }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={selectedUsers.has(row.username)}
                                onChange={() => {
                                  setSelectedUsers(prev => {
                                    const next = new Set(prev);
                                    if (next.has(row.username)) {
                                      next.delete(row.username);
                                    } else {
                                      next.add(row.username);
                                    }
                                    return next;
                                  });
                                }}
                                className="w-5 h-5 accent-accent"
                              />
                            </td>

                            <td
                              className={`sticky z-10 bg-surface group-hover:bg-hover ${isCompact ? 'px-1.5 py-1.5' : 'px-3 py-4'} text-[15px] text-primary border-r border-base text-left`}
                              style={{ width: `${stickyLayout.name.width}px`, minWidth: `${stickyLayout.name.width}px`, left: 0, overflow: 'hidden' }}
                            >
                              <div className={`flex items-center ${isCompact ? 'gap-1' : 'gap-3'} justify-start`}>
                                <div className={`${isCompact ? 'w-6 h-6 min-w-[1.5rem]' : 'w-8 h-8 min-w-[2rem]'} rounded-full flex items-center justify-center text-lg bg-avatar border border-base shadow-inner`}>
                                  {row.avatar || '🙂'}
                                </div>
                                <span className={`text-base font-bold tracking-tight truncate ${isCompact ? 'max-w-[24px] text-sm' : 'max-w-[50px]'}`}>
                                  {row.username}
                                </span>
                              </div>
                            </td>

                            {/* Today Points (Daily) summed from backend history */}
                            <td
                              className={`bg-surface group-hover:bg-hover ${isCompact ? 'p-1.5' : 'p-4'} text-center border-r border-base`}
                              style={{ width: `${stickyLayout.daily.width}px`, minWidth: `${stickyLayout.daily.width}px`, overflow: 'hidden' }}
                            >
                              <span className="text-accent text-[15px] font-bold block truncate">{todayTotal}</span>
                            </td>

                            {/* Total Points (Source) + Forecast T+1 */}
                            <td
                              className={`bg-surface group-hover:bg-hover ${isCompact ? 'p-1.5' : 'p-4'} text-center border-r border-base`}
                              style={{ width: `${stickyLayout.forecast.width}px`, minWidth: `${stickyLayout.forecast.width}px`, overflow: 'hidden' }}
                            >
                              <span className="text-primary text-[15px] block truncate">
                                {tPlusOneForecast}
                              </span>
                              {row.airdrop === 1 && <Gift className="w-3 h-3 text-accent inline-block ml-1 align-top" />}
                            </td>

                            {/* Dynamic Date Columns Body */}
                            {visibleDateColumns.map((col, colIdx) => {
                              let val = row.historyMap?.[col.label];

                              return (
                                <td key={colIdx} className={`p-4 text-center text-[15px] text-muted border-r border-base ${colIdx === visibleDateColumns.length - 1 ? 'pr-8' : ''}`}>
                                  {val !== undefined ? (
                                    <div className="flex flex-col items-center justify-center">
                                      <span className="text-primary">{val}</span>
                                      {val < 5 && (
                                        <span className="text-lg leading-none mt-1" title="已领取空投">🪂</span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="opacity-20">-</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Footer Legend */}
              <div className="p-4 bg-nav border-t border-base flex items-center gap-6 text-xs text-muted transition-colors duration-300">
                <div className="flex items-center gap-2">
                  {/* <TrendingUp className="w-4 h-4 text-green-500" /> */}
                  {/* <span>= 暴涨日 (Boom)</span> */}
                </div>
                {/* <div className="flex items-center gap-2">
                  <span className="font-mono">| 后 15 列为历史明细 (倒序: 近期 → 远期)</span>
                </div> */}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Add Account Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="添加账户"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="username">账户名称</Label>
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="输入姓名或昵称"
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center mb-2">
              <Label htmlFor="points">过去15天每天积分</Label>
              <div className="flex items-center gap-2">
                <span className="text-muted text-xs">当前总分:</span>
                <span className="text-accent font-mono font-bold text-lg">{total}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {historyDates.map((date) => (
                <div key={date} className="flex flex-col gap-1">
                  <label className="text-xs text-muted font-mono pl-1">{date}</label>
                  <input
                    type="number"
                    step="1"
                    className="w-full bg-input border border-transparent focus:border-accent text-primary rounded px-3 py-2 text-sm focus:outline-none transition-all placeholder-muted font-mono"
                    placeholder="17"
                    value={dailyPoints[date] || ''}
                    onChange={(e) => handlePointChange(date, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>

          {statusMessage.text && (
            <div className={`p-3 rounded-lg text-sm flex items-center gap-2 ${statusMessage.type === 'success' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
              }`}>
              {statusMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              {statusMessage.text}
            </div>
          )}

          <Button type="submit" disabled={loading} className="w-full py-3 text-base">
            {loading ? 'Submitting...' : '提交'}
          </Button>
        </form>
      </Modal>
    </div>
  );
};

export default App;
