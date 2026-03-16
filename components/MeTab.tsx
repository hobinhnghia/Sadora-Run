
import React, { useState, useEffect, useRef } from 'react';
// Added AlertCircle and Camera to the import list from lucide-react
import { Calendar, Plus, History, LogIn, UserCircle, Settings, Edit2, Check, X, ShieldCheck, Eye, EyeOff, Users, Activity, Target, Footprints, TrendingUp, Zap, KeyRound, Mail, ArrowLeft, AlertCircle, Camera } from 'lucide-react';
import { Team, UserProfile } from '../types';
import { supabase } from '../lib/supabase';

interface MeTabProps {
  isAuthenticated: boolean;
  user: UserProfile | null;
  setUser: (user: UserProfile) => void;
  userId?: string;
  isResettingPassword?: boolean;
  setIsResettingPassword?: (val: boolean) => void;
}

const MeTab: React.FC<MeTabProps> = ({ 
  isAuthenticated, 
  user, 
  setUser, 
  userId, 
  isResettingPassword, 
  setIsResettingPassword 
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [isSetupDone, setIsSetupDone] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editData, setEditData] = useState({ name: '', avatar_url: '' });
  const [formData, setFormData] = useState({ target: '', team: '' as Team | '' });
  const [runLog, setRunLog] = useState({ date: new Date().toISOString().split('T')[0], distance: '', pace: '' });
  const [recentRuns, setRecentRuns] = useState<any[]>([]);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [personalTotals, setPersonalTotals] = useState<any>(null);
  const [totalRunCount, setTotalRunCount] = useState(0);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [setupError, setSetupError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Utility to format YYYY-MM-DD to dd/mm/yyyy
  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  };

  useEffect(() => {
    if (user) {
      setEditData({ name: user.name || '', avatar_url: user.avatar_url || '' });
      setIsSetupDone(!!user.team);
      fetchUserRuns();
      fetchPersonalProgress();
      if (user.team) {
        fetchTeamMembersProgress(user.team);
      }
    } else {
      setIsSetupDone(false);
    }
  }, [user]);

  const fetchUserRuns = async () => {
    if (!userId) return;
    const { data } = await supabase
      .from('runs')
      .select('*')
      .eq('user_id', userId)
      .order('run_date', { ascending: false })
      .limit(5);
    if (data) setRecentRuns(data);
  };

  const fetchPersonalProgress = async () => {
    if (!userId) return;
    try {
      const { data: totalsData } = await supabase
        .from('user_totals')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (totalsData) {
        setPersonalTotals(totalsData);
      }

      const { count } = await supabase
        .from('runs')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);
      
      setTotalRunCount(count || 0);
    } catch (err) {
      console.error('Error fetching personal progress:', err);
    }
  };

  const fetchTeamMembersProgress = async (teamName: string) => {
    try {
      const { data } = await supabase
        .from('user_totals')
        .select('*')
        .eq('team', teamName)
        .order('completed_km', { ascending: false });
      
      if (data) {
        setTeamMembers(data);
      }
    } catch (err) {
      console.error('Error fetching team progress:', err);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode !== 'signup') {
      setAuthMode('signup');
      setAuthError('');
      setSuccessMessage('');
      return;
    }
    setLoading(true);
    setAuthError('');
    const { error } = await supabase.auth.signUp({ 
      email, 
      password,
      options: {
        data: {
          name: name
        }
      }
    });
    if (error) setAuthError(error.message);
    else {
      setSuccessMessage('Đăng ký thành công! Vui lòng kiểm tra email để xác nhận (nếu có) hoặc đăng nhập.');
      setAuthMode('signin');
    }
    setLoading(false);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode !== 'signin') {
      setAuthMode('signin');
      setAuthError('');
      setSuccessMessage('');
      return;
    }
    setLoading(true);
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
    setLoading(false);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setAuthError('Vui lòng nhập email để khôi phục mật khẩu.');
      return;
    }
    setLoading(true);
    setAuthError('');
    setSuccessMessage('');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'https://sadorarun.space/reset-password'
    });
    if (error) {
      setAuthError(error.message);
    } else {
      setSuccessMessage('Link đặt lại mật khẩu đã được gửi vào email của bạn. Vui lòng kiểm tra hộp thư!');
    }
    setLoading(false);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) {
      setAuthError('Vui lòng nhập mật khẩu mới.');
      return;
    }
    setLoading(true);
    setAuthError('');
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setAuthError(error.message);
    } else {
      setToastMessage('Đổi mật khẩu thành công!');
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
      if (setIsResettingPassword) setIsResettingPassword(false);
      setAuthMode('signin');
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError('');
    setLoading(true);

    try {
      // 1. Verify session again to be absolutely sure we have a valid auth user
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      }

      const currentUserId = session.user.id;
      const targetKm = parseFloat(formData.target);

      if (isNaN(targetKm) || targetKm <= 0) {
        throw new Error('Mục tiêu km không hợp lệ.');
      }

      if (!formData.team) {
        throw new Error('Vui lòng chọn đội của bạn.');
      }

      // 2. Prepare the update object
      const displayName = user?.name || name || `Runner_${currentUserId.slice(0, 4)}`;
      
      const updates = {
        id: currentUserId,
        name: displayName,
        target_km: targetKm,
        team: formData.team as Team,
        avatar_url: user?.avatar_url || '',
        created_at: user?.created_at || new Date().toISOString(),
      };

      console.log('Attempting to upsert user profile:', updates);

      // 3. Perform the upsert
      const { data, error: upsertError } = await supabase
        .from('users')
        .upsert(updates)
        .select()
        .single();

      if (upsertError) {
        console.error('Upsert error details:', upsertError);
        // Specifically handle the foreign key error if it happens
        if (upsertError.code === '23503') {
          throw new Error('Lỗi xác thực: Tài khoản chưa sẵn sàng. Vui lòng thử đăng xuất và đăng nhập lại.');
        }
        throw upsertError;
      }

      console.log('Profile setup successful:', data);

      // 4. Update local state
      if (setUser) {
        setUser(data);
      }
      setIsSetupDone(true);

    } catch (err: any) {
      console.error('Setup error:', err);
      setSetupError(err.message || 'Có lỗi xảy ra khi lưu thông tin. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleRunLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!runLog.distance || !runLog.pace || !runLog.date || !userId) return;
    
    setLoading(true);
    const { error } = await supabase.from('runs').insert({
      user_id: userId,
      run_date: runLog.date,
      distance_km: parseFloat(runLog.distance),
      pace: runLog.pace
    });

    if (!error) {
      setToastMessage('Ghi nhận lượt chạy thành công!');
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
      setRunLog({ date: new Date().toISOString().split('T')[0], distance: '', pace: '' });
      fetchUserRuns();
      fetchPersonalProgress();
      if (user?.team) fetchTeamMembersProgress(user.team);
    }
    setLoading(false);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user && userId) {
      setLoading(true);
      const { error } = await supabase.from('users').update({
        name: editData.name,
        avatar_url: editData.avatar_url
      }).eq('id', userId);

      if (!error) {
        setUser({ ...user, name: editData.name, avatar_url: editData.avatar_url });
        setIsEditingProfile(false);
        setToastMessage('Cập nhật hồ sơ thành công!');
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
      } else {
        setAuthError(error.message);
      }
      setLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) { // 2MB limit for base64
        setAuthError('Ảnh quá lớn. Vui lòng chọn ảnh dưới 2MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditData({ ...editData, avatar_url: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  if (!isAuthenticated && !isResettingPassword) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in duration-300">
        <div className="bg-[#064e3b] p-4 rounded-3xl mb-6 shadow-xl">
          {authMode === 'forgot' ? (
            <KeyRound className="w-12 h-12 text-[#bef264]" />
          ) : (
            <UserCircle className="w-12 h-12 text-[#bef264]" />
          )}
        </div>
        
        <div className="mb-4">
          <p className="text-[#064e3b] font-bold text-sm uppercase tracking-widest mb-1">
            {authMode === 'signin' ? 'Chào mừng bạn quay lại!' : 
             authMode === 'signup' ? 'Gia nhập cộng đồng!' : 
             'Khôi phục tài khoản'}
          </p>
          <h2 className="text-3xl font-black text-slate-800">
            {authMode === 'forgot' ? 'Quên mật khẩu' : 'Gia nhập SARC'}
          </h2>
          {authMode === 'forgot' && (
            <p className="text-xs text-slate-500 font-medium mt-2 max-w-[240px] mx-auto">
              Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu của bạn.
            </p>
          )}
        </div>

        <form className="w-full space-y-4 mt-2" onSubmit={authMode === 'forgot' ? handleForgotPassword : (authMode === 'signin' ? handleSignIn : handleSignUp)}>
          {authMode === 'signup' && (
            <div className="relative">
              <input 
                type="text" 
                placeholder="Họ và tên" 
                value={name} 
                onChange={e => setName(e.target.value)}
                className="w-full bg-white border border-lime-200 rounded-2xl py-3.5 px-4 outline-none focus:ring-2 focus:ring-[#064e3b] transition-all pl-11"
                required
              />
              <UserCircle className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            </div>
          )}
          
          <div className="relative">
            <input 
              type="email" 
              placeholder="Email của bạn" 
              value={email} 
              onChange={e => setEmail(e.target.value)}
              className="w-full bg-white border border-lime-200 rounded-2xl py-3.5 px-4 outline-none focus:ring-2 focus:ring-[#064e3b] transition-all pl-11"
              required
            />
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          </div>
          
          {authMode !== 'forgot' && (
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                placeholder="Mật khẩu" 
                value={password} 
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-white border border-lime-200 rounded-2xl py-3.5 px-4 outline-none focus:ring-2 focus:ring-[#064e3b] transition-all pl-11"
                required
              />
              <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#064e3b] transition-colors"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          )}

          {authMode === 'signin' && (
            <div className="flex justify-end px-1">
              <button 
                type="button" 
                onClick={() => { setAuthMode('forgot'); setAuthError(''); setSuccessMessage(''); }}
                className="text-[10px] font-bold text-slate-400 hover:text-[#064e3b] uppercase tracking-wider"
              >
                Quên mật khẩu?
              </button>
            </div>
          )}

          {authError && (
            <div className="bg-red-50 border border-red-100 rounded-xl p-3 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <p className="text-red-500 text-[10px] font-bold uppercase tracking-tight text-left leading-tight">{authError}</p>
            </div>
          )}

          {successMessage && (
            <div className="bg-lime-50 border border-lime-100 rounded-xl p-3 flex items-center gap-2">
              <Check className="w-4 h-4 text-[#064e3b] shrink-0" />
              <p className="text-[#064e3b] text-[10px] font-bold uppercase tracking-tight text-left leading-tight">{successMessage}</p>
            </div>
          )}

          <div className="space-y-3 pt-2">
            <button 
              type="submit"
              disabled={loading} 
              className="w-full bg-[#064e3b] text-[#bef264] font-black py-4 rounded-2xl shadow-lg uppercase text-xs tracking-widest active:scale-95 transition-all disabled:opacity-50"
            >
              {loading ? 'Đang xử lý...' : (authMode === 'signin' ? 'Đăng nhập' : authMode === 'signup' ? 'Đăng ký' : 'Gửi yêu cầu')}
            </button>
            
            {authMode !== 'forgot' ? (
              <button 
                type="button"
                onClick={() => {
                  setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
                  setAuthError('');
                  setSuccessMessage('');
                }}
                className="w-full text-[#064e3b] font-black py-2 text-[10px] uppercase tracking-widest"
              >
                {authMode === 'signin' ? 'Chưa có tài khoản? Đăng ký ngay' : 'Đã có tài khoản? Đăng nhập ngay'}
              </button>
            ) : (
              <button 
                type="button"
                onClick={() => { setAuthMode('signin'); setAuthError(''); setSuccessMessage(''); }}
                className="w-full flex items-center justify-center gap-2 text-[#064e3b] font-black py-2 text-[10px] uppercase tracking-widest"
              >
                <ArrowLeft className="w-3 h-3" /> Quay lại đăng nhập
              </button>
            )}
          </div>
        </form>
      </div>
    );
  }

  if (isResettingPassword) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in duration-300">
        <div className="bg-[#064e3b] p-4 rounded-3xl mb-6 shadow-xl">
          <ShieldCheck className="w-12 h-12 text-[#bef264]" />
        </div>
        
        <div className="mb-4">
          <p className="text-[#064e3b] font-bold text-sm uppercase tracking-widest mb-1">Bảo mật tài khoản</p>
          <h2 className="text-3xl font-black text-slate-800">Đặt lại mật khẩu</h2>
          <p className="text-xs text-slate-500 font-medium mt-2 max-w-[240px] mx-auto">
            Nhập mật khẩu mới cho tài khoản của bạn.
          </p>
        </div>

        <form className="w-full space-y-4 mt-2" onSubmit={handleUpdatePassword}>
          <div className="relative">
            <input 
              type={showPassword ? "text" : "password"} 
              placeholder="Mật khẩu mới" 
              value={newPassword} 
              onChange={e => setNewPassword(e.target.value)}
              className="w-full bg-white border border-lime-200 rounded-2xl py-3.5 px-4 outline-none focus:ring-2 focus:ring-[#064e3b] transition-all"
            />
            <button 
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#064e3b] transition-colors"
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          {authError && (
            <div className="bg-red-50 border border-red-100 rounded-xl p-3 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <p className="text-red-500 text-[10px] font-bold uppercase tracking-tight text-left leading-tight">{authError}</p>
            </div>
          )}

          <div className="space-y-3 pt-2">
            <button 
              type="submit"
              disabled={loading} 
              className="w-full bg-[#064e3b] text-[#bef264] font-black py-4 rounded-2xl shadow-lg uppercase text-xs tracking-widest active:scale-95 transition-all disabled:opacity-50"
            >
              {loading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
            </button>
            <button 
              type="button"
              onClick={() => { if (setIsResettingPassword) setIsResettingPassword(false); setAuthMode('signin'); }}
              className="w-full flex items-center justify-center gap-2 text-slate-400 font-black py-2 text-[10px] uppercase tracking-widest"
            >
              Hủy bỏ
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (!isSetupDone) {
    return (
      <div className="animate-in fade-in slide-in-from-right-4 duration-500">
        <h2 className="text-2xl font-black text-slate-800 mb-6 uppercase tracking-tighter">Hoàn thiện hồ sơ</h2>
        <form onSubmit={handleSetupSubmit} className="space-y-6">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-lime-100">
            <label className="block text-xs font-black text-slate-400 uppercase mb-2">Mục tiêu (km/tháng)</label>
            <input 
              type="number" required placeholder="50" value={formData.target}
              onChange={e => {
                setFormData({...formData, target: e.target.value});
                setSetupError('');
              }}
              className="w-full bg-lime-50/50 border-none rounded-2xl py-4 px-4 text-lg font-bold focus:ring-2 focus:ring-[#064e3b]" 
            />
          </div>
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-lime-100">
            <label className="block text-xs font-black text-slate-400 uppercase mb-4">Chọn đội</label>
            <div className="grid grid-cols-3 gap-3">
              <button type="button" onClick={() => {
                setFormData({...formData, team: Team.TEAM_A});
                setSetupError('');
              }}
                className={`py-4 rounded-2xl font-black text-[10px] transition-all ${formData.team === Team.TEAM_A ? 'bg-[#064e3b] text-[#bef264] shadow-lg' : 'bg-lime-50/50 text-slate-400'}`}>ĐỘI XANH</button>
              <button type="button" onClick={() => {
                setFormData({...formData, team: Team.TEAM_B});
                setSetupError('');
              }}
                className={`py-4 rounded-2xl font-black text-[10px] transition-all ${formData.team === Team.TEAM_B ? 'bg-[#fca5a5] text-[#7f1d1d] border border-[#7f1d1d]/10 shadow-lg' : 'bg-lime-50/50 text-slate-400'}`}>ĐỘI ĐỎ</button>
              <button type="button" onClick={() => {
                setFormData({...formData, team: Team.TEAM_C});
                setSetupError('');
              }}
                className={`py-4 rounded-2xl font-black text-[10px] transition-all ${formData.team === Team.TEAM_C ? 'bg-[#a855f7] text-white border border-[#581c87]/10 shadow-lg' : 'bg-lime-50/50 text-slate-400'}`}>ĐỘI TÍM</button>
            </div>
          </div>
          
          {setupError && (
            <div className="bg-red-50 border border-red-100 rounded-2xl p-4 flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
              <p className="text-red-600 text-xs font-bold uppercase tracking-tight leading-tight">{setupError}</p>
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading} 
            className="w-full bg-[#064e3b] text-[#bef264] font-black py-4 rounded-3xl shadow-xl uppercase tracking-widest text-sm active:scale-95 transition-all disabled:opacity-50"
          >
            {loading ? 'Đang lưu...' : 'Bắt đầu ngay'}
          </button>

          <div className="pt-4 text-center">
            <button 
              type="button"
              onClick={handleLogout}
              className="text-slate-400 font-bold text-[10px] uppercase tracking-widest hover:text-red-500 transition-colors"
            >
              Đăng xuất & Thoát
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24">
      {showToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-max">
          <div className="bg-[#064e3b] text-white px-6 py-3 rounded-full flex items-center gap-2 shadow-2xl animate-in fade-in slide-in-from-top-2">
            <ShieldCheck className="w-5 h-5 text-lime-400" />
            <span className="font-bold text-sm whitespace-nowrap">{toastMessage}</span>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden border-4 border-white shadow-lg bg-slate-100">
              <img src={user?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`} className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-slate-800">{user?.name}</h2>
                <button onClick={() => setIsEditingProfile(!isEditingProfile)} className="p-1 text-[#064e3b] hover:bg-lime-100 rounded-lg transition-colors"><Edit2 className="w-4 h-4" /></button>
              </div>
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest ${
                user?.team === Team.TEAM_A ? 'bg-[#064e3b] text-[#bef264]' : 
                user?.team === Team.TEAM_B ? 'bg-[#fca5a5] text-[#7f1d1d]' : 
                'bg-[#a855f7] text-white'
              }`}>{user?.team}</span>
            </div>
          </div>
          <button onClick={handleLogout} className="p-2 bg-white text-slate-400 rounded-full border border-lime-100 hover:text-red-500 transition-colors shadow-sm"><Settings className="w-5 h-5" /></button>
        </div>

        {isEditingProfile && (
          <form onSubmit={handleUpdateProfile} className="bg-white rounded-3xl p-5 border border-lime-100 shadow-sm space-y-3 animate-in fade-in slide-in-from-top-2">
            <div>
               <label className="block text-[10px] font-black text-slate-400 uppercase mb-1 px-1">Tên hiển thị</label>
               <input type="text" value={editData.name} onChange={e => setEditData({...editData, name: e.target.value})} placeholder="Nhập tên..." className="w-full bg-lime-50/50 rounded-xl py-2.5 px-3 text-sm font-bold border-none outline-none focus:ring-1 focus:ring-[#064e3b]" />
            </div>
            <div>
               <label className="block text-[10px] font-black text-slate-400 uppercase mb-1 px-1">Ảnh đại diện</label>
               <div className="flex gap-2">
                 <input type="text" value={editData.avatar_url} onChange={e => setEditData({...editData, avatar_url: e.target.value})} placeholder="URL hoặc tải ảnh lên..." className="flex-1 bg-lime-50/50 rounded-xl py-2.5 px-3 text-sm font-bold border-none outline-none focus:ring-1 focus:ring-[#064e3b]" />
                 <button 
                  type="button" 
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-lime-100 text-[#064e3b] p-2.5 rounded-xl hover:bg-lime-200 transition-colors"
                  title="Tải ảnh lên"
                 >
                   <Camera className="w-5 h-5" />
                 </button>
               </div>
               <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileSelect} accept="image/*" />
            </div>
            <div className="flex gap-2 pt-1">
              <button 
                type="submit" 
                disabled={loading}
                className="flex-1 bg-[#064e3b] text-[#bef264] py-3 rounded-xl text-xs font-black uppercase tracking-widest shadow-md disabled:opacity-50"
              >
                {loading ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        )}
      </div>

      <section className="bg-white rounded-[2rem] p-6 shadow-sm border border-lime-100 overflow-hidden relative">
        <div className="absolute top-0 right-0 p-4 opacity-5">
          <Activity className="w-24 h-24 text-[#064e3b]" />
        </div>
        <div className="relative z-10">
          <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-tighter">
            <TrendingUp className="w-5 h-5 text-[#064e3b]" /> Tiến độ cá nhân
          </h3>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-lime-50/50 rounded-2xl p-4 border border-lime-100/50">
              <div className="flex items-center gap-2 mb-1">
                <Footprints className="w-3 h-3 text-[#064e3b]" />
                <p className="text-[10px] text-slate-400 uppercase font-black tracking-tight">Số lần chạy</p>
              </div>
              <p className="text-xl font-black text-slate-800">{totalRunCount} <span className="text-[10px] text-slate-400">lần</span></p>
            </div>
            
            <div className="bg-lime-50/50 rounded-2xl p-4 border border-lime-100/50">
              <div className="flex items-center gap-2 mb-1">
                <Target className="w-3 h-3 text-[#064e3b]" />
                <p className="text-[10px] text-slate-400 uppercase font-black tracking-tight">Kế hoạch</p>
              </div>
              <p className="text-xl font-black text-slate-800">{user?.target_km || 0} <span className="text-[10px] text-slate-400">km</span></p>
            </div>
            
            <div className="bg-lime-50/50 rounded-2xl p-4 border border-lime-100/50">
              <div className="flex items-center gap-2 mb-1">
                <ShieldCheck className="w-3 h-3 text-[#064e3b]" />
                <p className="text-[10px] text-slate-400 uppercase font-black tracking-tight">Thực hiện</p>
              </div>
              <p className="text-xl font-black text-slate-800">{personalTotals?.completed_km || 0} <span className="text-[10px] text-slate-400">km</span></p>
            </div>
            
            <div className="bg-lime-50/50 rounded-2xl p-4 border border-lime-100/50">
              <div className="flex items-center gap-2 mb-1">
                <Zap className="w-3 h-3 text-[#064e3b]" />
                <p className="text-[10px] text-slate-400 uppercase font-black tracking-tight">Tỉ lệ</p>
              </div>
              <p className="text-xl font-black text-slate-800">
                {Math.round(personalTotals?.progress_percent || 0)}
                <span className="text-[10px] text-slate-400">%</span>
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2">
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div 
                className="bg-[#064e3b] h-full transition-all duration-1000 shadow-[0_0_10px_rgba(6,78,59,0.3)]"
                style={{ width: `${Math.min(100, personalTotals?.progress_percent || 0)}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-[2rem] p-6 shadow-sm border border-lime-100">
        <h3 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2 uppercase tracking-tighter"><Plus className="w-5 h-5 text-[#064e3b]" /> Ghi nhận lượt chạy</h3>
        <form onSubmit={handleRunLogSubmit} className="space-y-4">
          <input type="date" required value={runLog.date} onChange={e => setRunLog({...runLog, date: e.target.value})} className="w-full bg-lime-50/50 rounded-xl py-3 px-4 font-bold outline-none focus:ring-1 focus:ring-[#064e3b]" />
          <div className="grid grid-cols-2 gap-4">
            <input type="number" step="0.1" required placeholder="Số Km" value={runLog.distance} onChange={e => setRunLog({...runLog, distance: e.target.value})} className="w-full bg-lime-50/50 rounded-xl py-3 px-4 font-bold outline-none focus:ring-1 focus:ring-[#064e3b]" />
            <input type="text" required placeholder="Pace (5:30)" value={runLog.pace} onChange={e => setRunLog({...runLog, pace: e.target.value})} className="w-full bg-lime-50/50 rounded-xl py-3 px-4 font-bold outline-none focus:ring-1 focus:ring-[#064e3b]" />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-[#064e3b] text-[#bef264] font-black py-4 rounded-2xl shadow-lg uppercase text-xs tracking-widest active:scale-95 transition-all">Gửi kết quả</button>
        </form>
      </section>

      <section className="bg-white rounded-[2rem] p-6 shadow-sm border border-lime-100">
        <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-tighter"><History className="w-5 h-5 text-slate-400" /> Lịch sử chạy</h3>
        <div className="space-y-4">
          {recentRuns.map((run, idx) => (
            <div key={idx} className="flex items-center justify-between pb-4 border-b border-lime-50/50 last:border-0 last:pb-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-lime-50 rounded-xl flex items-center justify-center"><Calendar className="w-5 h-5 text-lime-600" /></div>
                <div>
                  <p className="text-sm font-bold text-slate-800">{formatDateDisplay(run.run_date)}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{run.pace} /km</p>
                </div>
              </div>
              <p className="text-lg font-black text-slate-800">{run.distance_km} <span className="text-xs font-bold text-slate-400 uppercase">km</span></p>
            </div>
          ))}
          {recentRuns.length === 0 && <p className="text-center text-xs font-bold text-slate-400 uppercase tracking-widest py-4">Chưa có lượt chạy nào</p>}
        </div>
      </section>

      {user?.team && (
        <section className="bg-white rounded-[2rem] p-6 shadow-sm border border-lime-100">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-black text-slate-800 flex items-center gap-2 uppercase tracking-tighter">
              <Users className="w-5 h-5 text-[#064e3b]" /> Thành viên {user.team}
            </h3>
            <span className="text-[10px] font-black bg-lime-100 text-[#064e3b] px-2 py-0.5 rounded-full">
              {teamMembers.length} THÀNH VIÊN
            </span>
          </div>
          <div className="space-y-4">
            {teamMembers.map((member) => (
              <div key={member.user_id} className="flex items-center gap-3">
                <img 
                  src={member.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.user_id}`} 
                  className="w-10 h-10 rounded-full object-cover bg-slate-50 border border-lime-50 shadow-sm"
                  alt={member.name}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-end mb-1">
                    <p className="text-sm font-bold text-slate-800 truncate pr-2">{member.name || 'Runner'}</p>
                    <p className="text-xs font-black text-[#064e3b] shrink-0">{member.completed_km}<span className="text-[10px] text-slate-400 ml-0.5 uppercase tracking-tighter">km</span></p>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-1000 ${
                        user.team === Team.TEAM_A ? 'bg-[#064e3b]' : 
                        user.team === Team.TEAM_B ? 'bg-[#fca5a5]' : 
                        'bg-[#a855f7]'
                      }`}
                      style={{ width: `${Math.min(100, member.progress_percent)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
            {teamMembers.length === 0 && (
              <p className="text-center text-xs font-bold text-slate-400 uppercase tracking-widest py-4">Chưa có thành viên nào trong đội</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
};

export default MeTab;
