/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Calendar, 
  FileText, 
  DollarSign, 
  LayoutDashboard, 
  Database, 
  LogOut, 
  User, 
  Menu, 
  X,
  Lock,
  Factory,
  Mail,
  UserPlus,
  Palette,
  ShieldCheck,
  Shield,
  CheckCircle,
  AlertCircle,
  ChevronDown,
  Briefcase,
  GraduationCap,
  Laptop,
  Heart,
  Network,
  GitPullRequest,
  CheckSquare,
  Fingerprint
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Subcomponents
import Dashboard from './components/Dashboard';
import EmployeesTab from './components/EmployeesTab';
import AttendanceTab from './components/AttendanceTab';
import LeavesTab from './components/LeavesTab';
import PayrollTab from './components/PayrollTab';
import DbSettingsModal from './components/DbSettingsModal';
import RecruitmentTab from './components/RecruitmentTab';
import OnboardingTab from './components/OnboardingTab';
import TrainingTab from './components/TrainingTab';
import AssetsTab from './components/AssetsTab';
import MedicalTab from './components/MedicalTab';
import ContractsTab from './components/ContractsTab';
import WorkflowTab from './components/WorkflowTab';
import OrgStructureTab from './components/OrgStructureTab';
import ProfileTab from './components/ProfileTab';
import UsersTab from './components/UsersTab';
import RegisterModal from './components/RegisterModal';
import BiometricTab from './components/BiometricTab';

// Theme configuration
import { THEMES, getTheme } from './lib/themes';

// Types and API
import { Employee, Attendance, LeaveRequest, SalarySlip, AppUser, DBConfig } from './types';
import * as api from './lib/api';

export default function App() {
  
  // Theme state
  const [currentThemeId, setCurrentThemeId] = useState(localStorage.getItem('alquds_hr_theme') || 'blue');
  const theme = getTheme(currentThemeId);

  // App authentication state
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  
  // Registration state
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);

  // Primary Data State
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [salarySlips, setSalarySlips] = useState<SalarySlip[]>([]);
  
  // Configuration State
  const [dbStatus, setDbStatus] = useState<DBConfig & { schemaSql: string }>({
    isConnected: false,
    isSandboxFallback: false,
    schemaSql: ''
  });

  // Navigation and active date filters
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedMonth, setSelectedMonth] = useState(6); // Default June 
  const [selectedYear, setSelectedYear] = useState(2026);

  // UI state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Trigger brief alert notification
  const triggerNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  // 1. Initial configuration check & session restore on mount
  useEffect(() => {
    const checkSessionAndDb = async () => {
      try {
        // Fetch DB Status
        const statusRes = await api.getDbStatus();
        setDbStatus(statusRes);

        // Check token and restore session
        const storedToken = sessionStorage.getItem('alquds_hr_token');
        if (storedToken) {
          api.setAuthToken(storedToken);
          const meRes = await api.getMe();
          setCurrentUser(meRes.user);
          
          // Set start tab depending on role
          if (meRes.user.role === 'employee') {
            setActiveTab('dashboard');
          }
        }
      } catch (err) {
        console.warn('Session expired or DB offline:', err);
        sessionStorage.removeItem('alquds_hr_token');
      } finally {
        setIsAuthLoading(false);
      }
    };
    checkSessionAndDb();
  }, []);

  // 2. Load Core Data when user logs in or filters change
  const loadData = async () => {
    if (!currentUser) return;

    try {
      // 1. Fetch Employees (HR/Owner only)
      if (currentUser.role !== 'employee') {
        const empList = await api.getEmployees();
        setEmployees(empList);
      } else if (currentUser.employee_id) {
        // Employees can only fetch their own profile record
        const myEmp = await api.getEmployeeById(currentUser.employee_id);
        setEmployees([myEmp]);
      }

      // 2. Fetch Attendance for selected date (HR/Owner only)
      if (currentUser.role !== 'employee') {
        const attList = await api.getAttendance(selectedDate);
        setAttendance(attList);
      } else if (currentUser.employee_id) {
        // Employees get their full attendance log history
        const myAtt = await api.getEmployeeAttendance(currentUser.employee_id);
        setAttendance(myAtt);
      }

      // 3. Fetch Leaves
      const leavesList = await api.getLeaves();
      setLeaves(leavesList);

      // 4. Fetch Salaries for active period
      const salaryList = await api.getSalarySlips(selectedMonth, selectedYear);
      setSalarySlips(salaryList);

    } catch (err: any) {
      console.error('Error fetching data:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUser, selectedDate, selectedMonth, selectedYear]);

  // Refreshes the connection status
  const handleRefreshDbStatus = async () => {
    const statusRes = await api.getDbStatus();
    setDbStatus(statusRes);
    loadData();
  };

  // 3. Handlers for Actions

  // Employees CRUD
  const handleAddEmployee = async (emp: Omit<Employee, 'id'>) => {
    try {
      await api.createEmployee(emp);
      await loadData();
      triggerNotification('success', `تمت إضافة الموظف ${emp.name} وتخصيص الكود بنجاح.`);
    } catch (err: any) {
      triggerNotification('error', err.message || 'فشلت عملية إضافة الموظف.');
      throw err;
    }
  };

  const handleUpdateEmployee = async (id: string, emp: Partial<Employee>) => {
    try {
      await api.updateEmployee(id, emp);
      await loadData();
      triggerNotification('success', 'تم تعديل بيانات الموظف بنجاح.');
    } catch (err: any) {
      triggerNotification('error', err.message || 'فشلت عملية تحديث البيانات.');
      throw err;
    }
  };

  const handleDeleteEmployee = async (id: string) => {
    try {
      await api.deleteEmployee(id);
      await loadData();
      triggerNotification('success', 'تم حذف الموظف بنجاح من قاعدة البيانات.');
    } catch (err: any) {
      triggerNotification('error', err.message || 'فشل حذف الموظف لوجود قيود بقاعدة البيانات.');
      throw err;
    }
  };

  // Attendance Upsert
  const handleSaveAttendance = async (att: Omit<Attendance, 'id'>) => {
    try {
      await api.saveAttendance(att);
      // reload attendance
      const attList = await api.getAttendance(selectedDate);
      setAttendance(attList);
      triggerNotification('success', 'تم تسجيل وتحديث الحضور والانصراف للموظف.');
    } catch (err: any) {
      triggerNotification('error', err.message || 'حدث خطأ أثناء تسجيل حضور العامل.');
      throw err;
    }
  };

  // Leave Requests
  const handleCreateLeave = async (leave: Omit<LeaveRequest, 'id'>) => {
    try {
      await api.createLeave(leave);
      await loadData();
      triggerNotification('success', 'تم تقديم طلب الإجازة بنجاح وهو بانتظار الاعتماد.');
    } catch (err: any) {
      triggerNotification('error', err.message || 'فشل تقديم طلب الإجازة.');
      throw err;
    }
  };

  const handleUpdateLeaveStatus = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await api.updateLeaveStatus(id, status);
      await loadData();
      triggerNotification('success', `تم ${status === 'approved' ? 'قبول واعتماد' : 'رفض'} طلب الإجازة بنجاح.`);
    } catch (err: any) {
      triggerNotification('error', err.message || 'حدث خطأ أثناء تعديل حالة الطلب.');
      throw err;
    }
  };

  // Salary Slips
  const handleSaveSalarySlip = async (slip: Omit<SalarySlip, 'id'>) => {
    try {
      await api.saveSalarySlip(slip);
      // reload
      const salaryList = await api.getSalarySlips(selectedMonth, selectedYear);
      setSalarySlips(salaryList);
      triggerNotification('success', 'تم تعديل وحفظ مسير الراتب لهذا الشهر.');
    } catch (err: any) {
      triggerNotification('error', err.message || 'فشل تحديث الراتب.');
      throw err;
    }
  };

  const handleUpdateSalaryStatus = async (id: string, status: 'approved' | 'paid') => {
    try {
      await api.updateSalaryStatus(id, status);
      // reload
      const salaryList = await api.getSalarySlips(selectedMonth, selectedYear);
      setSalarySlips(salaryList);
      triggerNotification('success', status === 'paid' ? 'تم تأكيد تحويل الراتب بنجاح!' : 'تم اعتماد الكشف ماليًا.');
    } catch (err: any) {
      triggerNotification('error', err.message || 'فشل اعتماد حالة الكشف.');
      throw err;
    }
  };

  // LOGIN SUBMIT
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!loginEmail || !loginPassword) {
      setLoginError('يرجى كتابة البريد الإلكتروني وكلمة المرور.');
      return;
    }

    try {
      const res = await api.login(loginEmail, loginPassword);
      setCurrentUser(res.user);
      triggerNotification('success', `مرحباً بك مجدداً ${res.user.name}`);
    } catch (err: any) {
      setLoginError(err.message || 'فشل الاتصال بالخادم أو كلمة المرور خاطئة.');
    }
  };

  // LOGOUT
  const handleLogout = () => {
    api.logout();
    setCurrentUser(null);
    setActiveTab('dashboard');
    triggerNotification('success', 'تم تسجيل الخروج بنجاح. يومك سعيد!');
  };

  // Helper Quick Logins to let evaluators test all interfaces instantly
  const handleQuickLogin = (email: string, pass: string) => {
    setLoginEmail(email);
    setLoginPassword(pass);
    setLoginError('');
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-4" dir="rtl">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-bold text-slate-700">جاري تحميل نظام مصنع القدس للموارد البشرية...</p>
      </div>
    );
  }

  // ----------------------------------------------------
  // RENDER: LOGIN GATE
  // ----------------------------------------------------
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4 text-right relative overflow-hidden" dir="rtl" id="login_screen">
        
        {/* Abstract background graphics representing enterprise precision */}
        <div className="absolute top-0 left-0 w-full h-full opacity-30 pointer-events-none">
          <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-indigo-100 blur-3xl"></div>
          <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-emerald-100 blur-3xl"></div>
        </div>

        <div className="w-full max-w-md bg-white p-8 rounded-3xl border border-slate-200 shadow-xl space-y-8 relative z-10">
          
          {/* Logo and Branding */}
          <div className="text-center space-y-3">
            <div className="w-16 h-16 bg-gradient-to-tr from-indigo-600 to-indigo-500 rounded-2xl flex items-center justify-center text-white mx-auto shadow-lg shadow-indigo-500/10">
              <Factory size={32} />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-extrabold text-slate-900 font-sans tracking-tight">مصنع القدس للتقنيات البلاستيكية</h1>
              <p className="text-indigo-600 text-xs font-bold uppercase tracking-wider font-mono">HR Enterprise Solution</p>
              <p className="text-slate-500 text-[11px]">منظومة الموارد البشرية وشؤون الموظفين والرواتب المدمجة</p>
            </div>
          </div>

          {loginError && (
            <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl flex items-center gap-2.5 text-rose-600 text-xs font-semibold">
              <AlertCircle size={16} className="shrink-0 text-rose-500" />
              <span>{loginError}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLoginSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">اسم المستخدم (Username)</label>
              <div className="relative">
                <input 
                  type="text" 
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="أدخل اسم المستخدم أو رقم الموظف (مثال: admin أو EMP-1001)"
                  className="w-full bg-white border border-slate-300 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-hidden py-3 pr-10 pl-4 rounded-xl text-xs transition-all text-right font-mono text-slate-900 placeholder-slate-500"
                  required
                />
                <User className="absolute right-3.5 top-3.5 text-slate-400" size={16} />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-slate-700">كلمة المرور السرية (Password)</label>
                <button 
                  type="button"
                  onClick={() => alert('لإعادة تعيين كلمة المرور الخاصة بك، يرجى التواصل مع مسؤول الموارد البشرية (HR) أو مدير النظام في مصنع القدس لتوليد وتعيين كلمة مرور جديدة لك.')}
                  className="text-[11px] text-indigo-600 hover:text-indigo-500 transition-colors font-bold"
                >
                  نسيت كلمة المرور؟
                </button>
              </div>
              <div className="relative">
                <input 
                  type="password" 
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white border border-slate-300 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-hidden py-3 pr-10 pl-4 rounded-xl text-xs transition-all text-right font-mono text-slate-900 placeholder-slate-500"
                  required
                />
                <Lock className="absolute right-3.5 top-3.5 text-slate-400" size={16} />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-4 rounded-xl text-xs transition-all shadow-lg shadow-indigo-600/10 active:scale-98 mt-2 cursor-pointer"
              id="btn_login_submit"
            >
              تسجيل الدخول الآمن للمنظومة
            </button>
          </form>

          <div className="border-t border-slate-200 pt-4 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => setIsRegisterOpen(true)}
              className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-indigo-600 hover:text-indigo-700 font-bold py-2.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              id="btn_trigger_register"
            >
              <UserPlus size={16} />
              <span>إنشاء وتفعيل حساب موظف جديد</span>
            </button>
          </div>

          <div className="text-center pt-1">
            <span className="text-[10px] text-slate-400 font-mono">
              Secured Connection &copy; 2026 Al Quds Technology
            </span>
          </div>

        </div>

        {isRegisterOpen && (
          <RegisterModal 
            onClose={() => setIsRegisterOpen(false)}
            onSuccess={(msg) => triggerNotification('success', msg)}
          />
        )}

      </div>
    );
  }

  // ----------------------------------------------------
  // RENDER: PRIMARY APP INTERFACE
  // ----------------------------------------------------
  return (
    <div className={`min-h-screen ${theme.bgMain} flex flex-col text-right font-sans transition-all duration-300`} dir="rtl" id="app_primary_layout">
      
      {/* Top Main Bar */}
      <header className={`z-30 sticky top-0 px-4 py-3 flex justify-between items-center border-b transition-all duration-300 ${
        currentThemeId === 'light' ? 'bg-white border-slate-200 text-slate-800 shadow-xs' : 'bg-slate-950 border-slate-900 text-white shadow-md'
      }`}>
        
        {/* Mobile menu toggle & brand */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className={`p-1.5 rounded-lg lg:hidden transition-colors ${currentThemeId === 'light' ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-slate-900 text-white'}`}
          >
            <Menu size={20} />
          </button>
          
          <div className="flex items-center gap-2">
            <div className={`w-10 h-10 ${theme.accent} rounded-xl flex items-center justify-center text-white shadow-xs`}>
              <Factory size={20} />
            </div>
            <div>
              <h1 className={`font-extrabold text-sm tracking-tight sm:text-base ${currentThemeId === 'light' ? 'text-slate-900' : 'text-white'}`}>مصنع القدس للتقنيات البلاستيكية</h1>
              <p className={`text-[9px] sm:text-[10px] ${currentThemeId === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>مدينة السادات - مصر | قسم شؤون العاملين والرواتب المدمجة</p>
            </div>
          </div>
        </div>

        {/* Database connectivity indicator & Profile badge */}
        <div className="flex items-center gap-3">
          
          {/* DB connection Status pill */}
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] sm:text-xs font-bold border transition-all ${
              dbStatus.isConnected 
                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20' 
                : 'bg-rose-500/10 text-rose-500 border-rose-500/20 hover:bg-rose-500/20'
            }`}
          >
            <Database size={12} />
            <span>{dbStatus.isConnected ? 'متصل بـ Supabase' : 'غير متصل بـ Supabase'}</span>
          </button>

          {/* Profile pill */}
          <div className={`flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-xs border ${
            currentThemeId === 'light' ? 'bg-slate-100 border-slate-200 text-slate-800' : 'bg-slate-900 border-slate-800 text-slate-100'
          }`}>
            <div className={`w-6.5 h-6.5 ${theme.accent} rounded-full flex items-center justify-center font-bold text-white uppercase text-[10px]`}>
              {currentUser.name.substring(0, 1)}
            </div>
            <div className="hidden sm:block text-right">
              <p className="font-extrabold">{currentUser.name}</p>
              <p className={`text-[9px] ${currentThemeId === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
                {currentUser.role === 'owner' ? 'مدير النظام الكامل' : currentUser.role === 'hr' ? 'مسؤول موارد بشرية HR' : 'موظف بالشركة'}
              </p>
            </div>
          </div>

          {/* Logout */}
          <button 
            onClick={handleLogout}
            className={`p-2 border rounded-xl transition-all ${
              currentThemeId === 'light' 
                ? 'bg-slate-100 hover:bg-rose-50 hover:text-rose-600 border-slate-200 hover:border-rose-200 text-slate-600' 
                : 'bg-slate-900 hover:bg-rose-950 text-slate-400 hover:text-rose-400 border-slate-800 hover:border-rose-900'
            }`}
            title="تسجيل الخروج"
          >
            <LogOut size={16} />
          </button>

        </div>
      </header>

      {/* Main split dashboard: Sidebar + Workspace Content */}
      <div className="flex flex-1 relative">
        
        {/* Navigation Sidebar */}
        <aside className={`${theme.bgSidebar} text-slate-300 w-64 border-l ${currentThemeId === 'light' ? 'border-slate-200' : 'border-slate-800/80'} flex flex-col justify-between absolute lg:sticky lg:top-[65px] lg:h-[calc(100vh-65px)] h-full z-40 transition-transform duration-300 ${
          isSidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}>
          
          <div className="p-4 space-y-5 flex-1 overflow-y-auto">
            
            <div className={`lg:hidden flex justify-between items-center pb-2 border-b ${currentThemeId === 'light' ? 'border-slate-200' : 'border-slate-800'}`}>
              <span className={`text-xs font-bold ${currentThemeId === 'light' ? 'text-indigo-600' : 'text-indigo-400'}`}>قائمة التنقل الرئيسي</span>
              <button onClick={() => setIsSidebarOpen(false)} className="text-slate-400 hover:text-slate-200">
                <X size={18} />
              </button>
            </div>

            {/* Navigation buttons */}
            <nav className="space-y-1.5">
              
              <button 
                onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'dashboard' ? `${theme.accent} text-white font-bold` : 'hover:bg-slate-800 text-slate-300'}`}
              >
                <LayoutDashboard size={18} />
                <span>لوحة القيادة والمؤشرات</span>
              </button>

              <button 
                onClick={() => { setActiveTab('profile'); setIsSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'profile' ? `${theme.accent} text-white font-bold` : 'hover:bg-slate-800 text-slate-300'}`}
              >
                <User size={18} />
                <span>ملفي الوظيفي والشخصي</span>
              </button>

              {/* Show only for HR/Owner */}
              {currentUser.role !== 'employee' && (
                <>
                  <button 
                    onClick={() => { setActiveTab('employees'); setIsSidebarOpen(false); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'employees' ? `${theme.accent} text-white font-bold` : 'hover:bg-slate-800 text-slate-300'}`}
                  >
                    <Users size={18} />
                    <span>دليل وقوة الموظفين</span>
                  </button>

                  <button 
                    onClick={() => { setActiveTab('attendance'); setIsSidebarOpen(false); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'attendance' ? `${theme.accent} text-white font-bold` : 'hover:bg-slate-800 text-slate-300'}`}
                  >
                    <Calendar size={18} />
                    <span>دفتر الحضور والانصراف</span>
                  </button>

                  <button 
                    onClick={() => { setActiveTab('users'); setIsSidebarOpen(false); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'users' ? `${theme.accent} text-white font-bold` : 'hover:bg-slate-800 text-slate-300'}`}
                  >
                    <ShieldCheck size={18} />
                    <span>صلاحيات وحسابات المستخدمين</span>
                  </button>
                </>
              )}

              {/* Employees can view their attendance logs here */}
              {currentUser.role === 'employee' && (
                <button 
                  onClick={() => { setActiveTab('attendance'); setIsSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'attendance' ? 'bg-indigo-600 text-white font-bold' : 'hover:bg-slate-800 text-slate-300'}`}
                >
                  <Calendar size={18} />
                  <span>تاريخ حضوري الفردي</span>
                </button>
              )}

              <button 
                onClick={() => { setActiveTab('leaves'); setIsSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'leaves' ? 'bg-indigo-600 text-white font-bold' : 'hover:bg-slate-800 text-slate-300'}`}
              >
                <FileText size={18} />
                <span>طلبات ومستندات الإجازات</span>
              </button>

              <button 
                onClick={() => { setActiveTab('payroll'); setIsSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'payroll' ? 'bg-indigo-600 text-white font-bold' : 'hover:bg-slate-800 text-slate-300'}`}
              >
                <DollarSign size={18} />
                <span>كشوف مسيرات الرواتب</span>
              </button>

              {/* ERP Enterprise Modules Header */}
              <div className="pt-4 pb-1 border-t border-slate-800/80">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">الوحدات المتقدمة (ERP)</span>
              </div>

              <button 
                onClick={() => { setActiveTab('org_structure'); setIsSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'org_structure' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-400'}`}
              >
                <Network size={16} />
                <span>الهيكل الإداري والمؤسسي</span>
              </button>

              {currentUser.role !== 'employee' && (
                <button 
                  onClick={() => { setActiveTab('biometric'); setIsSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'biometric' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-400'}`}
                >
                  <Fingerprint size={16} />
                  <span>أجهزة وبصمات الحضور</span>
                </button>
              )}

              <button 
                onClick={() => { setActiveTab('contracts'); setIsSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'contracts' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-400'}`}
              >
                <Briefcase size={16} />
                <span>إدارة العقود والأجور</span>
              </button>

              <button 
                onClick={() => { setActiveTab('workflow'); setIsSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'workflow' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-400'}`}
              >
                <GitPullRequest size={16} />
                <span>الموافقات وسلاسل الاعتماد</span>
              </button>

              <button 
                onClick={() => { setActiveTab('assets'); setIsSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'assets' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-400'}`}
              >
                <Laptop size={16} />
                <span>إدارة الأصول والعهدة</span>
              </button>

              <button 
                onClick={() => { setActiveTab('recruitment'); setIsSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'recruitment' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-400'}`}
              >
                <Users size={16} />
                <span>بوابة التوظيف والفرص</span>
              </button>

              <button 
                onClick={() => { setActiveTab('onboarding'); setIsSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'onboarding' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-400'}`}
              >
                <CheckSquare size={16} />
                <span>برنامج التهيئة والدمج</span>
              </button>

              <button 
                onClick={() => { setActiveTab('training'); setIsSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'training' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-400'}`}
              >
                <GraduationCap size={16} />
                <span>برامج التدريب والتأهيل</span>
              </button>

              <button 
                onClick={() => { setActiveTab('medical'); setIsSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'medical' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-400'}`}
              >
                <Heart size={16} />
                <span>الرعاية والتأمين الطبي</span>
              </button>

            </nav>
          </div>

          {/* Footer configuration buttons for DB */}
          <div className={`p-4 border-t ${currentThemeId === 'light' ? 'border-slate-200 bg-slate-100/50' : 'border-slate-800 bg-slate-950/20'} space-y-4`}>
            
            <div className="space-y-1.5">
              <label className={`text-[10px] font-extrabold flex items-center gap-1.5 ${currentThemeId === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
                <Palette size={13} className="text-indigo-400" />
                سمة النظام (System Theme)
              </label>
              <select
                value={currentThemeId}
                onChange={(e) => {
                  setCurrentThemeId(e.target.value);
                  localStorage.setItem('alquds_hr_theme', e.target.value);
                }}
                className={`w-full border rounded-xl text-xs py-2 px-2.5 transition-all focus:outline-hidden ${
                  currentThemeId === 'light' 
                    ? 'bg-white border-slate-300 text-slate-800 focus:border-indigo-600' 
                    : 'bg-slate-950 border-slate-800 text-slate-200 focus:border-indigo-500'
                }`}
              >
                {THEMES.map((t) => (
                  <option key={t.id} value={t.id} className="bg-slate-950 text-white">
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <button 
              onClick={() => { setIsSettingsOpen(true); setIsSidebarOpen(false); }}
              className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs border font-bold transition-all ${
                currentThemeId === 'light'
                  ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border-indigo-200 hover:border-indigo-300'
                  : 'bg-slate-800 text-indigo-400 border-slate-700/60 hover:bg-slate-700/50 hover:text-white'
              }`}
            >
              <Database size={14} />
              <span>ربط قاعدة بيانات Supabase</span>
            </button>
            <div className="text-center text-[10px] text-slate-500 font-mono">
              نسخة النظام: v1.0.0 (إنتاجية)
            </div>
          </div>

        </aside>

        {/* Outer overlay for mobile drawer */}
        {isSidebarOpen && (
          <div 
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/40 z-35 lg:hidden"
          ></div>
        )}

        {/* Main Content Pane */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          
          {/* Global connection status bar warning when disconnected */}
          {!dbStatus.isConnected && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-800 text-xs px-4 py-3 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-6" id="sandbox_banner">
              <p className="font-bold flex items-center gap-1.5">
                <AlertCircle size={16} className="text-rose-600 shrink-0" />
                <span>تحذير: النظام غير متصل بقاعدة بيانات Supabase حالياً. لن تتمكن من إجراء أي عمليات حتى يتم ضبط الاتصال السحابي.</span>
              </p>
              <button 
                onClick={() => setIsSettingsOpen(true)}
                className="text-rose-950 underline font-extrabold text-[10px] sm:text-xs hover:text-rose-800 whitespace-nowrap"
              >
                تهيئة وإعداد قاعدة البيانات السحابية الآن
              </button>
            </div>
          )}

          {/* Dynamic notifications popup */}
          <AnimatePresence>
            {notification && (
              <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={`p-4 rounded-xl shadow-md border mb-6 flex items-center gap-3 text-xs font-bold ${
                  notification.type === 'success' 
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-100' 
                    : 'bg-rose-50 text-rose-800 border-rose-100'
                }`}
                id="notification_banner"
              >
                {notification.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                <span>{notification.message}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Active Tab Router */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
            >
              {activeTab === 'dashboard' && (
                <Dashboard 
                  employees={employees}
                  attendance={attendance}
                  leaves={leaves}
                  salarySlips={salarySlips}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileTab 
                  currentUser={currentUser}
                  employees={employees}
                />
              )}

              {activeTab === 'employees' && (
                <EmployeesTab 
                  employees={employees}
                  onAddEmployee={handleAddEmployee}
                  onUpdateEmployee={handleUpdateEmployee}
                  onDeleteEmployee={handleDeleteEmployee}
                />
              )}

              {activeTab === 'users' && (
                <UsersTab />
              )}

              {activeTab === 'attendance' && (
                <AttendanceTab 
                  employees={employees}
                  attendance={attendance}
                  onSaveAttendance={handleSaveAttendance}
                  selectedDate={selectedDate}
                  setSelectedDate={setSelectedDate}
                />
              )}

              {activeTab === 'leaves' && (
                <LeavesTab 
                  employees={employees}
                  leaves={leaves}
                  onCreateLeave={handleCreateLeave}
                  onUpdateLeaveStatus={handleUpdateLeaveStatus}
                  currentUserRole={currentUser.role}
                  currentEmployeeId={currentUser.employee_id}
                />
              )}

              {activeTab === 'payroll' && (
                <PayrollTab 
                  employees={employees}
                  salarySlips={salarySlips}
                  onSaveSalarySlip={handleSaveSalarySlip}
                  onUpdateSalaryStatus={handleUpdateSalaryStatus}
                  selectedMonth={selectedMonth}
                  setSelectedMonth={setSelectedMonth}
                  selectedYear={selectedYear}
                  setSelectedYear={setSelectedYear}
                  currentUserRole={currentUser.role}
                />
              )}

              {activeTab === 'org_structure' && (
                <OrgStructureTab />
              )}

              {activeTab === 'biometric' && (
                <BiometricTab />
              )}

              {activeTab === 'contracts' && (
                <ContractsTab 
                  employees={employees}
                  currentUserRole={currentUser.role}
                />
              )}

              {activeTab === 'workflow' && (
                <WorkflowTab 
                  employees={employees}
                  currentUserRole={currentUser.role}
                  currentEmployeeId={currentUser.employee_id}
                />
              )}

              {activeTab === 'assets' && (
                <AssetsTab 
                  employees={employees}
                  currentUserRole={currentUser.role}
                />
              )}

              {activeTab === 'recruitment' && (
                <RecruitmentTab 
                  currentUserRole={currentUser.role}
                />
              )}

              {activeTab === 'onboarding' && (
                <OnboardingTab 
                  employees={employees}
                  currentUserRole={currentUser.role}
                  currentEmployeeId={currentUser.employee_id}
                />
              )}

              {activeTab === 'training' && (
                <TrainingTab 
                  employees={employees}
                  currentUserRole={currentUser.role}
                />
              )}

              {activeTab === 'medical' && (
                <MedicalTab 
                  employees={employees}
                  currentUserRole={currentUser.role}
                />
              )}
            </motion.div>
          </AnimatePresence>

        </main>
      </div>

      {/* DATABASE SETTINGS DIALOG (SUPABASE) */}
      {isSettingsOpen && (
        <DbSettingsModal 
          dbStatus={dbStatus}
          onClose={() => setIsSettingsOpen(false)}
          onRefresh={handleRefreshDbStatus}
        />
      )}

    </div>
  );
}
