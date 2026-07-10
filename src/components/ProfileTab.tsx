/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  User, Briefcase, DollarSign, Lock, Factory, Shield, 
  CheckCircle, AlertCircle, Phone, MapPin, Mail, Award, 
  Clock, Heart, CreditCard, Building, Layers
} from 'lucide-react';
import { motion } from 'motion/react';
import { Employee, AppUser } from '../types';
import * as api from '../lib/api';

interface ProfileTabProps {
  currentUser: AppUser;
  employees: Employee[];
}

export default function ProfileTab({ currentUser, employees }: ProfileTabProps) {
  // Find employee record associated with current user
  const emp = employees.find(e => e.id === currentUser.employee_id) || employees[0];

  // Password change form states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changeError, setChangeError] = useState('');
  const [changeSuccess, setChangeSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangeError('');
    setChangeSuccess('');

    if (newPassword !== confirmPassword) {
      setChangeError('كلمتا المرور الجديدتان غير متطابقتين.');
      return;
    }

    if (newPassword.length < 6) {
      setChangeError('يجب أن تتكون كلمة المرور الجديدة من 6 خانات على الأقل.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setChangeSuccess('تم تحديث كلمة المرور بنجاح.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setChangeError(err.message || 'فشل تحديث كلمة المرور. يرجى التحقق من كلمة المرور الحالية.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 text-right" dir="rtl" id="personal_profile_tab_container">
      
      {/* Header Banner */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 md:p-8 relative overflow-hidden shadow-xl">
        <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none">
          <div className="absolute top-[-50%] left-[-20%] w-[80%] h-[80%] rounded-full bg-indigo-500 blur-3xl"></div>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center overflow-hidden shadow-inner shrink-0">
              {emp?.photo_url ? (
                <img src={emp.photo_url} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <User size={48} className="text-indigo-400" />
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center flex-wrap gap-3">
                <h2 className="text-2xl font-black text-white tracking-tight">{emp ? (emp.name_ar || emp.name) : currentUser.name}</h2>
                <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                  {currentUser.role === 'owner' ? 'مدير النظام / مالك' : currentUser.role === 'hr' ? 'أخصائي الموارد البشرية' : 'موظف الشركة'}
                </span>
              </div>
              <p className="text-slate-400 text-xs font-mono">{emp?.name_en || 'System Administrator Account'}</p>
              
              {emp && (
                <div className="flex flex-wrap gap-3 text-xs text-slate-400 pt-1">
                  <span className="bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800/80 font-mono text-indigo-400 font-bold">
                    كود: {emp.employee_code}
                  </span>
                  {emp.position && (
                    <span className="bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800/80">
                      {emp.position}
                    </span>
                  )}
                  {emp.department && (
                    <span className="bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800/80">
                      {emp.department}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-2xl min-w-[180px] text-center">
            <p className="text-slate-500 text-[10px] uppercase font-bold tracking-wider font-mono">طبيعة الحساب</p>
            <p className="text-white text-base font-black mt-1 font-mono">{currentUser.role.toUpperCase()}</p>
            <div className="flex items-center justify-center gap-1.5 text-emerald-400 text-[11px] font-bold mt-2 bg-emerald-500/5 px-2.5 py-1 rounded-lg border border-emerald-500/10">
              <Shield size={12} />
              <span>تسجيل دخول آمن للمصنع</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column: Profile Detail tabs */}
        <div className="lg:col-span-2 space-y-8">
          
          {emp ? (
            <>
              {/* Personal Info Card */}
              <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6 shadow-md">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-900">
                  <div className="p-2 bg-indigo-500/10 rounded-xl text-indigo-400">
                    <User size={18} />
                  </div>
                  <h3 className="text-base font-bold text-white">البيانات التعريفية والشخصية للموظف</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5 text-sm">
                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">الاسم بالكامل (عربي)</span>
                    <span className="font-bold text-white block">{emp.name_ar || emp.name}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">الاسم بالكامل (English)</span>
                    <span className="font-mono text-slate-300 block">{emp.name_en || '---'}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">الرقم القومي (National ID)</span>
                    <span className="font-mono text-slate-300 block">{emp.national_id || '---'}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">رقم جواز السفر (Passport)</span>
                    <span className="font-mono text-slate-300 block">{emp.passport || '---'}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">الجنسية</span>
                    <span className="font-bold text-white block">{emp.nationality || 'مصر'}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">النوع / الجنس</span>
                    <span className="font-bold text-white block">{emp.gender === 'male' ? 'ذكر' : 'أنثى'}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">الحالة الاجتماعية</span>
                    <span className="font-bold text-white block">
                      {emp.marital_status === 'single' ? 'أعزب' : emp.marital_status === 'married' ? 'متزوج' : emp.marital_status === 'divorced' ? 'مطلق' : 'أرمل'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">تاريخ الميلاد</span>
                    <span className="font-mono text-slate-300 block">
                      {emp.birth_date ? new Date(emp.birth_date).toLocaleDateString('ar-EG') : '---'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">الديانة</span>
                    <span className="font-bold text-white block">{emp.religion === 'Muslim' ? 'مسلم' : emp.religion === 'Christian' ? 'مسيحي' : 'أخرى'}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">البريد الإلكتروني للعمل</span>
                    <span className="font-mono text-indigo-400 block">{emp.email || '---'}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">رقم الهاتف الجوال</span>
                    <span className="font-mono text-slate-300 block">{emp.phone || '---'}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">العنوان الوطني الحالي</span>
                    <span className="font-bold text-white block">{emp.address || '---'}</span>
                  </div>

                  <div className="md:col-span-2 bg-slate-900/40 border border-slate-800 p-4 rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                    <div className="space-y-1">
                      <span className="text-slate-500 text-xs block">اسم جهة اتصال الطوارئ</span>
                      <span className="font-bold text-white block">{emp.emergency_contact_name || '---'}</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-slate-500 text-xs block">رقم اتصال الطوارئ</span>
                      <span className="font-mono text-indigo-400 block">{emp.emergency_contact_phone || '---'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Employment Card */}
              <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6 shadow-md">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-900">
                  <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-400">
                    <Briefcase size={18} />
                  </div>
                  <h3 className="text-base font-bold text-white">تفاصيل التعيين والعلاقة التعاقدية</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5 text-sm">
                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">الشركة / المنشأة التابع لها</span>
                    <span className="font-bold text-white block">مصنع القدس للتقنيات البلاستيكية</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">الفرع الرئيسي / المصنع</span>
                    <span className="font-bold text-white block">فرع السادات الصناعي</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">الإدارة العامة</span>
                    <span className="font-bold text-white block">{emp.department || '---'}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">القسم الإداري / الورشة</span>
                    <span className="font-bold text-white block">{emp.department || 'الإنتاج والتشغيل'}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">المسمى الوظيفي المعتمد</span>
                    <span className="font-bold text-indigo-400 block">{emp.position || '---'}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">الدرجة الوظيفية</span>
                    <span className="font-bold text-white block">الدرجة الثانية</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">نوع الدوام التعاقدي</span>
                    <span className="font-bold text-white block">
                      {emp.employment_type === 'full-time' ? 'دوام كامل' : emp.employment_type === 'part-time' ? 'دوام جزئي' : 'عقد مؤقت'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs block">تاريخ المباشرة ومباشرة العمل</span>
                    <span className="font-mono text-slate-300 block">
                      {emp.join_date ? new Date(emp.join_date).toLocaleDateString('ar-EG') : '---'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Salary & Finance Info Card */}
              <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6 shadow-md">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-900">
                  <div className="p-2 bg-amber-500/10 rounded-xl text-amber-400">
                    <DollarSign size={18} />
                  </div>
                  <h3 className="text-base font-bold text-white">الهيكل المالي للراتب والحساب البنكي</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="bg-slate-900 p-4 rounded-2xl text-center">
                    <span className="text-slate-500 text-[10px] uppercase font-bold block">الراتب الأساسي</span>
                    <span className="font-black text-white text-lg font-mono mt-1 block">{(emp.basic_salary || emp.salary || 0).toLocaleString()}</span>
                    <span className="text-[10px] text-slate-400">جنيه مصري</span>
                  </div>

                  <div className="bg-slate-900 p-4 rounded-2xl text-center">
                    <span className="text-slate-500 text-[10px] uppercase font-bold block">إجمالي البدلات والمميزات</span>
                    <span className="font-black text-emerald-400 text-lg font-mono mt-1 block">
                      {((emp.housing_allowance || 0) + (emp.transport_allowance || 0) + (emp.food_allowance || 0) + (emp.mobile_allowance || 0) + (emp.bonus_allowance || 0)).toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-400">جنيه مصري</span>
                  </div>

                  <div className="bg-indigo-900/30 border border-indigo-500/15 p-4 rounded-2xl text-center">
                    <span className="text-indigo-300 text-[10px] uppercase font-bold block">صافي الراتب الشهري</span>
                    <span className="font-black text-white text-xl font-mono mt-1 block">
                      {((emp.net_salary || emp.basic_salary || emp.salary || 0)).toLocaleString()}
                    </span>
                    <span className="text-[10px] text-indigo-400">صافي مستحق</span>
                  </div>
                </div>

                <div className="border-t border-slate-900 pt-5 space-y-4">
                  <h4 className="text-xs font-bold text-slate-400">تفاصيل تحويل الراتب البنكي</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="space-y-1">
                      <span className="text-slate-500 text-xs block">اسم البنك المعتمد</span>
                      <span className="font-bold text-white block">{emp.bank_name || 'بنك مصر (الفرع الرئيسي)'}</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-slate-500 text-xs block">رقم الحساب البنكي (Account Number)</span>
                      <span className="font-mono text-slate-300 block">{emp.bank_account_no || '---'}</span>
                    </div>
                    <div className="md:col-span-2 space-y-1">
                      <span className="text-slate-500 text-xs block">رقم الحساب البنكي الدولي (IBAN)</span>
                      <span className="font-mono text-slate-300 block text-indigo-400">{emp.bank_iban || '---'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-slate-950 border border-slate-800 rounded-3xl p-8 text-center text-slate-400">
              <Shield size={32} className="mx-auto text-indigo-400 mb-3" />
              <p className="font-bold text-white text-sm">أنت مسجل كمسؤول نظام غير مرتبط بملف موظف.</p>
              <p className="text-xs mt-1">تستطيع إدارة كافة الشؤون، التعيينات، المرتبات، الإجازات والحضور للمؤسسة بكامل الصلاحيات.</p>
            </div>
          )}

        </div>

        {/* Right column: Password Change & Security */}
        <div className="space-y-8">
          
          {/* Change Password Card */}
          <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 shadow-md space-y-6">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-900">
              <div className="p-2 bg-indigo-500/10 rounded-xl text-indigo-400">
                <Lock size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">أمان الحساب</h3>
                <p className="text-[10px] text-slate-500 mt-0.5">تحديث كلمة المرور السرية الدورية</p>
              </div>
            </div>

            {changeError && (
              <div className="bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl flex items-center gap-2 text-rose-400 text-xs font-semibold">
                <AlertCircle size={15} className="shrink-0 text-rose-500" />
                <span>{changeError}</span>
              </div>
            )}

            {changeSuccess && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl flex items-center gap-2 text-emerald-400 text-xs font-semibold animate-scale-in">
                <CheckCircle size={15} className="shrink-0 text-emerald-500" />
                <span>{changeSuccess}</span>
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">كلمة المرور الحالية</label>
                <input 
                  type="password" 
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:outline-hidden py-2.5 px-3.5 rounded-xl text-xs text-white font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">كلمة المرور الجديدة</label>
                <input 
                  type="password" 
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:outline-hidden py-2.5 px-3.5 rounded-xl text-xs text-white font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">تأكيد كلمة المرور الجديدة</label>
                <input 
                  type="password" 
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:outline-hidden py-2.5 px-3.5 rounded-xl text-xs text-white font-mono"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/10 cursor-pointer"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Lock size={14} />
                    <span>تحديث كلمة المرور الآن</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Quick Security Rules */}
          <div className="bg-slate-950/40 border border-slate-900 rounded-3xl p-5 text-xs text-slate-400 space-y-3">
            <h4 className="font-bold text-slate-300 flex items-center gap-1.5">
              <Shield size={14} className="text-indigo-400" />
              <span>تعليمات حماية حساب الموظف</span>
            </h4>
            <ul className="list-disc list-inside space-y-1.5 leading-relaxed text-[11px] pr-2">
              <li>يرجى عدم مشاركة كلمة المرور مع أي زميل بالشركة.</li>
              <li>اختر كلمة مرور قوية تحتوي على أحرف وأرقام ورموز خاصة.</li>
              <li>يتم تجميد الحساب تلقائياً في حال إدخال كلمة المرور خاطئة لـ 5 مرات متتالية.</li>
              <li>النظام يراقب العمليات وجلسات الدخول النشطة لضمان النزاهة وسرية البيانات المالية.</li>
            </ul>
          </div>

        </div>

      </div>

    </div>
  );
}
