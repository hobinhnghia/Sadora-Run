
import React, { useState, useEffect } from 'react';
import { Trophy, Flame, Zap, ChevronRight, TrendingUp, Timer, BookOpen, Wind, ArrowLeft, AlertCircle, ChevronDown, ChevronUp, Medal } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { LeaderboardEntry } from '../types';

// App Configuration - These are the actual event details, not "mock" data
const CHALLENGE_CONFIG = {
  title: 'Mùa 7 - SARC Race',
  startDate: '2026-03-16T00:00:00',
  endDate: '2026-04-12T23:59:59',
};

const HomeTab: React.FC = () => {
  const [showRules, setShowRules] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [showAllLeaderboard, setShowAllLeaderboard] = useState(false);
  const [clubStats, setClubStats] = useState({ completed: 0, target: 0 });
  const [topRecord, setTopRecord] = useState({ name: '---', value: 0 });
  const [topFrequency, setTopFrequency] = useState({ name: '---', value: 0 });
  const [topLongestRun, setTopLongestRun] = useState({ name: '---', value: 0 });
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, mins: 0 });

  useEffect(() => {
    fetchData();

    const channel = (supabase as any)
      .channel('home_realtime')
      .on('postgres_changes', { event: '*', table: 'runs' }, () => fetchData())
      .on('postgres_changes', { event: '*', table: 'users' }, () => fetchData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch all user totals to calculate accurate Club stats (Sum of both teams)
      const { data: userData } = await supabase
        .from('user_totals')
        .select('*')
        .order('completed_km', { ascending: false });

      if (userData) {
        // Calculate Club Totals by summing up all users (which includes both Team A and Team B)
        const totals = userData.reduce((acc, curr) => ({
          completed: acc.completed + (curr.completed_km || 0),
          target: acc.target + (curr.target_km || 0)
        }), { completed: 0, target: 0 });

        setClubStats(totals);

        // Update Leaderboard state with all data (slicing will happen in render)
        setLeaderboard(userData.map(u => ({
          userId: u.user_id,
          name: u.name || 'Runner',
          avatar: u.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.user_id}`,
          targetKm: u.target_km,
          completedKm: u.completed_km,
          progressPercent: u.progress_percent
        })));

        // Set Top Performer record
        if (userData.length > 0) {
          setTopRecord({
            name: userData[0].name || 'Runner',
            value: userData[0].completed_km
          });
        }
      }

      // Fetch runs for Frequency and Pace leaderboards
      const { data: runsData } = await supabase
        .from('runs')
        .select('*, users(name, avatar_url)')
        .gte('run_date', CHALLENGE_CONFIG.startDate.split('T')[0])
        .lte('run_date', CHALLENGE_CONFIG.endDate.split('T')[0])
        .gte('distance_km', 3);

      if (runsData) {
        // Filter by pace rule: 4 to 9
        const validRuns = runsData.filter(run => {
          if (!run.pace) return false;
          const paceParts = run.pace.split(':');
          if (paceParts.length !== 2) return false;
          const minutes = parseInt(paceParts[0]);
          return minutes >= 4 && minutes < 10; // Simple check for 4:xx to 9:xx
        });

        // Frequency Leaderboard
        const freqMap: Record<string, any> = {};
        validRuns.forEach(run => {
          if (!freqMap[run.user_id]) {
            freqMap[run.user_id] = {
              userId: run.user_id,
              name: run.users?.name || 'Runner',
              avatar: run.users?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${run.user_id}`,
              count: 0
            };
          }
          freqMap[run.user_id].count++;
        });
        const sortedFreq = Object.values(freqMap).sort((a, b) => b.count - a.count);
        if (sortedFreq.length > 0) {
          setTopFrequency({ name: sortedFreq[0].name, value: sortedFreq[0].count });
        }

        // Longest Run Leaderboard
        const sortedLongest = [...validRuns].sort((a, b) => b.distance_km - a.distance_km);
        if (sortedLongest.length > 0) {
          setTopLongestRun({ 
            name: sortedLongest[0].users?.name || 'Runner', 
            value: sortedLongest[0].distance_km 
          });
        }
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date().getTime();
      const distance = new Date(CHALLENGE_CONFIG.endDate).getTime() - now;
      if (distance < 0) {
        setTimeLeft({ days: 0, hours: 0, mins: 0 });
      } else {
        setTimeLeft({
          days: Math.floor(distance / (1000 * 60 * 60 * 24)),
          hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          mins: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60))
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const clubProgress = clubStats.target > 0 ? (clubStats.completed / clubStats.target) * 100 : 0;

  // Determine which runners to display
  const topThree = leaderboard.slice(0, 3);
  const restOfRunners = showAllLeaderboard ? leaderboard.slice(3) : leaderboard.slice(3, 10);

  if (showRules) {
    return (
      <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500 pb-10">
        <button onClick={() => setShowRules(false)} className="flex items-center gap-2 text-[#064e3b] font-bold text-sm mb-4"><ArrowLeft className="w-4 h-4" /> Quay lại</button>
        <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-lime-100 space-y-6">
          <div className="text-center border-b border-lime-50 pb-4">
            <h2 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Thể lệ mùa 7</h2>
            <p className="text-[#064e3b] font-bold text-sm uppercase">{CHALLENGE_CONFIG.title}</p>
            <p className="text-[10px] text-slate-400 font-bold italic mt-1">(Lưu ý mùa 7 là cuộc thi đồng đội kết hợp cá nhân)</p>
          </div>
          
          <section className="space-y-2">
            <h3 className="font-bold text-[#064e3b] text-sm flex items-center gap-2"><span className="bg-lime-400 w-5 h-5 rounded-full flex items-center justify-center text-[10px]">1</span> Mục tiêu</h3>
            <ul className="text-xs text-slate-500 pl-7 space-y-1 list-disc">
              <li>Tiếp tục tạo động lực duy trì việc tập luyện thường xuyên cho anh chị em runner trong Câu lạc bộ SADORA Running Club - SARC.</li>
              <li>Góp quỹ tài trợ các buổi họp mặt thường xuyên của câu lạc bộ.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-[#064e3b] text-sm flex items-center gap-2"><span className="bg-lime-400 w-5 h-5 rounded-full flex items-center justify-center text-[10px]">2</span> Thể lệ</h3>
            <ul className="text-xs text-slate-500 pl-7 space-y-2 list-decimal">
              <li>
                <span className="font-bold text-slate-800">Thời gian:</span> Diễn ra trong vòng 04 tuần, bắt đầu từ 0h00 ngày 16/03/2026 và kết thúc lúc 24h00 ngày 12/04/2026.
              </li>
              <li>
                <span className="font-bold text-slate-800">Đăng ký:</span> Cá nhân tham gia tự nguyện đăng ký số km mục tiêu cho cuộc thi với lưu ý vừa sức (không quá dễ).
              </li>
              <li>
                <span className="font-bold text-slate-800">Đồng đội:</span> Chia làm <span className="font-bold text-slate-800">3 đội</span> thi đấu. Đội chiến thắng không phải đóng phạt, đội về nhì bị phạt mỗi thành viên 100k, đội về cuối bị phạt mỗi thành viên 200k.
              </li>
              <li>
                <span className="font-bold text-slate-800">Ghi nhận:</span> Từ 3km/lần chạy trở lên, pace 4-9, giới hạn 02 lần chạy/ngày; tối đa 50km/ngày. Trail: chấp nhận pace &gt; 9 nếu gain &ge; 300m. Quy đổi 100m gain = 1km bonus.
              </li>
              <li>
                <span className="font-bold text-slate-800">Phạt cá nhân:</span> Không hoàn thành hoặc vượt quá 20% số km mục tiêu đã đăng ký sẽ bị phạt (số km thiếu/thừa x 10.000đ).
              </li>
            </ul>
          </section>

          <section className="bg-red-50 rounded-2xl p-4 border border-red-100 space-y-3">
            <h3 className="font-black text-red-700 text-sm flex items-center gap-2 uppercase tracking-tight">
              <AlertCircle className="w-4 h-4" /> Ghi nhận kết quả
            </h3>
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 shrink-0"></div>
                <p className="text-xs text-red-800 font-medium">
                  Cá nhân tự báo cáo kết quả qua ứng dụng. <span className="text-red-600 font-bold">Kết quả có giá trị trong vòng 24h từ khi chạy</span> (áp dụng sau tuần đầu tiên).
                </p>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 shrink-0"></div>
                <p className="text-xs text-red-800 font-medium">
                  Phát hiện gian lận: Xử thua đội đó cùng tiền phạt <span className="font-black text-red-600 text-sm">2.000.000đ</span>.
                </p>
              </div>
            </div>
            <p className="text-[10px] text-red-600/70 italic font-bold text-center mt-2 uppercase">Tiền phạt dùng để tài trợ tiệc tổng kết giải!</p>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <motion.section 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-[#064e3b] rounded-[2rem] p-6 text-white shadow-xl relative overflow-hidden"
      >
        <div className="absolute -top-10 -right-10 opacity-10"><Timer className="w-40 h-40 text-lime-400" /></div>
        <div className="relative z-10">
            <p className="text-[10px] font-black text-lime-400/60 uppercase tracking-widest mb-1">{CHALLENGE_CONFIG.title}</p>
            <h2 className="text-sm font-bold text-lime-400 uppercase tracking-wider mb-4">Kết thúc sau</h2>
            <div className="flex items-center gap-4">
                <div className="text-center">
                  <motion.p 
                    key={timeLeft.days}
                    initial={{ scale: 1.2, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-3xl font-black"
                  >
                    {timeLeft.days}
                  </motion.p>
                  <p className="text-[10px] font-bold text-lime-400/50 uppercase">Ngày</p>
                </div>
                <div className="text-2xl font-black text-lime-800">:</div>
                <div className="text-center">
                  <motion.p 
                    key={timeLeft.hours}
                    initial={{ scale: 1.2, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-3xl font-black"
                  >
                    {timeLeft.hours}
                  </motion.p>
                  <p className="text-[10px] font-bold text-lime-400/50 uppercase">Giờ</p>
                </div>
                <div className="text-2xl font-black text-lime-800">:</div>
                <div className="text-center">
                  <motion.p 
                    key={timeLeft.mins}
                    initial={{ scale: 1.2, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-3xl font-black"
                  >
                    {timeLeft.mins}
                  </motion.p>
                  <p className="text-[10px] font-bold text-lime-400/50 uppercase">Phút</p>
                </div>
            </div>
        </div>
      </motion.section>

      <motion.section 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-3xl p-6 shadow-sm border border-lime-100"
      >
        <div className="flex justify-between items-start mb-4">
          <div><p className="text-slate-500 text-xs font-black uppercase tracking-widest">Tiến độ CLB</p><h2 className="text-3xl font-black text-slate-800">{Math.round(clubStats.completed).toLocaleString()} <span className="text-[#064e3b] text-lg font-bold">km</span></h2></div>
          <div className="bg-lime-50 p-2 rounded-xl"><TrendingUp className="w-6 h-6 text-[#064e3b]" /></div>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-[10px] font-black text-slate-600"><span>HOÀN THÀNH</span><span>{Math.round(clubProgress)}%</span></div>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${clubProgress}%` }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              className="bg-[#064e3b] h-full" 
            />
          </div>
          <p className="text-[10px] text-slate-400 font-bold">Mục tiêu: {Math.round(clubStats.target).toLocaleString()} km</p>
        </div>
      </motion.section>

      <div className="grid grid-cols-2 gap-4">
        {[
          { icon: <Flame className="w-6 h-6 text-[#064e3b]" />, label: 'TOP DISTANCE', name: topRecord.name, value: topRecord.value, unit: 'km', delay: 0.2 },
          { icon: <Zap className="w-6 h-6 text-[#064e3b]" />, label: 'TOP FREQUENCY', name: topFrequency.name, value: topFrequency.value, unit: 'lần', delay: 0.3 },
          { icon: <Wind className="w-6 h-6 text-[#064e3b]" />, label: 'TOP LONGEST RUN', name: topLongestRun.name, value: topLongestRun.value, unit: 'km', delay: 0.4 },
        ].map((item, idx) => (
          <motion.div 
            key={item.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: item.delay }}
            whileTap={{ scale: 0.95 }}
            className="bg-white rounded-3xl p-5 border border-lime-100 flex flex-col justify-between shadow-sm"
          >
            <div className="bg-[#bef264] w-10 h-10 rounded-2xl flex items-center justify-center mb-4">{item.icon}</div>
            <div className="overflow-hidden">
              <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest truncate">{item.label}</p>
              <p className="text-xs font-bold text-slate-500 truncate mb-1">{item.name}</p>
              <p className="text-xl font-black text-slate-800">{item.value} <span className="text-[10px] text-slate-400">{item.unit}</span></p>
            </div>
          </motion.div>
        ))}
        <motion.button 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowRules(true)} 
          className="bg-white rounded-3xl p-5 border border-lime-200 flex flex-col justify-between items-start text-left shadow-sm"
        >
          <div className="bg-[#064e3b] w-10 h-10 rounded-2xl flex items-center justify-center mb-4"><BookOpen className="w-5 h-5 text-[#bef264]" /></div>
          <div><p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">THÔNG TIN</p><p className="text-xl font-black text-slate-800">Thể lệ</p></div>
        </motion.button>
      </div>

      <section className="bg-white rounded-3xl p-6 shadow-sm border border-lime-100 overflow-hidden">
        <h3 className="text-lg font-black text-slate-800 flex items-center gap-2 mb-8"><Trophy className="w-5 h-5 text-yellow-500" /> Bảng xếp hạng</h3>
        
        {/* Podium for Top 3 */}
        {leaderboard.length > 0 && (
          <div className="flex items-end justify-center gap-2 mb-10 pt-4">
            {/* 2nd Place */}
            {topThree[1] && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
                className="flex flex-col items-center flex-1 max-w-[100px]"
              >
                <div className="relative mb-2">
                  <img src={topThree[1].avatar} className="w-14 h-14 rounded-full border-4 border-slate-200 object-cover" />
                  <div className="absolute -bottom-1 -right-1 bg-slate-200 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black text-slate-600 border-2 border-white">2</div>
                </div>
                <p className="text-[10px] font-bold text-slate-800 truncate w-full text-center">{topThree[1].name}</p>
                <p className="text-xs font-black text-[#064e3b]">{topThree[1].completedKm}k</p>
                <div className="w-full bg-slate-100 h-16 rounded-t-xl mt-2 flex items-center justify-center">
                  <Medal className="w-6 h-6 text-slate-300" />
                </div>
              </motion.div>
            )}

            {/* 1st Place */}
            {topThree[0] && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="flex flex-col items-center flex-1 max-w-[120px] -mt-4"
              >
                <div className="relative mb-2">
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2">
                    <Trophy className="w-6 h-6 text-yellow-500 animate-bounce" />
                  </div>
                  <img src={topThree[0].avatar} className="w-20 h-20 rounded-full border-4 border-yellow-400 object-cover shadow-lg" />
                  <div className="absolute -bottom-1 -right-1 bg-yellow-400 w-8 h-8 rounded-full flex items-center justify-center text-xs font-black text-white border-2 border-white">1</div>
                </div>
                <p className="text-xs font-black text-slate-800 truncate w-full text-center">{topThree[0].name}</p>
                <p className="text-sm font-black text-[#064e3b]">{topThree[0].completedKm}k</p>
                <div className="w-full bg-yellow-50 h-24 rounded-t-xl mt-2 flex items-center justify-center border-x border-t border-yellow-100">
                  <Medal className="w-8 h-8 text-yellow-500" />
                </div>
              </motion.div>
            )}

            {/* 3rd Place */}
            {topThree[2] && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
                className="flex flex-col items-center flex-1 max-w-[100px]"
              >
                <div className="relative mb-2">
                  <img src={topThree[2].avatar} className="w-14 h-14 rounded-full border-4 border-orange-200 object-cover" />
                  <div className="absolute -bottom-1 -right-1 bg-orange-200 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black text-orange-600 border-2 border-white">3</div>
                </div>
                <p className="text-[10px] font-bold text-slate-800 truncate w-full text-center">{topThree[2].name}</p>
                <p className="text-xs font-black text-[#064e3b]">{topThree[2].completedKm}k</p>
                <div className="w-full bg-slate-100 h-12 rounded-t-xl mt-2 flex items-center justify-center">
                  <Medal className="w-6 h-6 text-orange-300" />
                </div>
              </motion.div>
            )}
          </div>
        )}

        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {restOfRunners.map((runner, idx) => (
              <motion.div 
                layout
                key={runner.userId} 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: idx * 0.05 }}
                className="flex items-center gap-3 p-2 rounded-2xl hover:bg-lime-50/50 transition-colors"
              >
                <span className="text-sm font-black text-slate-300 w-4">{idx + 4}</span>
                <img src={runner.avatar} className="w-10 h-10 rounded-full object-cover bg-slate-100 border border-lime-100" />
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-800 truncate">{runner.name}</p>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${runner.progressPercent}%` }}
                      transition={{ duration: 1, delay: 0.5 + idx * 0.05 }}
                      className="bg-[#064e3b] h-full" 
                    />
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-slate-800">{runner.completedKm}<span className="text-[10px] text-slate-400 ml-0.5">k</span></p>
                  <p className="text-[8px] font-bold text-slate-400 uppercase">{runner.progressPercent.toFixed(0)}%</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {leaderboard.length === 0 && <p className="text-center text-xs text-slate-400 py-4 font-bold uppercase tracking-widest">Chưa có dữ liệu lượt chạy</p>}
        </div>

        {leaderboard.length > 10 && (
          <button 
            onClick={() => setShowAllLeaderboard(!showAllLeaderboard)}
            className="w-full mt-6 pt-4 border-t border-lime-50 flex items-center justify-center gap-2 text-[#064e3b] font-black text-[10px] uppercase tracking-widest hover:text-lime-600 transition-colors"
          >
            {showAllLeaderboard ? (
              <>Thu gọn <ChevronUp className="w-3 h-3" /></>
            ) : (
              <>Xem tất cả {leaderboard.length} thành viên <ChevronDown className="w-3 h-3" /></>
            )}
          </button>
        )}
      </section>
    </div>
  );
};

export default HomeTab;
