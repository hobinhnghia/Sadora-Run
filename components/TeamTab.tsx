
import React, { useState, useEffect } from 'react';
import { Target, Users2, ShieldCheck, Activity, Trophy, Swords, TrendingUp, Medal } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { Team } from '../types';

const TeamTab: React.FC = () => {
  const [teamStats, setTeamStats] = useState<Record<string, any>>({
    [Team.TEAM_A]: { total_completed: 0, total_target: 0, member_count: 0, progress_percent: 0 },
    [Team.TEAM_B]: { total_completed: 0, total_target: 0, member_count: 0, progress_percent: 0 },
    [Team.TEAM_C]: { total_completed: 0, total_target: 0, member_count: 0, progress_percent: 0 }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    
    const channel = (supabase as any).channel('team_aggregation_realtime')
      .on('postgres_changes', { event: '*', table: 'runs' }, () => fetchStats())
      .on('postgres_changes', { event: '*', table: 'users' }, () => fetchStats())
      .subscribe();
      
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchStats = async () => {
    try {
      const { data, error } = await supabase
        .from('user_totals')
        .select('team, target_km, completed_km');

      if (error) throw error;

      if (data) {
        const aggregation = data.reduce((acc: any, curr: any) => {
          const team = curr.team;
          if (team && acc[team]) {
            acc[team].total_completed += curr.completed_km || 0;
            acc[team].total_target += curr.target_km || 0;
            acc[team].member_count += 1;
          }
          return acc;
        }, {
          [Team.TEAM_A]: { total_completed: 0, total_target: 0, member_count: 0 },
          [Team.TEAM_B]: { total_completed: 0, total_target: 0, member_count: 0 },
          [Team.TEAM_C]: { total_completed: 0, total_target: 0, member_count: 0 }
        });

        Object.keys(aggregation).forEach(key => {
          const team = aggregation[key];
          team.progress_percent = team.total_target > 0 
            ? (team.total_completed / team.total_target) * 100 
            : 0;
          
          team.total_completed = Math.round(team.total_completed * 10) / 10;
          team.total_target = Math.round(team.total_target * 10) / 10;
        });

        setTeamStats(aggregation);
      }
    } catch (err) {
      console.error('Error calculating team stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const teams = [
    { 
      id: Team.TEAM_A, 
      name: 'Đội Xanh', 
      data: teamStats[Team.TEAM_A], 
      color: 'bg-[#064e3b]', 
      text: 'text-lime-300',
      activeBorder: 'border-[#064e3b]',
      badgeColor: 'bg-[#064e3b] text-[#bef264]',
      lightBg: 'bg-emerald-50',
      icon: <Users2 className="w-6 h-6 text-lime-300" />,
      delay: 0.1
    },
    { 
      id: Team.TEAM_B, 
      name: 'Đội Đỏ', 
      data: teamStats[Team.TEAM_B], 
      color: 'bg-[#7f1d1d]', 
      text: 'text-rose-200',
      activeBorder: 'border-[#7f1d1d]',
      badgeColor: 'bg-[#7f1d1d] text-[#fca5a5]',
      lightBg: 'bg-rose-50',
      icon: <Users2 className="w-6 h-6 text-rose-200" />,
      delay: 0.2
    },
    { 
      id: Team.TEAM_C, 
      name: 'Đội Tím', 
      data: teamStats[Team.TEAM_C], 
      color: 'bg-[#581c87]', 
      text: 'text-purple-200',
      activeBorder: 'border-[#581c87]',
      badgeColor: 'bg-[#581c87] text-[#d8b4fe]',
      lightBg: 'bg-purple-50',
      icon: <Users2 className="w-6 h-6 text-purple-200" />,
      delay: 0.3
    }
  ];

  const sortedTeams = [...teams].sort((a, b) => b.data.total_completed - a.data.total_completed);
  const leadingTeam = sortedTeams[0];
  const isDraw = sortedTeams[0].data.total_completed === sortedTeams[1].data.total_completed;

  const totalClubKm = Object.values(teamStats).reduce((sum: number, t: any) => sum + t.total_completed, 0);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Activity className="w-8 h-8 text-[#064e3b] animate-spin opacity-20" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24">
      <motion.header 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center pt-6"
      >
        <div className="inline-flex items-center gap-2 bg-lime-100 text-[#064e3b] px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest mb-3 border border-lime-200">
          <Swords className="w-3 h-3" /> Đấu trường SARC
        </div>
        <h2 className="text-4xl font-black text-slate-800 uppercase tracking-tighter leading-none mb-2">Tam Hùng Tranh Bá</h2>
        <p className="text-slate-500 font-bold text-sm">Cuộc đua khốc liệt giữa ba thế lực</p>
      </motion.header>

      {/* Battlefield Summary Card */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-[2.5rem] p-8 border border-lime-100 shadow-xl relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 p-8 opacity-5">
          <Trophy className="w-32 h-32 text-[#064e3b]" />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="text-center md:text-left">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Tổng quãng đường CLB</p>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-black text-slate-800 tracking-tighter">{Math.round(totalClubKm as number)}</span>
              <span className="text-xl font-black text-slate-400 uppercase">km</span>
            </div>
          </div>

          <div className="flex flex-col items-center md:items-end gap-2">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${isDraw ? 'bg-slate-100' : leadingTeam.color}`}>
                {isDraw ? <Activity className="w-6 h-6 text-slate-400" /> : <Medal className={`w-6 h-6 ${leadingTeam.text}`} />}
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Đang dẫn đầu</p>
                <p className="text-xl font-black text-slate-800 uppercase tracking-tighter">
                  {isDraw ? "Đang giằng co" : leadingTeam.name}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-lime-50 grid grid-cols-3 gap-4">
          {sortedTeams.map((t, i) => (
            <div key={t.id} className="text-center">
              <div className={`w-full h-1 rounded-full mb-2 ${t.color} opacity-20`} />
              <p className="text-[9px] font-black text-slate-400 uppercase mb-1">{t.name}</p>
              <p className="text-sm font-black text-slate-800">{t.data.total_completed}k</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Team Cards Grid */}
      <div className="grid grid-cols-1 gap-6">
        {teams.map((t) => {
          const isLeading = leadingTeam.id === t.id && !isDraw;
          return (
            <motion.div 
              key={t.id} 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: t.delay }}
              className={`bg-white rounded-[2.5rem] p-6 border-2 transition-all relative overflow-hidden group ${isLeading ? `${t.activeBorder} shadow-2xl scale-[1.02]` : 'border-lime-100 shadow-sm'}`}
            >
              {isLeading && (
                <div className="absolute top-0 right-0 p-6">
                  <motion.div 
                    animate={{ rotate: [0, 10, -10, 0] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                  >
                    <Trophy className={`w-12 h-12 opacity-10 ${t.text.replace('text-', 'text-')}`} />
                  </motion.div>
                </div>
              )}

              <div className="flex justify-between items-start mb-8">
                <div className="flex items-center gap-4">
                  <div className={`p-4 rounded-[1.5rem] shadow-inner ${t.color}`}>
                    {t.icon}
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-slate-800 tracking-tighter">{t.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <Users2 className="w-3 h-3 text-slate-400" />
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-tight">{t.data.member_count} Chiến binh</p>
                    </div>
                  </div>
                </div>
                {isLeading && (
                  <div className={`${t.badgeColor} px-4 py-1.5 rounded-full text-[10px] font-black uppercase flex items-center gap-1.5 shadow-md`}>
                    <ShieldCheck className="w-3.5 h-3.5" /> Thống trị
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className={`${t.lightBg} rounded-3xl p-5 transition-transform group-hover:scale-105 duration-300`}>
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="w-3 h-3 text-slate-400" />
                    <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Đã chạy</p>
                  </div>
                  <p className="text-3xl font-black text-slate-800 tracking-tighter">{t.data.total_completed}<span className="text-sm ml-1 text-slate-400">km</span></p>
                </div>
                <div className="bg-slate-50 rounded-3xl p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="w-3 h-3 text-slate-400" />
                    <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Mục tiêu</p>
                  </div>
                  <p className="text-3xl font-black text-slate-800 tracking-tighter">{t.data.total_target}<span className="text-sm ml-1 text-slate-400">km</span></p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-end">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tiến độ hoàn thành</p>
                  <p className="text-xl font-black text-slate-800 tracking-tighter">{t.data.progress_percent.toFixed(1)}%</p>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-4 p-1 overflow-hidden shadow-inner">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, t.data.progress_percent)}%` }}
                    transition={{ duration: 1.5, ease: "easeOut", delay: t.delay + 0.2 }}
                    className={`h-full rounded-full shadow-lg ${t.color}`} 
                  />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default TeamTab;
