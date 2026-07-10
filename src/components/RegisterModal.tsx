/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, UserPlus, AlertCircle, FileText, Mail, Loader2, Info } from 'lucide-react';
import * as api from '../lib/api';

interface RegisterModalProps {
  onClose: () => void;
  onSuccess: (msg: string) => void;
}

export default function RegisterModal({ onClose, onSuccess }: RegisterModalProps) {
  const [employeeCode, setEmployeeCode] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [email, setEmail] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Simple validations
    if (!employeeCode.trim() || !nationalId.trim() || !email.trim()) {
      setError('يرجى ملء جميع الحقول المطلوبة لتفعيل الحساب.');
      return;
    }

    if (nationalId.trim().length !== 14 || isNaN(Number(nationalId.trim()))) {
      setError('الرقم القومي المصري يجب أن يتكون من 14 رقماً بالضبط.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.registerEmployeeAccount({
        employee_code: employeeCode.trim(),
        national_id: nationalId.trim(),
        email: email.trim()
      });

      if (res.success) {
        onSuccess(res.message);
        onClose();
      } else {
        setError(res.message || 'حدث خطأ غير متوقع أثناء تفعيل الحساب.');
      }
    } catch (err: any) {
      setError(err.message || 'فشل الاتصال بالخادم. يرجى التحقق من المدخلات والمحاولة لاحقاً.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs" dir="rtl" id="register_employee_modal">
      <div className="w-full max-w-md bg-white border border-slate-200 text-slate-900 rounded-3xl p-6 shadow-2xl relative max-h-[95vh] overflow-y-auto space-y-5">
        
        {/* Header */}
        <div className="flex justify-between items-start border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <UserPlus size={20} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 font-sans">إنشاء وتفعيل حساب موظف جديد</h2>
              <p className="text-xs text-slate-500">الخدمة الذاتية الفورية لتفعيل حسابات الموظفين</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Warning Badge */}
        <div className="bg-blue-50 border border-blue-200 p-3.5 rounded-xl flex gap-3 text-blue-900 text-xs leading-relaxed">
          <Info size={18} className="shrink-0 text-blue-600 mt-0.5" />
          <span>
            يرجى إدخال البيانات المعتمدة في دليل الموظفين لتفعيل الحساب فوراً. سيقوم النظام بمطابقة كود الموظف والرقم القومي، وسيتم استخدام بريدك الإلكتروني كاسم مستخدم لتسجيل الدخول.
          </span>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl flex items-center gap-2.5 text-rose-700 text-xs font-semibold">
            <AlertCircle size={16} className="shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Employee Code */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <FileText size={14} className="text-indigo-600" />
              رقم الموظف (Employee ID) <span className="text-rose-500">*</span>
            </label>
            <input 
              type="text" 
              value={employeeCode}
              onChange={(e) => setEmployeeCode(e.target.value)}
              placeholder="مثال: EMP-1001"
              className="w-full bg-white border border-slate-300 focus:border-indigo-600 focus:outline-hidden py-2.5 px-3.5 rounded-xl text-xs font-mono text-slate-900 placeholder-slate-400"
              required
            />
          </div>

          {/* National ID */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <FileText size={14} className="text-indigo-600" />
              الرقم القومي (14 رقماً) <span className="text-rose-500">*</span>
            </label>
            <input 
              type="text" 
              value={nationalId}
              onChange={(e) => setNationalId(e.target.value)}
              placeholder="مثال: 29501010123456"
              maxLength={14}
              className="w-full bg-white border border-slate-300 focus:border-indigo-600 focus:outline-hidden py-2.5 px-3.5 rounded-xl text-xs font-mono text-slate-900 placeholder-slate-400"
              required
            />
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Mail size={14} className="text-indigo-600" />
              البريد الإلكتروني للولوج والتواصل <span className="text-rose-500">*</span>
            </label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full bg-white border border-slate-300 focus:border-indigo-600 focus:outline-hidden py-2.5 px-3.5 rounded-xl text-xs font-mono text-left text-slate-900 placeholder-slate-400"
              required
            />
          </div>

          <div className="flex gap-3 justify-end pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="bg-slate-100 hover:bg-slate-200 text-xs text-slate-700 font-bold py-2.5 px-5 rounded-xl transition-all border border-slate-200 cursor-pointer"
            >
              إلغاء الأمر
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-500 text-xs text-white font-bold py-2.5 px-6 rounded-xl transition-all shadow-md shadow-indigo-600/10 flex items-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  جاري تفعيل الحساب...
                </>
              ) : (
                'إنشاء حساب'
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
