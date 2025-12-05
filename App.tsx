import React, { useState, useEffect, useMemo } from 'react';
import { TrendingUp, Gift, AlertCircle, CheckCircle2, Plus, ArrowLeft, Save, Settings } from 'lucide-react';
import { Label, Input, Button, Modal } from './components/ui';
import { submitReport, fetchDashboardData } from './services/api';
import { SubmitPayload, UserData, DailyReport } from './types';

// Helper to format date as MM/DD
const formatDate = (date: Date) => {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${m}/${d}`;
};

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

const AVATARS = ['🦁', '🐼', '🐯', '🦄', '🐷', '🦊', '🐨', '🐰', '🐸', '🐵', '🐔', '🐧'];

// Special avatar mapping
const SPECIAL_AVATARS: Record<string, string> = {
  "晕猪": "🐷",
  "刘宁": "🐼",
  "陈泽天": "🐯",
  "吴桂英": "🦄"
};

const getRandomAvatar = () => AVATARS[Math.floor(Math.random() * AVATARS.length)];

// --- Edit User View Component ---
interface EditUserViewProps {
  user: UserData;
  onBack: () => void;
  // onSave now receives the full map of daily points
  onSave: (dailyPoints: Record<string, string>) => Promise<void>;
  historyDates: string[]; // Labels like "12/04"
}

const EditUserView: React.FC<EditUserViewProps> = ({ user, onBack, onSave, historyDates }) => {
  const [targetDaily, setTargetDaily] = useState<string>('17');
  const [dailyPoints, setDailyPoints] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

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
    // Pass the dailyPoints map directly to parent
    await onSave(dailyPoints);
    setIsSaving(false);
  };

  // Dates are already generated Newest -> Oldest in historyDates.
  const datesToRender = historyDates;

  return (
    <div className="animate-in fade-in slide-in-from-right-4 duration-300">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-[#848e9c] hover:text-[#EAECEF] transition-colors group"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span className="text-lg">Back to Matrix</span>
        </button>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-2xl font-bold text-white">{user.username}</div>
            <div className="text-[#FCD535] font-mono font-bold">当前总分: {currentTotal}</div>
          </div>
          <div className="w-12 h-12 rounded-full bg-[#FCD535] flex items-center justify-center text-3xl border-4 border-[#1e2329] shadow-lg">
            {user.avatar}
          </div>
        </div>
      </div>

      {/* Main Edit Area */}
      <div className="bg-[#1e2329] border border-[#2b3139] rounded-xl p-8 shadow-2xl space-y-8">

        {/* Top Controls Row */}
        <div className="flex flex-col md:flex-row gap-8 justify-between items-start md:items-end border-b border-[#2b3139] pb-8">
          {/* Target Daily Section */}
          <div className="w-full md:w-auto space-y-3">
            <div className="flex items-center gap-3">
              <Label htmlFor="targetDaily">预期日得分 (Target Daily)</Label>
              <span className="px-2 py-0.5 rounded text-[10px] bg-[#FCD535]/10 text-[#FCD535] border border-[#FCD535]/20">
                规则计算器 (Rules)
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Input
                id="targetDaily"
                value={targetDaily}
                onChange={(e) => setTargetDaily(e.target.value)}
                className="w-32 font-mono text-xl text-center font-bold !bg-black/20"
              />
              <button
                onClick={() => setTargetDaily('17')}
                className="text-[#FCD535] text-sm hover:underline underline-offset-4"
              >
                设为平均值
              </button>
            </div>
            <p className="text-xs text-[#848e9c]">推演假设：未来 15 天每天都获得此分数 (若无空投扣减)。</p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Button variant="secondary" onClick={onBack} className="flex-1 md:flex-none">
              <Settings className="w-4 h-4" />
              取消编辑
            </Button>
            <Button onClick={handleSave} disabled={isSaving} className="flex-1 md:flex-none px-8">
              <Save className="w-4 h-4" />
              {isSaving ? '保存中...' : '保存'}
            </Button>
          </div>
        </div>

        {/* History List */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-[#EAECEF]">修正过去 15 天每日积分</h3>

          <div className="flex flex-col gap-3">
            {datesToRender.map((date) => (
              <div key={date} className="group flex items-center gap-4 bg-black/20 p-3 rounded-lg border border-transparent hover:border-[#2b3139] transition-colors max-w-xl">
                <div className="text-sm text-[#848e9c] font-mono group-hover:text-[#FCD535] transition-colors w-24 text-center">{date}</div>
                <input
                  type="number"
                  step="1"
                  value={dailyPoints[date] || ''}
                  onChange={(e) => setDailyPoints(prev => ({ ...prev, [date]: e.target.value }))}
                  className="flex-1 bg-[#2b3139] border border-transparent focus:border-[#FCD535] text-white rounded px-4 py-2 text-center font-bold font-mono focus:outline-none transition-all"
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

  // State for form
  const [username, setUsername] = useState<string>('');
  const [dailyPoints, setDailyPoints] = useState<Record<string, string>>({});

  // App logic state
  const [loading, setLoading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | null, text: string }>({ type: null, text: '' });

  // Table Data
  const [tableData, setTableData] = useState<UserData[]>([]);
  const [scoreSortDirection, setScoreSortDirection] = useState<'asc' | 'desc'>('desc');

  const dateColumns = useMemo(() => generateDateColumns(), []);

  const sortedTableData = useMemo(() => {
    const data = [...tableData];
    data.sort((a, b) => {
      const aVal = a.source ?? 0;
      const bVal = b.source ?? 0;
      return scoreSortDirection === 'asc' ? aVal - bVal : bVal - aVal;
    });
    return data;
  }, [tableData, scoreSortDirection]);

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

  // Process API data: Convert Date-based array to User-based array
  const processApiData = (apiData: DailyReport[]): UserData[] => {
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
            avatar: SPECIAL_AVATARS[u.user] || getRandomAvatar()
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
    return Object.values(userMap)
      .map(u => ({
        ...u,
        source: Math.round(u.source * 100) / 100 // Round to 2 decimals
      }))
      .sort((a, b) => b.source - a.source)
      .map((u, i) => ({ ...u, rank: i + 1 }));
  };

  // Initial Data Load
  useEffect(() => {
    loadDashboardData();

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

  // Logic to save edited daily points
  const handleEditSave = async (pointsMap: Record<string, string>) => {
    if (!selectedUser) return;

    // Create an array of promises for concurrent submission
    const submitPromises = Object.entries(pointsMap).map(([dateLabel, valStr]) => {
      const val = parseFloat(valStr);
      // Skip invalid numbers
      if (isNaN(val)) return Promise.resolve();

      // Convert MM/DD to MM-DD for the API
      const reportDate = dateLabel.replace('/', '-');

      const payload: SubmitPayload = {
        username: selectedUser.username,
        source: val, // Submit the daily value
        balance: 0, // Default as requested
        airdrop: selectedUser.airdrop || 0, // Maintain existing state or default
        reportDate: reportDate
      };

      return submitReport(payload);
    });

    try {
      await Promise.all(submitPromises);
      await loadDashboardData();
      setSelectedUser(null); // Go back to dashboard
    } catch (error) {
      console.error("Failed to save edit", error);
      alert("Failed to save data. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0e11] text-[#EAECEF] font-sans selection:bg-[#FCD535] selection:text-[#1e2329]">

      {/* Top Navigation Bar */}
      <nav className="border-b border-[#2b3139] bg-[#181a20] px-6 py-4 sticky top-0 z-40">
        <div className="max-w-[1920px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* <div className="bg-[#FCD535] p-1.5 rounded text-[#1e2329] font-bold text-xl leading-none">
              B
            </div> */}
            <h1 className="text-xl font-bold tracking-tight text-[#EAECEF]">Alpha Points Dashboard</h1>
          </div>
          <div className="flex items-center gap-6">
            <div className="hidden md:flex text-sm text-[#848e9c] font-mono">
              T+15 Trend Forecaster
            </div>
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
          />
        ) : (
          /* --- DASHBOARD VIEW --- */
          <div className="animate-in fade-in slide-in-from-left-4 duration-300">
            {/* Header Section with enhanced styling */}
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-6">
              <div className="flex items-center gap-5">
                <div className="relative group">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-[#FCD535] to-[#f0b90b] rounded-xl blur opacity-20 group-hover:opacity-40 transition duration-500"></div>
                  <div className="relative p-3 bg-[#1e2329] border border-[#2b3139] rounded-xl shadow-inner">
                    <TrendingUp className="w-8 h-8 text-[#FCD535]" />
                  </div>
                </div>
                <div>
                  <h2 className="text-3xl font-extrabold text-[#EAECEF] tracking-tight leading-tight">
                    全域趋势推演
                  </h2>
                  <div className="flex items-center gap-3 text-sm mt-1.5">
                    <span className="font-mono font-bold text-[#FCD535] tracking-wider text-xs uppercase">Global Forecast Matrix</span>
                    <span className="w-px h-3 bg-[#474d57]"></span>
                    <span className="text-[#848e9c]">T+15 滚动预测模型</span>
                  </div>
                </div>
              </div>

              <Button
                onClick={() => setIsModalOpen(true)}
                className="h-12 px-6 shadow-[0_0_20px_-5px_rgba(252,213,53,0.3)] hover:shadow-[0_0_25px_-5px_rgba(252,213,53,0.5)] transition-all active:scale-95"
              >
                <Plus className="w-5 h-5" />
                <span className="text-base font-bold">添加账户</span>
              </Button>
            </div>

            {/* Sub-header / Description text update */}
            <div className="mb-4">
              <p className="text-[#848e9c] text-sm">过去 15 天明细</p>
            </div>

            {/* Dashboard Table */}
            <div className="bg-[#1e2329] rounded-xl border border-[#2b3139] overflow-hidden shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse" style={{ minWidth: 'max-content' }}>
                  <thead>
                    <tr className="bg-[#2b3139] text-[#848e9c]">
                      {/* Fixed Columns Headers */}
                      {/* Rank Column: Left 0, Width 64px */}
                      <th className="sticky left-0 z-20 bg-[#2b3139] p-4 text-center text-[15px] w-16 border-b border-r border-[#474d57]/30">序号</th>

                      {/* Name Column: Left 64, Width 100px */}
                      <th className="sticky left-16 z-20 bg-[#2b3139] p-4 text-center text-[15px] w-[130px] min-w-[120px] border-b border-r border-[#474d57]/30">账户名称</th>

                      {/* Today Points (Daily) Column: Left 164, Width 100px */}
                      <th className="sticky left-[164px] z-20 bg-[#2b3139] p-4 text-center text-[15px] w-[130px] min-w-[120px] border-b border-r border-[#474d57]/30">
                        <button
                          type="button"
                          onClick={() => setScoreSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')}
                          className="flex flex-col items-center w-full gap-1 text-[#EAECEF] bg-transparent hover:text-white focus:outline-none"
                        >
                          <span className="flex items-center gap-1">
                            今日总积分
                            <span className="text-xs text-[#FCD535]">{scoreSortDirection === 'asc' ? '↑' : '↓'}</span>
                          </span>
                          {/* <span className="text-[10px] opacity-60">Daily</span> */}
                        </button>
                      </th>

                      {/* Total Points (Source) Column: Left 264 (164+100), Width 120px */}
                      <th className="sticky left-[264px] z-20 bg-[#2b3139] p-4 text-center text-[15px] w-[120px] min-w-[120px] border-b border-[#474d57]/30 shadow-[4px_0_12px_-4px_rgba(0,0,0,0.5)]">
                        <div className="flex flex-col text-center items-center">
                          <span>T+1 Forecast</span>
                          {/* <span className="text-xs opacity-60 text-[#FCD535]">T+1 Forecast</span> */}
                        </div>
                      </th>

                      {/* Dynamic Date Columns Headers */}
                      {dateColumns.map((col, idx) => (
                        <th key={idx} className={`p-4 text-center text-[15px] min-w-[80px] border-b border-[#474d57]/30 ${idx < 1 ? 'bg-[#2b3139]/50' : ''} ${idx === dateColumns.length - 1 ? 'pr-8' : ''}`}>
                          <div className="flex flex-col">
                            <span className="text-[#EAECEF] font-bold">{col.label}</span>
                            <span className="text-[10px] opacity-60 scale-90">{col.type === 'forecast' ? 'T+1' : ''}</span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2b3139]">
                    {sortedTableData.length === 0 ? (
                      <tr>
                        <td colSpan={dateColumns.length + 4} className="p-8 text-center text-[#848e9c]">
                          Loading data...
                        </td>
                      </tr>
                    ) : (
                      sortedTableData.map((row, idx) => {
                        const todayTotal = Math.round(((row.source ?? 0)) * 100) / 100;
                        const tPlusOneForecast = Math.round((todayTotal + 17) * 100) / 100;
                        const displayRank = idx + 1;

                        return (
                          <tr
                            key={idx}
                            onClick={() => setSelectedUser(row)}
                            className="hover:bg-[#2b3139]/50 transition-colors group text-center cursor-pointer"
                          >
                            {/* Fixed Columns Body */}
                            <td className="sticky left-0 z-10 bg-[#1e2329] group-hover:bg-[#252a30] p-4 text-[#848e9c] text-[15px] border-r border-[#474d57]/30">
                              {displayRank}
                            </td>

                            <td className="sticky left-16 z-10 bg-[#1e2329] group-hover:bg-[#252a30] px-3 py-4 text-[15px] text-white border-r border-[#474d57]/30">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 min-w-[2rem] rounded-full flex items-center justify-center text-lg bg-[#111418] border border-[#2b3139] shadow-inner">
                                  {row.avatar || getRandomAvatar()}
                                </div>
                                <span className="text-base font-bold tracking-tight truncate max-w-[50px]">{row.username}</span>
                              </div>
                            </td>

                            {/* Today Points (Daily) summed from backend history */}
                            <td className="sticky left-[164px] z-10 bg-[#1e2329] group-hover:bg-[#252a30] p-4 text-center border-r border-[#474d57]/30">
                              <span className="text-[#FCD535] text-[15px] font-bold">{todayTotal}</span>
                            </td>

                            {/* Total Points (Source) + Forecast T+1 */}
                            <td className="sticky left-[264px] z-10 bg-[#1e2329] group-hover:bg-[#252a30] p-4 text-center border-r border-[#474d57]/30 shadow-[4px_0_12px_-4px_rgba(0,0,0,0.5)]">
                              <span className="text-[#EAECEF] text-[15px]">
                                {tPlusOneForecast}
                              </span>
                              {row.airdrop === 1 && <Gift className="w-3 h-3 text-[#FCD535] inline-block ml-1 align-top" />}
                            </td>

                            {/* Dynamic Date Columns Body */}
                            {dateColumns.map((col, colIdx) => {
                              let val = row.historyMap?.[col.label];

                              return (
                                <td key={colIdx} className={`p-4 text-center text-[15px] text-[#848e9c] border-r border-[#474d57]/10 ${colIdx === dateColumns.length - 1 ? 'pr-8' : ''}`}>
                                  {val !== undefined ? (
                                    <div className="flex flex-col items-center justify-center">
                                      <span className="text-[#EAECEF]">{val}</span>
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
              <div className="p-4 bg-[#181a20] border-t border-[#2b3139] flex items-center gap-6 text-xs text-[#848e9c]">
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
                <span className="text-[#848e9c] text-xs">当前总分:</span>
                <span className="text-[#FCD535] font-mono font-bold text-lg">{total}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {historyDates.map((date) => (
                <div key={date} className="flex flex-col gap-1">
                  <label className="text-xs text-[#848e9c] font-mono pl-1">{date}</label>
                  <input
                    type="number"
                    step="1"
                    className="w-full bg-[#2b3139] border border-transparent focus:border-[#FCD535] text-white rounded px-3 py-2 text-sm focus:outline-none transition-all placeholder-[#474d57] font-mono"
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
