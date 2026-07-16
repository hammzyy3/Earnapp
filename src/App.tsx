import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  Globe, 
  Cpu, 
  Smartphone, 
  Sparkles, 
  Code, 
  AlertCircle, 
  CheckCircle, 
  RefreshCw,
  Terminal,
  Layers,
  Sliders,
  Copy,
  ExternalLink,
  Zap,
  Info
} from 'lucide-react';
import { TelegramUser, TelegramWebApp } from './types';

// Standard mock user data for simulation
const DEFAULT_MOCK_USER: TelegramUser = {
  id: 427318361,
  first_name: "Hùng",
  last_name: "Nguyễn",
  username: "hungnkx",
  language_code: "vi",
  is_premium: true,
  allows_write_to_pm: true,
  photo_url: "https://api.dicebear.com/7.x/bottts/svg?seed=hungnkx"
};

export default function App() {
  const [isTelegramSDK, setIsTelegramSDK] = useState(false);
  const [telegramData, setTelegramData] = useState<Partial<TelegramWebApp> | null>(null);
  const [mockUser, setMockUser] = useState<TelegramUser>(DEFAULT_MOCK_USER);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [simulationPlatform, setSimulationPlatform] = useState<string>("ios");
  const [simulationScheme, setSimulationScheme] = useState<'light' | 'dark'>("dark");
  const [showConfigPanel, setShowConfigPanel] = useState(false);
  
  // Custom interactive simulator notifications
  const [alerts, setAlerts] = useState<{ id: string; type: 'success' | 'info' | 'warning'; message: string }[]>([]);

  // Function to push alert inside browser simulation
  const triggerSimulationAlert = (message: string, type: 'success' | 'info' | 'warning' = 'info') => {
    const id = Date.now().toString();
    setAlerts(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setAlerts(prev => prev.filter(alert => alert.id !== id));
    }, 4000);
  };

  useEffect(() => {
    // Check if running inside Telegram WebApp
    const tg = window.Telegram?.WebApp;
    if (tg && tg.initDataUnsafe && Object.keys(tg.initDataUnsafe).length > 0) {
      setIsTelegramSDK(true);
      setTelegramData(tg);
      tg.ready();
      tg.expand();
    } else {
      setIsTelegramSDK(false);
      // Create simulation data
      setTelegramData({
        initData: "query_id=AAH6m_UPAAAAAPqb9Q8-v9Z2&user=%7B%22id%22%3A427318361%2C%22first_name%22%3A%22H%C3%B9ng%22%2C%22last_name%22%3A%22Nguy%E1%BB%85n%22%2C%22username%22%3A%22hungnkx%22%2C%22language_code%22%3A%22vi%22%2C%22is_premium%22%3Atrue%7D&auth_date=1689500000&hash=8cbdae8b5d38c64c760",
        initDataUnsafe: {
          query_id: "AAH6m_UPAAAAAPqb9Q8-v9Z2",
          user: mockUser,
          auth_date: Math.floor(Date.now() / 1000) - 100,
          hash: "d41d8cd98f00b204e9800998ecf8427e"
        },
        version: "7.0",
        platform: simulationPlatform,
        colorScheme: simulationScheme,
        themeParams: {
          bg_color: simulationScheme === 'dark' ? "#17212b" : "#ffffff",
          text_color: simulationScheme === 'dark' ? "#f5f5f5" : "#000000",
          hint_color: simulationScheme === 'dark' ? "#708499" : "#999999",
          link_color: "#2481cc",
          button_color: "#2481cc",
          button_text_color: "#ffffff",
          secondary_bg_color: simulationScheme === 'dark' ? "#0e1621" : "#f1f1f1"
        },
        isExpanded: true,
        viewportHeight: 600,
        viewportStableHeight: 600,
        headerColor: simulationScheme === 'dark' ? "#17212b" : "#ffffff",
        backgroundColor: simulationScheme === 'dark' ? "#17212b" : "#ffffff"
      });
    }
  }, [mockUser, simulationPlatform, simulationScheme]);

  // Handle actual or mock Telegram SDK features
  const handleShowAlert = () => {
    const message = "Xin chào! Đây là thông báo kích hoạt từ Telegram WebApp SDK!";
    if (isTelegramSDK && window.Telegram?.WebApp) {
      window.Telegram.WebApp.showAlert(message);
    } else {
      triggerSimulationAlert(message, 'info');
    }
  };

  const handleShowConfirm = () => {
    const message = "Bạn có muốn gửi phản hồi phản hồi haptic feedback không?";
    if (isTelegramSDK && window.Telegram?.WebApp) {
      window.Telegram.WebApp.showConfirm(message, (ok) => {
        if (ok) {
          window.Telegram?.WebApp.HapticFeedback.notificationOccurred('success');
        }
      });
    } else {
      const confirmOk = window.confirm(message);
      if (confirmOk) {
        triggerSimulationAlert("Đã giả lập kích hoạt Haptic Feedback: SUCCESS 🟢", 'success');
      }
    }
  };

  const handleHaptic = (style: 'light' | 'medium' | 'heavy') => {
    if (isTelegramSDK && window.Telegram?.WebApp) {
      window.Telegram.WebApp.HapticFeedback.impactOccurred(style);
    } else {
      triggerSimulationAlert(`Rung phản hồi (Haptic): ${style.toUpperCase()} ⚡`, 'success');
    }
  };

  const handleExpand = () => {
    if (isTelegramSDK && window.Telegram?.WebApp) {
      window.Telegram.WebApp.expand();
      triggerSimulationAlert("Đã gọi hàm expand() mở rộng màn hình!", 'info');
    } else {
      triggerSimulationAlert("Đã giả lập gọi hàm expand()!", 'info');
    }
  };

  const handleClose = () => {
    if (isTelegramSDK && window.Telegram?.WebApp) {
      window.Telegram.WebApp.close();
    } else {
      triggerSimulationAlert("Đã giả lập gọi hàm close() đóng ứng dụng!", 'warning');
    }
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(label);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Get active user object
  const activeUser = isTelegramSDK 
    ? telegramData?.initDataUnsafe?.user 
    : mockUser;

  // Generate beautiful avatar colors based on User ID
  const getAvatarGradient = (userId: number = 0) => {
    const gradients = [
      'from-blue-500 to-indigo-600',
      'from-purple-500 to-pink-600',
      'from-teal-400 to-emerald-600',
      'from-amber-400 to-orange-600',
      'from-rose-500 to-red-600',
      'from-sky-400 to-cyan-600'
    ];
    return gradients[userId % gradients.length];
  };

  const initials = activeUser 
    ? `${activeUser.first_name?.[0] || ''}${activeUser.last_name?.[0] || ''}`.toUpperCase()
    : 'TG';

  return (
    <div className="min-h-screen bg-[#f0f2f5] text-slate-900 flex flex-col justify-between selection:bg-sky-500 selection:text-white font-sans antialiased">
      {/* Toast notifications container */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        <AnimatePresence>
          {alerts.map(alert => (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              className={`p-4 rounded-xl shadow-2xl border text-sm flex items-start gap-3 backdrop-blur-md pointer-events-auto ${
                alert.type === 'success' 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                  : alert.type === 'warning'
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-sky-50 border-sky-200 text-sky-800'
              }`}
            >
              {alert.type === 'success' ? (
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : alert.type === 'warning' ? (
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 font-medium">{alert.message}</div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Main Container */}
      <main className="w-full max-w-lg mx-auto p-4 md:py-8 flex-1 flex flex-col justify-center gap-6">
        
        {/* Connection Status Badge */}
        <motion.div 
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-center bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="relative flex h-3 w-3">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isTelegramSDK ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
              <span className={`relative inline-flex rounded-full h-3 w-3 ${isTelegramSDK ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
            </div>
            <div>
              <div className="text-xs text-[#707579] font-bold tracking-wide uppercase">TRẠNG THÁI KẾT NỐI</div>
              <div className="text-sm font-semibold text-slate-800">
                {isTelegramSDK ? 'Đang chạy trong Telegram WebApp' : 'Đang chạy trong Trình duyệt (Giả lập)'}
              </div>
            </div>
          </div>

          {!isTelegramSDK && (
            <button
              onClick={() => setShowConfigPanel(!showConfigPanel)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wider transition-all border ${
                showConfigPanel 
                  ? 'bg-amber-500/10 text-amber-700 border-amber-500/30' 
                  : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200/80'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              {showConfigPanel ? 'ĐÓNG GIẢ LẬP' : 'CẤU HÌNH GIẢ LẬP'}
            </button>
          )}
        </motion.div>

        {/* Mock Customization Panel (Rendered only when simulated and active) */}
        <AnimatePresence>
          {showConfigPanel && !isTelegramSDK && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -10 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -10 }}
              className="overflow-hidden bg-white border border-slate-200 rounded-2xl p-4 flex flex-col gap-4 shadow-md"
            >
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-[#24A1DE] font-semibold text-sm">
                <Sliders className="w-4 h-4" />
                <span>Bảng điều khiển Giả lập thông tin người dùng</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="flex flex-col gap-1">
                  <label className="text-[#707579] font-medium">Họ (Last Name)</label>
                  <input
                    type="text"
                    value={mockUser.last_name || ''}
                    onChange={(e) => setMockUser(prev => ({ ...prev, last_name: e.target.value }))}
                    className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-sky-500/50"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[#707579] font-medium">Tên (First Name)</label>
                  <input
                    type="text"
                    value={mockUser.first_name}
                    onChange={(e) => setMockUser(prev => ({ ...prev, first_name: e.target.value }))}
                    className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-sky-500/50"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[#707579] font-medium">Username (@)</label>
                  <input
                    type="text"
                    value={mockUser.username || ''}
                    onChange={(e) => setMockUser(prev => ({ ...prev, username: e.target.value }))}
                    className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-sky-500/50"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[#707579] font-medium">User ID</label>
                  <input
                    type="number"
                    value={mockUser.id}
                    onChange={(e) => setMockUser(prev => ({ ...prev, id: parseInt(e.target.value) || 0 }))}
                    className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-sky-500/50"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[#707579] font-medium">Mã Ngôn Ngữ (Language Code)</label>
                  <input
                    type="text"
                    value={mockUser.language_code || ''}
                    onChange={(e) => setMockUser(prev => ({ ...prev, language_code: e.target.value }))}
                    className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-sky-500/50"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[#707579] font-medium">Nền tảng Giả lập (Platform)</label>
                  <select
                    value={simulationPlatform}
                    onChange={(e) => setSimulationPlatform(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-sky-500/50"
                  >
                    <option value="ios">iOS</option>
                    <option value="android">Android</option>
                    <option value="tdesktop">Telegram Desktop</option>
                    <option value="web">Web</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <label className="flex items-center gap-2 text-slate-700 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mockUser.is_premium || false}
                    onChange={(e) => setMockUser(prev => ({ ...prev, is_premium: e.target.checked }))}
                    className="w-4 h-4 rounded border-slate-200 text-sky-500 focus:ring-sky-500"
                  />
                  <span>Tài khoản Premium (Ngôi sao vàng)</span>
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Giao diện:</span>
                  <button
                    onClick={() => setSimulationScheme(prev => prev === 'dark' ? 'light' : 'dark')}
                    className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-[10px] uppercase tracking-wider hover:bg-slate-100 transition"
                  >
                    {simulationScheme} Mode
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Profile Card & Info (Smartphone Mockup Style) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white border-[8px] border-black rounded-[40px] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.15)] relative overflow-hidden flex flex-col"
        >
          {/* Header of the mock app */}
          <div className="bg-[#24A1DE] text-white pt-10 pb-6 px-6 flex items-center justify-between relative">
            <div className="text-lg font-semibold">Thông tin người dùng</div>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="1"></circle>
              <circle cx="12" cy="5" r="1"></circle>
              <circle cx="12" cy="19" r="1"></circle>
            </svg>
          </div>

          {/* Content of the mock app */}
          <div className="p-6 flex flex-col items-center">
            
            {/* Beautiful Profile Avatar */}
            <div className="relative group">
              <div className={`w-[120px] h-[120px] rounded-full bg-gradient-to-tr ${getAvatarGradient(activeUser?.id || 0)} flex items-center justify-center text-white font-bold text-4xl shadow-lg transition-transform group-hover:scale-105 duration-300`}>
                {activeUser?.photo_url ? (
                  <img 
                    src={activeUser.photo_url} 
                    alt="Telegram Avatar" 
                    className="w-full h-full rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  initials
                )}
              </div>
              
              {activeUser?.is_premium && (
                <div className="absolute -bottom-1 -right-1 bg-[#8e44ad] text-white rounded-full p-2 shadow-md flex items-center justify-center ring-4 ring-white">
                  <Sparkles className="w-4 h-4" />
                </div>
              )}
            </div>

            {/* Profile Header */}
            <div className="mt-4 text-center">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center justify-center gap-1.5">
                {activeUser ? `${activeUser.first_name || ''} ${activeUser.last_name || ''}`.trim() : 'Đang tải...'}
              </h1>
              
              {activeUser?.is_premium && (
                <div className="inline-flex items-center justify-center gap-1 bg-[#8e44ad] text-white px-3 py-1 rounded-full text-xs font-semibold mt-2 shadow-sm">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="white" className="mr-0.5">
                    <path d="M12 1L14.39 8.26H22L15.81 12.75L18.19 20.01L12 15.52L5.81 20.01L8.19 12.75L2 8.26H9.61L12 1Z"/>
                  </svg>
                  Telegram Premium
                </div>
              )}

              <div className="inline-flex items-center justify-center gap-1.5 bg-[#e8f5e9] text-[#4caf50] px-4 py-2 rounded-full text-xs font-semibold mt-3">
                <span className="w-2 h-2 bg-[#4caf50] rounded-full animate-pulse"></span>
                Telegram SDK Integrated
              </div>
            </div>

            {/* Info Sections configured exactly like the mock theme layout */}
            <div className="w-full mt-6 flex flex-col gap-3">
              
              <div className="bg-[#f4f4f7] rounded-[20px] p-4 flex flex-col">
                <div className="flex justify-between items-center py-3 border-b border-[#e1e1e8]">
                  <span className="text-[#707579] text-sm">ID Người dùng</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-slate-900 font-semibold text-sm">{activeUser?.id || '—'}</span>
                    <button 
                      onClick={() => handleCopy(activeUser?.id?.toString() || '', 'id')}
                      className="p-1 hover:bg-slate-200/60 rounded transition text-slate-400 hover:text-slate-600"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex justify-between items-center py-3">
                  <span className="text-[#707579] text-sm">Username</span>
                  <span className="text-sky-600 font-semibold text-sm">
                    {activeUser?.username ? `@${activeUser.username}` : 'Không có'}
                  </span>
                </div>
              </div>

              <div className="bg-[#f4f4f7] rounded-[20px] p-4 flex flex-col">
                <div className="flex justify-between items-center py-3 border-b border-[#e1e1e8]">
                  <span className="text-[#707579] text-sm">Ngôn ngữ</span>
                  <span className="text-slate-900 font-semibold text-sm">
                    {activeUser?.language_code === 'vi' ? 'Tiếng Việt' : 'English'} ({activeUser?.language_code || 'vi'})
                  </span>
                </div>

                <div className="flex justify-between items-center py-3">
                  <span className="text-[#707579] text-sm">Nền tảng</span>
                  <span className="text-slate-900 font-semibold text-sm capitalize">
                    {telegramData?.platform || 'iOS / Web App'}
                  </span>
                </div>
              </div>

              <div className="bg-[#f4f4f7] rounded-[20px] p-4 flex justify-between items-center">
                <span className="text-[#707579] text-sm">Phiên bản SDK</span>
                <span className="text-slate-900 font-mono font-semibold text-sm">
                  v{telegramData?.version || '7.0'}
                </span>
              </div>

            </div>

            {/* Subtle disclaimer */}
            <div className="text-center text-[11px] text-[#b1b3b5] mt-6 tracking-wide uppercase">
              Telegram Mini App v1.0.0
            </div>

          </div>
        </motion.div>

        {/* Telegram WebApp Actions SDK Playground */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-slate-200 rounded-[28px] p-5 flex flex-col gap-4 shadow-sm"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-slate-800 font-bold text-sm tracking-wide">
            <Zap className="w-4 h-4 text-[#24A1DE] animate-pulse" />
            <span>KHU VỰC THỬ NGHIỆM TELEGRAM SDK</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={handleShowAlert}
              className="px-4 py-3 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/20 rounded-xl text-xs font-semibold text-[#24A1DE] transition-all flex items-center justify-center gap-2 group"
            >
              <Info className="w-4 h-4 text-[#24A1DE] group-hover:scale-110 transition" />
              <span>Hiện Alert SDK</span>
            </button>

            <button
              onClick={handleShowConfirm}
              className="px-4 py-3 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-xl text-xs font-semibold text-indigo-700 transition-all flex items-center justify-center gap-2 group"
            >
              <CheckCircle className="w-4 h-4 text-indigo-600 group-hover:scale-110 transition" />
              <span>Hiện Confirm SDK</span>
            </button>

            <button
              onClick={() => handleHaptic('medium')}
              className="px-4 py-3 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 rounded-xl text-xs font-semibold text-[#8e44ad] transition-all flex items-center justify-center gap-2 group"
            >
              <Zap className="w-4 h-4 text-[#8e44ad] group-hover:scale-110 transition" />
              <span>Rung Haptic</span>
            </button>

            <button
              onClick={handleExpand}
              className="px-4 py-3 bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/20 rounded-xl text-xs font-semibold text-teal-700 transition-all flex items-center justify-center gap-2 group"
            >
              <Layers className="w-4 h-4 text-teal-600 group-hover:scale-110 transition" />
              <span>Bật Toàn Màn Hình</span>
            </button>
          </div>

          <button
            onClick={handleClose}
            className="w-full py-3 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl text-xs font-semibold text-rose-700 hover:text-rose-800 transition-all flex items-center justify-center gap-2"
          >
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>Đóng Mini App (Close SDK)</span>
          </button>
        </motion.div>

        {/* Expandable Technical JSON Viewer */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-100 border border-slate-200 rounded-[28px] p-4 overflow-hidden"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-2 text-slate-500 font-bold text-xs tracking-wide">
            <span className="flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-slate-400" />
              <span>DỮ LIỆU TELEGRAM.WEBAPP RAW</span>
            </span>
            <button
              onClick={() => handleCopy(JSON.stringify(telegramData, null, 2), 'raw')}
              className="flex items-center gap-1 px-2 py-1 bg-white border border-slate-200 rounded-lg text-slate-600 hover:border-slate-300 transition text-[10px]"
            >
              <Copy className="w-3 h-3" />
              <span>{copiedId === 'raw' ? 'Đã sao chép' : 'Sao chép'}</span>
            </button>
          </div>
          
          <pre className="mt-3 text-[10px] font-mono text-emerald-400 bg-slate-950 p-4 rounded-xl border border-slate-900 overflow-x-auto max-h-48 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
            {JSON.stringify(telegramData, null, 2)}
          </pre>
        </motion.div>

      </main>

      {/* Footer Branding - Architectural Honesty */}
      <footer className="py-6 border-t border-slate-200 text-center text-[11px] text-[#b1b3b5] font-semibold tracking-widest uppercase">
        Telegram Mini App Demo • Tích hợp Telegram WebApp SDK v7.0
      </footer>
    </div>
  );
}
