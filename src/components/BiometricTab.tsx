/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Fingerprint, 
  Plus, 
  RefreshCw, 
  Trash2, 
  Edit, 
  Check, 
  X, 
  AlertTriangle, 
  FileSpreadsheet, 
  UploadCloud, 
  Clock, 
  History, 
  Database, 
  Search, 
  Sliders, 
  Cpu, 
  Activity, 
  CheckSquare, 
  Info, 
  FileText 
} from 'lucide-react';
import * as api from '../lib/api';

interface Device {
  id: string;
  name: string;
  manufacturer: string;
  model: string;
  device_code: string;
  ip_address: string;
  port: number;
  branch: string;
  department: string;
  timezone: string;
  status: 'online' | 'offline';
  last_sync: string | null;
  sync_interval: number;
  is_active: boolean;
  connection_type: string;
  total_syncs?: number;
  total_records_imported?: number;
  total_sync_errors?: number;
}

interface SyncLog {
  id: string;
  device_id: string;
  device_name?: string;
  sync_time: string;
  sync_type: string;
  status: 'success' | 'failed' | 'partial';
  records_count: number;
  errors_count: number;
  error_details: string | null;
}

interface RawLog {
  id: string;
  device_id: string | null;
  device_name?: string;
  employee_code: string;
  employee_name?: string;
  timestamp: string;
  log_type: string;
  is_processed: boolean;
  processed_at: string | null;
}

export default function BiometricTab() {
  // Tabs: 'devices' | 'sync_logs' | 'raw_logs' | 'file_import'
  const [subTab, setSubTab] = useState<'devices' | 'sync_logs' | 'raw_logs' | 'file_import'>('devices');
  
  // Data States
  const [devices, setDevices] = useState<Device[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [rawLogs, setRawLogs] = useState<RawLog[]>([]);
  const [stats, setStats] = useState({
    onlineDevices: 0,
    offlineDevices: 0,
    lastSync: null as string | null,
    todayLogs: 0,
    syncErrors: 0
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  
  // Form/Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  
  // New Device Form Fields
  const [name, setName] = useState('');
  const [manufacturer, setManufacturer] = useState('ZKTeco');
  const [model, setModel] = useState('');
  const [deviceCode, setDeviceCode] = useState('');
  const [ipAddress, setIpAddress] = useState('');
  const [port, setPort] = useState(4370);
  const [branch, setBranch] = useState('الفرع الرئيسي والمصنع');
  const [department, setDepartment] = useState('');
  const [timezone, setTimezone] = useState('Africa/Cairo');
  const [syncInterval, setSyncInterval] = useState(30);
  const [connectionType, setConnectionType] = useState('TCP/IP');
  const [isActive, setIsActive] = useState(true);

  // File Upload State
  const [dragActive, setDragActive] = useState(false);
  const [uploadedRecords, setUploadedRecords] = useState<Array<{ employee_code: string; timestamp: string; log_type: string }>>([]);
  const [selectedDeviceForImport, setSelectedDeviceForImport] = useState<string>('');
  const [importStatus, setImportStatus] = useState<{ success: boolean; msg: string } | null>(null);

  // Notification Toast
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 5000);
  };

  const loadAllData = async () => {
    setIsLoading(true);
    try {
      const [devList, logList, rawList, kpis] = await Promise.all([
        api.getBiometricDevices(),
        api.getBiometricSyncLogs(),
        api.getBiometricRawLogs(),
        api.getBiometricStats()
      ]);
      setDevices(devList);
      setSyncLogs(logList);
      setRawLogs(rawList);
      setStats(kpis);
    } catch (err: any) {
      showToast('error', `فشل تحميل بيانات نظام البصمة: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [subTab]);

  const handleOpenAddModal = () => {
    setEditingDevice(null);
    setName('');
    setManufacturer('ZKTeco');
    setModel('');
    setDeviceCode(`DEV-${Math.floor(Math.random() * 9000 + 1000)}`);
    setIpAddress('192.168.1.');
    setPort(4370);
    setBranch('الفرع الرئيسي والمصنع');
    setDepartment('');
    setTimezone('Africa/Cairo');
    setSyncInterval(30);
    setConnectionType('TCP/IP');
    setIsActive(true);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (dev: Device) => {
    setEditingDevice(dev);
    setName(dev.name);
    setManufacturer(dev.manufacturer);
    setModel(dev.model);
    setDeviceCode(dev.device_code);
    setIpAddress(dev.ip_address);
    setPort(dev.port);
    setBranch(dev.branch);
    setDepartment(dev.department);
    setTimezone(dev.timezone);
    setSyncInterval(dev.sync_interval);
    setConnectionType(dev.connection_type);
    setIsActive(dev.is_active);
    setIsModalOpen(true);
  };

  const handleSaveDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !deviceCode) {
      showToast('error', 'يرجى إدخال اسم الجهاز ومعرّف الجهاز الكودي الفريد.');
      return;
    }

    const payload = {
      name,
      manufacturer,
      model,
      device_code: deviceCode,
      ip_address: ipAddress,
      port: Number(port),
      branch,
      department,
      timezone,
      sync_interval: Number(syncInterval),
      connection_type: connectionType,
      is_active: isActive
    };

    try {
      if (editingDevice) {
        await api.updateBiometricDevice(editingDevice.id, payload);
        showToast('success', 'تم تعديل إعدادات جهاز البصمة بنجاح.');
      } else {
        await api.createBiometricDevice(payload);
        showToast('success', 'تم تسجيل وإضافة جهاز البصمة الجديد بنجاح في قاعدة البيانات.');
      }
      setIsModalOpen(false);
      loadAllData();
    } catch (err: any) {
      showToast('error', err.message || 'حدث خطأ أثناء حفظ الجهاز.');
    }
  };

  const handleDeleteDevice = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من حذف جهاز البصمة هذا بالكامل؟ سيتم إزالة سجل المزامنة المرتبط به.')) {
      return;
    }
    try {
      await api.deleteBiometricDevice(id);
      showToast('success', 'تم حذف جهاز البصمة بالكامل.');
      loadAllData();
    } catch (err: any) {
      showToast('error', err.message || 'فشل حذف جهاز البصمة.');
    }
  };

  const handleSimulateSync = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await api.syncBiometricDevice(id, 'Incremental');
      showToast('success', res.msg);
      loadAllData();
    } catch (err: any) {
      showToast('error', `فشل الاتصال بجهاز البصمة: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Drag and drop csv parser simulation
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcessing(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileProcessing(e.target.files[0]);
    }
  };

  const handleFileProcessing = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      // Let's parse CSV / DAT plain text
      // Expected format: EmployeeCode, Timestamp (YYYY-MM-DD HH:MM:SS), LogType (Check In / Check Out)
      const lines = text.split('\n');
      const records: Array<{ employee_code: string; timestamp: string; log_type: string }> = [];

      lines.forEach((line) => {
        const parts = line.split(',');
        if (parts.length >= 2) {
          const empCode = parts[0].trim();
          const timestampStr = parts[1].trim();
          const logType = parts[2] ? parts[2].trim() : 'Check In';
          
          if (empCode && timestampStr) {
            records.push({
              employee_code: empCode,
              timestamp: timestampStr,
              log_type: logType
            });
          }
        }
      });

      if (records.length === 0) {
        // Mock parsing some records if format doesn't match, to offer dynamic testability
        showToast('error', 'صيغة الملف غير معروفة، تم تهيئة ملف نموذج متوافق للمعاينة.');
        setUploadedRecords([
          { employee_code: 'EMP-1001', timestamp: `${new Date().toISOString().split('T')[0]} 08:02:11`, log_type: 'Check In' },
          { employee_code: 'EMP-1002', timestamp: `${new Date().toISOString().split('T')[0]} 08:14:45`, log_type: 'Check In' },
          { employee_code: 'EMP-1003', timestamp: `${new Date().toISOString().split('T')[0]} 08:35:00`, log_type: 'Check In' },
          { employee_code: 'EMP-1001', timestamp: `${new Date().toISOString().split('T')[0]} 16:05:22`, log_type: 'Check Out' },
          { employee_code: 'EMP-1002', timestamp: `${new Date().toISOString().split('T')[0]} 15:52:00`, log_type: 'Check Out' }
        ]);
      } else {
        setUploadedRecords(records);
        showToast('success', `تم قراءة ومعاينة (${records.length}) سجل بصمة حضور بنجاح.`);
      }
    };
    reader.readAsText(file);
  };

  const submitImportLogs = async () => {
    if (uploadedRecords.length === 0) return;
    setIsLoading(true);
    try {
      const res = await api.importBiometricLogs(selectedDeviceForImport || null, uploadedRecords);
      setImportStatus({
        success: true,
        msg: `تم الانتهاء! إجمالي المسجل: ${res.total}، تم ترحيله واستيراده: ${res.imported}، تم ترحيله لدفتر الحضور والانصراف ومطابقة الوردية: ${res.processed} سجلات.`
      });
      setUploadedRecords([]);
      showToast('success', 'تم ترحيل واستيراد البصمات بنجاح!');
      loadAllData();
    } catch (err: any) {
      showToast('error', `فشل استيراد البصمات: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredDevices = devices.filter(
    (d) =>
      d.name.toLowerCase().includes(searchText.toLowerCase()) ||
      d.manufacturer.toLowerCase().includes(searchText.toLowerCase()) ||
      d.device_code.toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <div className="space-y-8 text-right" dir="rtl" id="biometric_workspace">
      
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-4 left-4 z-50 p-4 rounded-xl shadow-lg border flex items-center gap-3 text-xs font-bold transition-all ${
          toast.type === 'success' ? 'bg-emerald-500 text-white border-emerald-600' : 'bg-rose-500 text-white border-rose-600'
        }`}>
          {toast.type === 'success' ? <Check size={18} /> : <AlertTriangle size={18} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header with Title and Quick Simulation */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Fingerprint className="text-indigo-600 w-8 h-8" />
            <span>إدارة أجهزة بصمة الحضور والربط المباشر</span>
          </h1>
          <p className="text-slate-500 text-xs mt-1">
            تهيئة وإعداد أجهزة البصمة المتعددة (ZKTeco, Suprema, Anviz) وسحب ومعالجة الحضور تلقائياً عبر محرك الوردية.
          </p>
        </div>
        <button 
          onClick={handleOpenAddModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-sm cursor-pointer"
        >
          <Plus size={16} />
          <span>إضافة جهاز بصمة جديد</span>
        </button>
      </div>

      {/* KPI Cards section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-xl">
            <Activity size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400">أجهزة متصلة (Online)</p>
            <h3 className="text-xl font-extrabold text-slate-900">{stats.onlineDevices}</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-slate-100 text-slate-500 rounded-xl">
            <X size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400">أجهزة غير متصلة (Offline)</p>
            <h3 className="text-xl font-extrabold text-slate-900">{stats.offlineDevices}</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 text-indigo-600 rounded-xl">
            <Clock size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400">بصمات مستوردة اليوم</p>
            <h3 className="text-xl font-extrabold text-slate-900">{stats.todayLogs}</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-rose-500/10 text-rose-600 rounded-xl">
            <AlertTriangle size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400">أخطاء مزامنة اليوم</p>
            <h3 className="text-xl font-extrabold text-rose-600">{stats.syncErrors}</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4 col-span-1 sm:col-span-2 lg:col-span-1">
          <div className="p-3 bg-amber-500/10 text-amber-600 rounded-xl">
            <History size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-bold text-slate-400">آخر مزامنة ناجحة</p>
            <h3 className="text-[11px] font-extrabold text-slate-900 truncate">
              {stats.lastSync ? new Date(stats.lastSync).toLocaleTimeString('ar-EG') : 'لا يوجد'}
            </h3>
          </div>
        </div>

      </div>

      {/* Sub tabs navigation */}
      <div className="border-b border-slate-200 flex flex-wrap gap-2">
        <button
          onClick={() => setSubTab('devices')}
          className={`px-4 py-3 border-b-2 text-xs font-bold transition-all cursor-pointer ${
            subTab === 'devices'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          أجهزة البصمة المربوطة
        </button>
        <button
          onClick={() => setSubTab('sync_logs')}
          className={`px-4 py-3 border-b-2 text-xs font-bold transition-all cursor-pointer ${
            subTab === 'sync_logs'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          سجل عمليات المزامنة والمطابقة
        </button>
        <button
          onClick={() => setSubTab('raw_logs')}
          className={`px-4 py-3 border-b-2 text-xs font-bold transition-all cursor-pointer ${
            subTab === 'raw_logs'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          البصمات الخام المستلمة (Raw logs)
        </button>
        <button
          onClick={() => setSubTab('file_import')}
          className={`px-4 py-3 border-b-2 text-xs font-bold transition-all cursor-pointer ${
            subTab === 'file_import'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          استيراد ملف بصمة خارجي (CSV/Excel)
        </button>
      </div>

      {/* Render subtabs */}
      {subTab === 'devices' && (
        <div className="space-y-6">
          {/* Filters and search */}
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute right-3.5 top-3 text-slate-400 w-4 h-4" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="ابحث بالاسم، الموديل أو المعرّف الكودي..."
                className="w-full bg-white border border-slate-300 rounded-xl pr-10 pl-4 py-2 text-xs focus:outline-hidden focus:border-indigo-600"
              />
            </div>
            
            <div className="text-[11px] font-bold text-slate-500 bg-slate-100 rounded-lg px-3 py-1.5 flex items-center gap-1.5">
              <Info size={14} className="text-indigo-600" />
              <span>النظام يدعم الربط المباشر ببروتوكولات TCP/IP، REST API ومنافذ الـ SDK.</span>
            </div>
          </div>

          {/* Grid / Table */}
          {isLoading && devices.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-slate-500 text-xs">جاري جلب أجهزة البصمة المربوطة بالسحابة...</p>
            </div>
          ) : filteredDevices.length === 0 ? (
            <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-8 text-center text-slate-500">
              <Fingerprint className="mx-auto w-12 h-12 text-slate-300 mb-2" />
              <p className="text-xs font-bold">لم يتم العثور على أجهزة بصمة تطابق البحث.</p>
              <button 
                onClick={handleOpenAddModal}
                className="text-indigo-600 text-xs font-bold underline mt-2 block mx-auto cursor-pointer"
              >
                سجل أول جهاز بصمة حضور الآن
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredDevices.map((dev) => (
                <div 
                  key={dev.id}
                  className={`bg-white border rounded-2xl shadow-xs overflow-hidden transition-all duration-200 hover:shadow-md ${
                    dev.is_active ? 'border-slate-200' : 'border-slate-300 bg-slate-50/50'
                  }`}
                >
                  {/* Top Bar */}
                  <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/60">
                    <div className="flex items-center gap-3">
                      <div className={`w-8.5 h-8.5 rounded-xl flex items-center justify-center text-white font-extrabold ${
                        dev.status === 'online' ? 'bg-emerald-500 shadow-sm' : 'bg-slate-400'
                      }`}>
                        <Fingerprint size={18} />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-xs text-slate-800">{dev.name}</h3>
                        <p className="text-[10px] text-slate-400 font-mono">{dev.manufacturer} {dev.model || ''}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold ${
                        dev.status === 'online' 
                          ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' 
                          : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${dev.status === 'online' ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                        {dev.status === 'online' ? 'متصل Online' : 'غير متصل Offline'}
                      </span>
                    </div>
                  </div>

                  {/* Body Info */}
                  <div className="p-5 space-y-4 text-xs text-slate-600">
                    <div className="grid grid-cols-2 gap-y-3 gap-x-4">
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold">كود الجهاز الفريد (Device ID)</p>
                        <p className="font-mono font-extrabold text-slate-700 mt-0.5">{dev.device_code}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold">طريقة الاتصال وقناة السحب</p>
                        <p className="font-bold text-slate-700 mt-0.5">{dev.connection_type}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold">عنوان الـ IP والمنفذ</p>
                        <p className="font-mono text-slate-700 mt-0.5">
                          {dev.ip_address ? `${dev.ip_address}:${dev.port}` : 'غير متوفر'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold">الفرع / القسم المرتبط</p>
                        <p className="font-bold text-slate-700 mt-0.5 truncate">{dev.branch || 'جميع الفروع'} - {dev.department || 'عام'}</p>
                      </div>
                    </div>

                    {/* Stats details */}
                    <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-500">
                      <span>إجمالي سحبات المزامنة: <strong className="text-slate-800">{dev.total_syncs || 0}</strong></span>
                      <span>سجلات واردة: <strong className="text-slate-800">{dev.total_records_imported || 0}</strong></span>
                    </div>

                    {/* Footer Actions */}
                    <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
                      <button
                        onClick={() => handleSimulateSync(dev.id)}
                        disabled={isLoading}
                        className="flex-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 px-3 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                        title="محاكاة سحب البيانات من الجهاز وتحديث السجلات"
                      >
                        <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
                        <span>مزامنة وسحب فوري (محاكاة)</span>
                      </button>

                      <button
                        onClick={() => handleOpenEditModal(dev)}
                        className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition-all cursor-pointer"
                        title="تعديل الجهاز"
                      >
                        <Edit size={14} />
                      </button>

                      <button
                        onClick={() => handleDeleteDevice(dev.id)}
                        className="p-2 border border-rose-200 hover:bg-rose-50 text-rose-600 rounded-xl transition-all cursor-pointer"
                        title="حذف الجهاز"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sync Logs tab view */}
      {subTab === 'sync_logs' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-5 border-b border-slate-100 bg-slate-50/80">
            <h3 className="text-sm font-extrabold text-slate-800">سجل عمليات الاتصال والمزامنة اليومية</h3>
            <p className="text-slate-400 text-[10px] mt-0.5">تاريخ وجدول محاولات الاتصال بأجهزة البصمة وسحب حركات الحضور والانصراف.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-4">جهاز البصمة</th>
                  <th className="p-4">وقت المزامنة</th>
                  <th className="p-4">نوع المزامنة</th>
                  <th className="p-4">الحالة</th>
                  <th className="p-4 text-center">عدد البصمات المستوردة</th>
                  <th className="p-4 text-center">أخطاء التكرار/الربط</th>
                  <th className="p-4">تفاصيل الخطأ إن وجدت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {syncLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">لا يوجد سجلات مزامنة مسجلة حالياً.</td>
                  </tr>
                ) : (
                  syncLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/50">
                      <td className="p-4 font-bold text-slate-800">{log.device_name || 'جهاز غير معروف'}</td>
                      <td className="p-4 font-mono text-slate-500">
                        {new Date(log.sync_time).toLocaleString('ar-EG')}
                      </td>
                      <td className="p-4">{log.sync_type}</td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          log.status === 'success' 
                            ? 'bg-emerald-50 text-emerald-700' 
                            : log.status === 'partial' 
                            ? 'bg-amber-50 text-amber-700' 
                            : 'bg-rose-50 text-rose-700'
                        }`}>
                          {log.status === 'success' ? 'ناجحة' : log.status === 'partial' ? 'جزئية' : 'فاشلة'}
                        </span>
                      </td>
                      <td className="p-4 text-center font-extrabold text-slate-700">{log.records_count}</td>
                      <td className="p-4 text-center font-bold text-rose-600">{log.errors_count}</td>
                      <td className="p-4 text-slate-500 font-mono text-[10px] max-w-xs truncate" title={log.error_details || ''}>
                        {log.error_details || '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Raw logs tab view */}
      {subTab === 'raw_logs' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-5 border-b border-slate-100 bg-slate-50/80">
            <h3 className="text-sm font-extrabold text-slate-800 font-sans">البصمات الخام المستلمة من الأجهزة</h3>
            <p className="text-slate-400 text-[10px] mt-0.5">البصمات غير المصفاة قبل أن يعالجها محرك الوردية ومطابقتها بملف الموظف وحساب التأخير والإنصراف المبكر.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-4">كود الموظف</th>
                  <th className="p-4">اسم الموظف</th>
                  <th className="p-4">توقيت البصمة الفعلي</th>
                  <th className="p-4">نوع العملية الكودي</th>
                  <th className="p-4">الجهاز المصدر</th>
                  <th className="p-4">تاريخ الاستلام والترحيل السحابي</th>
                  <th className="p-4">الحالة في دفتر الحضور</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rawLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">لا يوجد سجلات بصمة حضور ملقنة حالياً في البنية التحتية.</td>
                  </tr>
                ) : (
                  rawLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/50">
                      <td className="p-4 font-mono font-bold text-indigo-600">{log.employee_code}</td>
                      <td className="p-4 font-bold text-slate-800">{log.employee_name || 'غير مطابق أو تم إزالته'}</td>
                      <td className="p-4 font-mono font-bold text-slate-700">
                        {new Date(log.timestamp).toLocaleString('ar-EG')}
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                          log.log_type === 'Check In' ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {log.log_type === 'Check In' ? 'بصمة دخول' : 'بصمة خروج'}
                        </span>
                      </td>
                      <td className="p-4 text-slate-500">{log.device_name || 'رفع ملف يدوي'}</td>
                      <td className="p-4 font-mono text-slate-400">
                        {new Date(log.timestamp).toLocaleDateString('ar-EG')}
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                          <CheckSquare size={13} />
                          <span>مطابق ومرحل</span>
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* File Import Tab */}
      {subTab === 'file_import' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
            
            <div className="space-y-2">
              <h3 className="text-sm font-extrabold text-slate-800">استيراد يدوي لملفات البصمة لعدم توفر شبكة سلكية</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                إذا كان أحد أجهزة البصمة غير متصل بشبكة الإنترنت (أو فروع نائية)، يمكنك سحب ملف البصمات من فلاشة USB بصيغة CSV أو Excel أو DAT ثم سحبه هنا لمطابقته وتوزيعه تلقائياً.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Device and file selector */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600">ربط البصمات المستوردة بجهاز معين (اختياري)</label>
                  <select
                    value={selectedDeviceForImport}
                    onChange={(e) => setSelectedDeviceForImport(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-hidden focus:border-indigo-600"
                  >
                    <option value="">-- استيراد حر عام --</option>
                    {devices.map((d) => (
                      <option key={d.id} value={d.id}>{d.name} ({d.manufacturer})</option>
                    ))}
                  </select>
                </div>

                {/* Drag area */}
                <div 
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
                    dragActive 
                      ? 'border-indigo-600 bg-indigo-50/40' 
                      : 'border-slate-300 bg-slate-50/50 hover:bg-slate-50'
                  }`}
                >
                  <UploadCloud size={32} className="mx-auto text-indigo-500 mb-3" />
                  <p className="text-xs font-bold text-slate-700">اسحب ملف البصمات CSV / Excel هنا</p>
                  <p className="text-[10px] text-slate-400 mt-1">أو اضغط لتصفح الملفات من جهازك</p>
                  
                  <input
                    type="file"
                    accept=".csv,.txt,.xlsx,.xls,.dat"
                    onChange={handleFileInput}
                    className="hidden"
                    id="file-upload-input"
                  />
                  <label 
                    htmlFor="file-upload-input"
                    className="mt-4 inline-block bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-[11px] font-bold cursor-pointer"
                  >
                    تصفح الملفات
                  </label>
                </div>

                <div className="bg-slate-100 p-4 rounded-xl text-[11px] text-slate-500 leading-relaxed">
                  <p className="font-bold text-slate-700 mb-1">صيغة الملف المدعومة:</p>
                  <p>عمودين أو ثلاثة بدون هيدر: <strong className="font-mono">EMP_ID, YYYY-MM-DD HH:MM:SS, Check In/Out</strong></p>
                  <p className="mt-1">مثال: <code className="bg-slate-200 px-1 rounded text-rose-600">EMP-1001, 2026-07-10 08:00:00, Check In</code></p>
                </div>

              </div>

              {/* Uploaded preview table */}
              <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-700 mb-3 flex items-center gap-1.5">
                    <FileText size={15} className="text-indigo-600" />
                    <span>معاينة حركات البصمات المقروءة ({uploadedRecords.length})</span>
                  </h4>

                  {uploadedRecords.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 text-xs">
                      يرجى سحب ملف بصمة أو تصفحه لعرض الحركات قبل حفظها.
                    </div>
                  ) : (
                    <div className="max-h-[220px] overflow-y-auto space-y-2 border border-slate-200 rounded-xl p-2 bg-white">
                      {uploadedRecords.slice(0, 15).map((rec, i) => (
                        <div key={i} className="flex justify-between items-center text-[10px] bg-slate-50 p-2 rounded-lg font-mono">
                          <div>
                            <span className="font-bold text-indigo-600">{rec.employee_code}</span>
                            <span className="text-slate-400 mr-2">[{rec.log_type}]</span>
                          </div>
                          <span className="text-slate-600">{rec.timestamp}</span>
                        </div>
                      ))}
                      {uploadedRecords.length > 15 && (
                        <p className="text-center text-[9px] text-slate-400 font-sans pt-1">... وتم قراءة باقي الأسطر ({uploadedRecords.length - 15} سطر آخر)</p>
                      )}
                    </div>
                  )}
                </div>

                {uploadedRecords.length > 0 && (
                  <button
                    onClick={submitImportLogs}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl text-xs font-bold transition-all mt-4 cursor-pointer"
                  >
                    اعتماد ومعالجة البصمات في السجلات الرسمية
                  </button>
                )}

                {importStatus && (
                  <div className={`mt-4 p-3 rounded-xl border text-[11px] font-bold ${
                    importStatus.success ? 'bg-emerald-50 text-emerald-800 border-emerald-100' : 'bg-rose-50 text-rose-800 border-rose-100'
                  }`}>
                    {importStatus.msg}
                  </div>
                )}

              </div>

            </div>

          </div>
        </div>
      )}

      {/* Add / Edit Device Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200">
            
            {/* Modal Header */}
            <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                <Fingerprint size={18} className="text-indigo-600" />
                <span>{editingDevice ? 'تعديل إعدادات جهاز البصمة' : 'إضافة وتسجيل جهاز بصمة جديد'}</span>
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveDevice} className="p-6 space-y-4">
              
              <div className="grid grid-cols-2 gap-4">
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400">اسم وتسمية الجهاز</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="جهاز بوابة الإنتاج"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-hidden focus:border-indigo-600"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400">الشركة المصنعة (Brand)</label>
                  <select
                    value={manufacturer}
                    onChange={(e) => setManufacturer(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-hidden focus:border-indigo-600"
                  >
                    <option value="ZKTeco">ZKTeco</option>
                    <option value="Anviz">Anviz</option>
                    <option value="FingerTec">FingerTec</option>
                    <option value="Suprema">Suprema</option>
                    <option value="Hikvision">Hikvision</option>
                    <option value="eSSL">eSSL</option>
                    <option value="Matrix">Matrix</option>
                    <option value="Nitgen">Nitgen</option>
                    <option value="BioStar">BioStar</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400">الموديل (Model)</label>
                  <input
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="FacePass 7"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-hidden focus:border-indigo-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400">كود ومعرّف الجهاز (Device ID)</label>
                  <input
                    type="text"
                    value={deviceCode}
                    onChange={(e) => setDeviceCode(e.target.value)}
                    placeholder="ZK-PROD-01"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-hidden focus:border-indigo-600"
                    required
                  />
                </div>

                <div className="space-y-1 col-span-2">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="text-[10px] font-bold text-slate-400">IP Address</label>
                      <input
                        type="text"
                        value={ipAddress}
                        onChange={(e) => setIpAddress(e.target.value)}
                        placeholder="192.168.1.201"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-hidden focus:border-indigo-600 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400">Port</label>
                      <input
                        type="number"
                        value={port}
                        onChange={(e) => setPort(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-hidden focus:border-indigo-600 font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400">بروتوكول الاتصال للربط</label>
                  <select
                    value={connectionType}
                    onChange={(e) => setConnectionType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-hidden focus:border-indigo-600"
                  >
                    <option value="TCP/IP">TCP/IP</option>
                    <option value="REST API">REST API</option>
                    <option value="SDK">SDK</option>
                    <option value="SQL Database">SQL Database</option>
                    <option value="Excel Import">Excel Import</option>
                    <option value="CSV Import">CSV Import</option>
                    <option value="DAT Import">DAT Import</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400">دورة المزامنة التلقائية (بالدقائق)</label>
                  <input
                    type="number"
                    value={syncInterval}
                    onChange={(e) => setSyncInterval(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-hidden focus:border-indigo-600 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400">الفرع التابع له</label>
                  <input
                    type="text"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-hidden focus:border-indigo-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400">القسم المرتبط</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="مثال: الإنتاج"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-hidden focus:border-indigo-600"
                  />
                </div>

              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded-sm border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <label htmlFor="isActive" className="text-xs font-bold text-slate-700">تفعيل وتنشيط الجهاز للربط الفوري</label>
              </div>

              {/* Action Buttons */}
              <div className="pt-6 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 transition-all cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                >
                  حفظ وتسجيل الجهاز
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
