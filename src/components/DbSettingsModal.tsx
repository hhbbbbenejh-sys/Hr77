/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Database, 
  Check, 
  X, 
  Copy, 
  RefreshCw, 
  Info, 
  Server, 
  ExternalLink,
  ChevronDown,
  ChevronUp,
  AlertCircle
} from 'lucide-react';
import { DBConfig } from '../types';

interface DbSettingsModalProps {
  dbStatus: DBConfig & { schemaSql: string };
  onClose: () => void;
  onRefresh: () => Promise<void>;
}

export default function DbSettingsModal({
  dbStatus,
  onClose,
  onRefresh
}: DbSettingsModalProps) {

  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; error?: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [showSql, setShowSql] = useState(false);

  const handleCopySql = () => {
    navigator.clipboard.writeText(dbStatus.schemaSql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/db-test', { method: 'POST' });
      const data = await res.json();
      setTestResult({
        success: data.success,
        error: data.error
      });
      if (data.success) {
        await onRefresh();
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        error: err.message || 'حدث خطأ غير متوقع أثناء محاولة الاتصال بالخادم.'
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 backdrop-blur-xs" dir="rtl">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl max-w-2xl w-full p-6 space-y-6 text-right animate-in fade-in duration-200">
        
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b border-gray-100">
          <h3 className="text-lg font-bold text-gray-900 font-sans flex items-center gap-2">
            <Database className="text-indigo-600" />
            <span>إعداد ومراقبة قاعدة بيانات Supabase PostgreSQL</span>
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
            <X size={20} />
          </button>
        </div>

        {/* Current Connection Status Box */}
        <div className={`p-5 rounded-2xl border flex items-start gap-4 ${
          dbStatus.isConnected 
            ? 'bg-emerald-50 text-emerald-900 border-emerald-100' 
            : 'bg-rose-50 text-rose-900 border-rose-100'
        }`}>
          <div className={`p-3 rounded-xl ${dbStatus.isConnected ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>
            <Server size={24} />
          </div>
          <div className="space-y-1.5 flex-1">
            <h4 className="font-extrabold text-sm">
              الحالة الحالية: {dbStatus.isConnected ? 'متصل بقاعدة البيانات السحابية (Supabase) بنجاح' : 'غير متصل بقاعدة البيانات السحابية'}
            </h4>
            <p className="text-xs opacity-90 leading-relaxed">
              {dbStatus.isConnected 
                ? 'النظام يعمل الآن بالكامل على قاعدة بياناتك الحية في Supabase. يتم قراءة وحفظ وتحديث الموظفين، الحضور والانصراف، الإجازات ومسيرات الرواتب مباشرة وفورياً في السحاب.' 
                : 'تحذير: لا توجد قاعدة بيانات متصلة حالياً. يجب عليك إدخال رابط الاتصال SUPABASE_DB_URL في لوحة المتغيرات السرية (Secrets) وتحديث الاتصال لتتمكن من استخدام النظام.'}
            </p>
            {dbStatus.error && (
              <p className="text-xs text-rose-700 font-mono font-bold mt-1.5 bg-rose-50/50 p-2 rounded-lg border border-rose-100/30">
                خطأ الاتصال الحالي: {dbStatus.error}
              </p>
            )}
          </div>
        </div>

        {/* Setup Guide */}
        <div className="space-y-3 bg-slate-50/50 p-5 rounded-2xl border border-slate-100">
          <h4 className="font-bold text-sm text-gray-800 flex items-center gap-1.5">
            <Info size={16} className="text-indigo-600" />
            <span>كيفية ضبط وإعداد اتصال قاعدة البيانات؟</span>
          </h4>
          <ol className="list-decimal list-inside text-xs text-gray-600 space-y-2 leading-relaxed">
            <li>
              أنشئ مشروعاً مجانياً على موقع{' '}
              <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline font-bold inline-flex items-center gap-0.5">
                Supabase.com <ExternalLink size={10} />
              </a>.
            </li>
            <li>
              اذهب إلى <strong>Project Settings</strong> ثم <strong>Database</strong> وانسخ رابط الاتصال من قسم <strong>Connection String (URI)</strong>.
            </li>
            <li>
              افتح لوحة <strong>Secrets</strong> في نافذة AI Studio وأضف المتغير <code>SUPABASE_DB_URL</code> وضع قيمة الرابط به.
            </li>
            <li>
              <strong>الترحيل والتحديث التلقائي:</strong> بمجرد ربط المتغير، سيقوم الخادم تلقائياً وبأمان بتشغيل الهجرات (Migrations) وتأسيس كافة الجداول، العلاقات، والفهارس والبيانات الأولية في قاعدة بيانات Supabase دون أي تدخل يدوي منك نهائياً!
            </li>
          </ol>
        </div>

        {/* SQL Script Accordion */}
        <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
          <button 
            onClick={() => setShowSql(!showSql)}
            className="w-full bg-slate-50 p-3.5 flex justify-between items-center hover:bg-slate-100 transition-colors"
          >
            <span className="font-bold text-gray-700">مخطط وجداول قاعدة البيانات (مُدارة وتُنفذ تلقائياً عبر الهجرات السحابية)</span>
            {showSql ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {showSql && (
            <div className="p-4 bg-slate-900 text-slate-100 font-mono space-y-3">
              <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                <span className="text-[10px] text-slate-400">مخطط PostgreSQL الحالي المطبق عبر Migration</span>
                <button 
                  onClick={handleCopySql}
                  className="flex items-center gap-1 hover:text-indigo-400 transition-colors text-xs font-bold"
                >
                  {copied ? (
                    <>
                      <Check size={12} className="text-emerald-400" />
                      <span className="text-emerald-400">تم النسخ!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={12} />
                      <span>نسخ المخطط للاطلاع</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="max-h-40 overflow-y-auto text-[10px] leading-relaxed select-all">
                {dbStatus.schemaSql}
              </pre>
            </div>
          )}
        </div>

        {/* Action Bar */}
        <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
          
          <button
            onClick={handleTestConnection}
            disabled={isTesting}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold py-2 px-4 rounded-xl text-xs transition-all flex items-center gap-1.5"
          >
            {isTesting ? <RefreshCw className="animate-spin" size={14} /> : <Database size={14} />}
            <span>اختبار وتحديث حالة الاتصال</span>
          </button>

          <button
            onClick={onClose}
            className="bg-slate-100 hover:bg-slate-200 text-gray-700 font-semibold py-2 px-5 rounded-xl text-xs transition-all"
          >
            إغلاق
          </button>
        </div>

        {/* Test Result Indicator */}
        {testResult && (
          <div className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
            testResult.success 
              ? 'bg-emerald-50 text-emerald-800 border-emerald-100' 
              : 'bg-rose-50 text-rose-800 border-rose-100'
          }`}>
            {testResult.success ? <Check size={16} /> : <AlertCircle size={16} />}
            <span>
              {testResult.success 
                ? 'رائع! تم الاتصال بنجاح بقاعدة البيانات الحية ومزامنة الجداول تلقائياً!' 
                : `فشل الاتصال: ${testResult.error || 'الرابط غير صحيح أو الصلاحيات ناقصة.'}`}
            </span>
          </div>
        )}

      </div>
    </div>
  );
}
