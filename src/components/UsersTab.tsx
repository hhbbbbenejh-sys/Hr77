/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  ShieldAlert, 
  Key, 
  UserX, 
  UserCheck, 
  Edit3, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  X,
  Lock,
  Mail,
  RefreshCw,
  User
} from 'lucide-react';
import * as api from '../lib/api';

interface UserAccount {
  id: string;
  email: string;
  name: string;
  role: string;
  employee_id: string | null;
  is_active: boolean;
  created_at?: string;
  employee_code?: string;
  department?: string;
  position?: string;
}

export default function UsersTab() {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [activeModal, setActiveModal] = useState<'resetPassword' | 'changeUsername' | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserAccount | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAllUsers();
      setUsers(data);
    } catch (err: any) {
      setError('فشل في تحميل حسابات المستخدمين: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Filter users based on search term
  const filteredUsers = users.filter(u => {
    const term = searchTerm.toLowerCase();
    return (
      u.name.toLowerCase().includes(term) ||
      u.email.toLowerCase().includes(term) ||
      (u.employee_code && u.employee_code.toLowerCase().includes(term)) ||
      (u.department && u.department.toLowerCase().includes(term)) ||
      u.role.toLowerCase().includes(term)
    );
  });

  const handleToggleStatus = async (user: UserAccount) => {
    setError(null);
    setSuccessMsg(null);
    const targetStatus = !user.is_active;
    
    // Prevent disabling self
    const meStr = sessionStorage.getItem('alquds_hr_user');
    if (meStr) {
      const me = JSON.parse(meStr);
      if (me.id === user.id) {
        setError('لا يمكنك تعطيل حسابك الشخصي النشط حالياً.');
        return;
      }
    }

    try {
      const res = await api.updateUserStatus(user.id, targetStatus);
      if (res.success) {
        setSuccessMsg(res.message);
        // update local list
        setUsers(users.map(u => u.id === user.id ? { ...u, is_active: targetStatus } : u));
      } else {
        setError(res.message || 'فشل تحديث حالة الحساب.');
      }
    } catch (err: any) {
      setError(err.message || 'خطأ في الاتصال بالخادم.');
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !newPassword) return;

    if (newPassword.length < 6) {
      setError('يجب أن تتكون كلمة المرور من 6 خانات على الأقل.');
      return;
    }

    setModalLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await api.updateUserPassword(selectedUser.id, newPassword);
      if (res.success) {
        setSuccessMsg(`تم إعادة تعيين كلمة مرور المستخدم (${selectedUser.name}) بنجاح.`);
        setActiveModal(null);
        setNewPassword('');
        setSelectedUser(null);
      } else {
        setError(res.message);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setModalLoading(false);
    }
  };

  const handleChangeUsernameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !newUsername) return;

    setModalLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await api.updateUserUsername(selectedUser.id, newUsername);
      if (res.success) {
        setSuccessMsg(`تم تعديل اسم مستخدم الحساب إلى (${newUsername}) بنجax.`);
        // Update local list
        setUsers(users.map(u => u.id === selectedUser.id ? { ...u, email: newUsername } : u));
        setActiveModal(null);
        setNewUsername('');
        setSelectedUser(null);
      } else {
        setError(res.message);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setModalLoading(false);
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'owner':
        return <span className="px-2 py-1 text-[10px] font-bold rounded-md bg-rose-50 text-rose-700 border border-rose-200">مدير النظام الكامل</span>;
      case 'hr':
        return <span className="px-2 py-1 text-[10px] font-bold rounded-md bg-amber-50 text-amber-700 border border-amber-200">مسؤول HR</span>;
      case 'employee':
        return <span className="px-2 py-1 text-[10px] font-bold rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">موظف بالشركة</span>;
      default:
        return <span className="px-2 py-1 text-[10px] font-bold rounded-md bg-slate-50 text-slate-700 border border-slate-200">{role}</span>;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300" id="users_tab_view">
      
      {/* Title & Info */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Users className="text-indigo-600" size={24} />
            <span>إدارة الحسابات وصلاحيات النظام (User Accounts)</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">تتبع وتعديل صلاحيات الدخول، تعيين كلمات المرور، وتفعيل/تعطيل الحسابات للموظفين والمسؤولين.</p>
        </div>
        <button 
          onClick={fetchUsers}
          className="self-start flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-xs text-white font-bold rounded-xl transition-all shadow-xs cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>تحديث القائمة</span>
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl flex items-center gap-2.5 text-rose-700 text-xs font-semibold">
          <AlertCircle size={16} className="shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-center gap-2.5 text-emerald-700 text-xs font-semibold">
          <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Control Panel / Search */}
      <div className="p-5 bg-white border border-slate-200 rounded-2xl flex flex-col md:flex-row gap-4 items-center justify-between shadow-xs">
        <div className="relative w-full md:w-96">
          <input 
            type="text" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ابحث بالاسم، كود الموظف، البريد، أو القسم..."
            className="w-full bg-white border border-slate-300 focus:border-indigo-600 focus:outline-hidden py-2.5 pr-10 pl-4 rounded-xl text-xs text-slate-900 placeholder-slate-400"
          />
          <Search className="absolute right-3.5 top-3.5 text-slate-400" size={16} />
        </div>

        <div className="flex gap-2 text-xs font-bold text-slate-600 bg-slate-50 py-2 px-4 rounded-xl border border-slate-200 shrink-0">
          <span>إجمالي الحسابات: {users.length}</span>
          <span className="text-slate-300">|</span>
          <span className="text-emerald-600">النشط: {users.filter(u => u.is_active).length}</span>
          <span className="text-slate-300">|</span>
          <span className="text-rose-600">المعطل: {users.filter(u => !u.is_active).length}</span>
        </div>
      </div>

      {/* Grid or Table of users */}
      {loading ? (
        <div className="flex flex-col items-center justify-center p-20 space-y-4 bg-white border border-slate-200 rounded-2xl">
          <Loader2 className="animate-spin text-indigo-600" size={40} />
          <p className="text-xs text-slate-500 font-bold">جاري تحميل وتزامن حسابات المستخدمين...</p>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="p-16 bg-white border border-slate-200 rounded-2xl text-center space-y-3">
          <Users className="mx-auto text-slate-400" size={32} />
          <h3 className="text-sm font-bold text-slate-800">لم يتم العثور على أي حسابات</h3>
          <p className="text-xs text-slate-500">لا توجد حسابات مستخدمين تطابق معايير البحث الحالية.</p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-2xl bg-white shadow-xs">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-700 border-b border-slate-200 font-extrabold uppercase tracking-wider">
              <tr>
                <th className="p-4">المستخدم</th>
                <th className="p-4">كود الموظف</th>
                <th className="p-4">اسم الدخول (Username)</th>
                <th className="p-4">الدور الوظيفي (Role)</th>
                <th className="p-4">القسم والوظيفة</th>
                <th className="p-4">تفعيل الحساب</th>
                <th className="p-4 text-center">إجراءات التحكم</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white text-slate-800">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/80 transition-all">
                  <td className="p-4 font-bold text-slate-900 flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-mono text-[10px] font-bold">
                      {user.name.split(' ').slice(0, 2).map(n => n[0]).join('')}
                    </div>
                    <span>{user.name}</span>
                  </td>
                  <td className="p-4 font-mono font-bold text-slate-600">
                    {user.employee_code || <span className="text-slate-400 text-[10px]">غير مرتبط (نظام)</span>}
                  </td>
                  <td className="p-4 font-mono text-indigo-600 font-bold">
                    {user.email}
                  </td>
                  <td className="p-4">
                    {getRoleBadge(user.role)}
                  </td>
                  <td className="p-4 text-slate-600">
                    {user.position ? (
                      <div className="space-y-0.5">
                        <p className="text-slate-800 font-semibold">{user.position}</p>
                        <p className="text-[10px] text-slate-500">{user.department}</p>
                      </div>
                    ) : (
                      <span className="text-slate-400 text-[10px]">-</span>
                    )}
                  </td>
                  <td className="p-4">
                    <button
                      onClick={() => handleToggleStatus(user)}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold border transition-all cursor-pointer ${
                        user.is_active 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' 
                          : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                      }`}
                    >
                      {user.is_active ? 'نشط / مفعل' : 'معطل / موقوف'}
                    </button>
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2 justify-center">
                      <button
                        onClick={() => {
                          setSelectedUser(user);
                          setNewPassword('');
                          setActiveModal('resetPassword');
                        }}
                        title="إعادة تعيين كلمة المرور"
                        className="p-1.5 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-100 transition-all cursor-pointer"
                      >
                        <Key size={14} />
                      </button>
                      <button
                        onClick={() => {
                          setSelectedUser(user);
                          setNewUsername(user.email);
                          setActiveModal('changeUsername');
                        }}
                        title="تغيير اسم المستخدم"
                        className="p-1.5 bg-amber-50 text-amber-700 border border-amber-100 rounded-lg hover:bg-amber-100 transition-all cursor-pointer"
                      >
                        <Edit3 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODALS */}
      
      {/* 1. RESET PASSWORD MODAL */}
      {activeModal === 'resetPassword' && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs" dir="rtl">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-5 text-slate-900 space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-start pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Key className="text-indigo-600" size={18} />
                <h3 className="font-extrabold text-sm text-slate-900 font-sans">إعادة تعيين كلمة المرور</h3>
              </div>
              <button onClick={() => setActiveModal(null)} className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors">
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              قم بتعديل أو تعيين كلمة المرور الجديدة للمستخدم <strong className="text-slate-900 font-extrabold">({selectedUser.name})</strong>:
            </p>

            <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">كلمة المرور الجديدة</label>
                <div className="relative">
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="أدخل كلمة مرور جديدة"
                    className="w-full bg-white border border-slate-300 focus:border-indigo-600 focus:outline-hidden py-2 px-3 rounded-lg text-xs font-mono text-slate-900 placeholder-slate-400"
                    required
                  />
                  <Lock className="absolute right-3 top-3 text-slate-400" size={14} />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-xs text-slate-700 font-bold rounded-lg border border-slate-200"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-xs text-white rounded-lg font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/10 cursor-pointer"
                >
                  {modalLoading && <Loader2 size={12} className="animate-spin" />}
                  <span>حفظ التغييرات</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. CHANGE USERNAME MODAL */}
      {activeModal === 'changeUsername' && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs" dir="rtl">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-5 text-slate-900 space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-start pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Edit3 className="text-amber-600" size={18} />
                <h3 className="font-extrabold text-sm text-slate-900 font-sans">تغيير اسم المستخدم (Username)</h3>
              </div>
              <button onClick={() => setActiveModal(null)} className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors">
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              أدخل اسم المستخدم (أو معرف الدخول) الجديد للموظف <strong className="text-slate-900 font-extrabold">({selectedUser.name})</strong>:
            </p>

            <form onSubmit={handleChangeUsernameSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">اسم المستخدم المقترح</label>
                <div className="relative">
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="مثال: code_name"
                    className="w-full bg-white border border-slate-300 focus:border-indigo-600 focus:outline-hidden py-2 px-3 rounded-lg text-xs font-mono text-slate-900 placeholder-slate-400"
                    required
                  />
                  <User className="absolute right-3 top-3 text-slate-400" size={14} />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-xs text-slate-700 font-bold rounded-lg border border-slate-200"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-xs text-white rounded-lg font-bold flex items-center gap-1.5 shadow-md shadow-amber-600/10 cursor-pointer"
                >
                  {modalLoading && <Loader2 size={12} className="animate-spin" />}
                  <span>حفظ التغيير</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
