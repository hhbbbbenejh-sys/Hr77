/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  X, User, Briefcase, Calendar, DollarSign, CreditCard, FileText, 
  TrendingUp, Activity, Shield, CheckSquare, Layers, Plus, Trash2, 
  Eye, Download, AlertTriangle, Award, Heart, Clock, Settings, 
  MapPin, Building, PhoneCall, Copy, Check, Printer, Archive
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Employee, Company, Branch, OrgDepartment, Section, JobTitle, 
  Grade, CostCenter, Shift, EmployeeDependent, CareerHistory, 
  EmployeePenalty, EmployeeReward, EmployeeDocument, Attendance, LeaveRequest, AssetAssignment
} from '../types';
import * as api from '../lib/api';

interface EmployeeProfileModalProps {
  employee: Employee;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (id: string, data: Partial<Employee>) => Promise<void>;
  companies: Company[];
  branches: Branch[];
  departments: OrgDepartment[];
  sections: Section[];
  jobTitles: JobTitle[];
  grades: Grade[];
  costCenters: CostCenter[];
  shifts: Shift[];
  employees: Employee[]; // for managers list
}

export default function EmployeeProfileModal({
  employee,
  isOpen,
  onClose,
  onUpdate,
  companies,
  branches,
  departments,
  sections,
  jobTitles,
  grades,
  costCenters,
  shifts,
  employees
}: EmployeeProfileModalProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'profile' | 'employment' | 'salary' | 'documents' | 'timeline' | 'actions'>('dashboard');

  // Sub-data loading states
  const [loading, setLoading] = useState(true);
  const [documents, setDocuments] = useState<EmployeeDocument[]>([]);
  const [dependents, setDependents] = useState<EmployeeDependent[]>([]);
  const [careerHistory, setCareerHistory] = useState<CareerHistory[]>([]);
  const [penalties, setPenalties] = useState<EmployeePenalty[]>([]);
  const [rewards, setRewards] = useState<EmployeeReward[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [assetAssignments, setAssetAssignments] = useState<AssetAssignment[]>([]);

  // UI helpers
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Active document previewer state
  const [previewDoc, setPreviewDoc] = useState<EmployeeDocument | null>(null);

  // New Document upload form state
  const [docType, setDocType] = useState('National ID');
  const [docNo, setDocNo] = useState('');
  const [docExpiry, setDocExpiry] = useState('');
  const [docAlarmDays, setDocAlarmDays] = useState(30);

  // Editable fields form states
  const [photoUrl, setPhotoUrl] = useState(employee.photo_url || '');
  const [nameAr, setNameAr] = useState(employee.name_ar || employee.name || '');
  const [nameEn, setNameEn] = useState(employee.name_en || '');
  const [nationalId, setNationalId] = useState(employee.national_id || '');
  const [passport, setPassport] = useState(employee.passport || '');
  const [nationality, setNationality] = useState(employee.nationality || 'مصر');
  const [gender, setGender] = useState(employee.gender || 'male');
  const [maritalStatus, setMaritalStatus] = useState(employee.marital_status || 'single');
  const [birthDate, setBirthDate] = useState(employee.birth_date ? employee.birth_date.split('T')[0] : '');
  const [religion, setReligion] = useState(employee.religion || 'Muslim');
  const [email, setEmail] = useState(employee.email || '');
  const [phone, setPhone] = useState(employee.phone || '');
  const [address, setAddress] = useState(employee.address || '');
  const [emergencyName, setEmergencyName] = useState(employee.emergency_contact_name || '');
  const [emergencyPhone, setEmergencyPhone] = useState(employee.emergency_contact_phone || '');

  // Employment states
  const [companyId, setCompanyId] = useState(employee.company_id || '');
  const [branchId, setBranchId] = useState(employee.branch_id || '');
  const [deptId, setDeptId] = useState(employee.department_id || '');
  const [sectId, setSectId] = useState(employee.section_id || '');
  const [jobTitleId, setJobTitleId] = useState(employee.job_title_id || '');
  const [gradeId, setGradeId] = useState(employee.grade_id || '');
  const [costCenterId, setCostCenterId] = useState(employee.cost_center_id || '');
  const [managerId, setManagerId] = useState(employee.manager_id || '');
  const [shiftId, setShiftId] = useState(employee.shift_id || '');
  const [empType, setEmpType] = useState(employee.employment_type || 'full-time');
  const [joinDate, setJoinDate] = useState(employee.join_date ? employee.join_date.split('T')[0] : employee.hire_date.split('T')[0]);
  const [status, setStatus] = useState(employee.status);
  const [leavingReason, setLeavingReason] = useState(employee.leaving_reason || '');
  const [terminationDate, setTerminationDate] = useState(employee.termination_date ? employee.termination_date.split('T')[0] : '');

  // Salary fields
  const [basicSalary, setBasicSalary] = useState<number>(employee.basic_salary || employee.salary || 0);
  const [housingAllowance, setHousingAllowance] = useState<number>(employee.housing_allowance || 0);
  const [transportAllowance, setTransportAllowance] = useState<number>(employee.transport_allowance || 0);
  const [foodAllowance, setFoodAllowance] = useState<number>(employee.food_allowance || 0);
  const [mobileAllowance, setMobileAllowance] = useState<number>(employee.mobile_allowance || 0);
  const [bonusAllowance, setBonusAllowance] = useState<number>(employee.bonus_allowance || 0);
  const [overtimeAllowance, setOvertimeAllowance] = useState<number>(employee.overtime_allowance || 0);
  const [deductions, setDeductions] = useState<number>(employee.deductions || 0);

  // Bank Info
  const [bankName, setBankName] = useState(employee.bank_name || '');
  const [bankIban, setBankIban] = useState(employee.bank_iban || '');
  const [bankAccountNo, setBankAccountNo] = useState(employee.bank_account_no || '');
  const [bankSwift, setBankSwift] = useState(employee.bank_swift || '');

  // Live Auto calculation of Net Salary
  const computedNetSalary = Number(basicSalary) + Number(housingAllowance) + Number(transportAllowance) + Number(foodAllowance) + Number(mobileAllowance) + Number(bonusAllowance) + Number(overtimeAllowance) - Number(deductions);

  // Fetch all sub-profile elements dynamically on load
  useEffect(() => {
    if (!isOpen) return;
    
    const loadSubData = async () => {
      setLoading(true);
      setErrorMsg('');
      try {
        const [docsData, depsData, careerData, penData, rewData, attData, leavesData, assetsData] = await Promise.all([
          api.getEmployeeDocuments(employee.id).catch(() => []),
          api.getEmployeeDependents(employee.id).catch(() => []),
          api.getEmployeeCareerHistory(employee.id).catch(() => []),
          api.getEmployeePenalties(employee.id).catch(() => []),
          api.getEmployeeRewards(employee.id).catch(() => []),
          api.getEmployeeAttendance(employee.id).catch(() => []),
          api.getLeaves({ employee_id: employee.id }).catch(() => []),
          api.getAssetAssignments().catch(() => [])
        ]);

        setDocuments(docsData);
        setDependents(depsData);
        setCareerHistory(careerData);
        setPenalties(penData);
        setRewards(rewData);
        setAttendance(attData);
        setLeaves(leavesData);
        
        // Filter asset assignments strictly for this employee
        const personalAssets = assetsData.filter((a: any) => a.employee_id === employee.id);
        setAssetAssignments(personalAssets);
      } catch (err: any) {
        setErrorMsg('حدث خطأ أثناء تحميل تفاصيل السجلات: ' + err.message);
      } finally {
        setLoading(false);
      }
    };

    loadSubData();
  }, [isOpen, employee.id]);

  if (!isOpen) return null;

  // Copy helper
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Submit Profile Changes
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await onUpdate(employee.id, {
        photo_url: photoUrl || undefined,
        name_ar: nameAr,
        name_en: nameEn,
        name: nameAr, // Synchronize basic name
        national_id: nationalId,
        passport: passport || undefined,
        nationality,
        gender,
        marital_status: maritalStatus,
        birth_date: birthDate || undefined,
        religion,
        email: email || undefined,
        phone,
        address: address || undefined,
        emergency_contact_name: emergencyName || undefined,
        emergency_contact_phone: emergencyPhone || undefined
      });
      setSuccessMsg('تم تحديث البيانات الشخصية للموظف بنجاح.');
    } catch (err: any) {
      setErrorMsg('فشل تحديث البيانات: ' + err.message);
    }
  };

  // Submit Employment Changes
  const handleSaveEmployment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    // Fetch department text and title text to sync with old columns
    const selectedDeptText = departments.find(d => d.id === deptId)?.name || employee.department;
    const selectedTitleText = jobTitles.find(t => t.id === jobTitleId)?.title || employee.position;

    try {
      await onUpdate(employee.id, {
        company_id: companyId || undefined,
        branch_id: branchId || undefined,
        department_id: deptId || undefined,
        department: selectedDeptText, // Synced
        section_id: sectId || undefined,
        job_title_id: jobTitleId || undefined,
        position: selectedTitleText, // Synced
        grade_id: gradeId || undefined,
        cost_center_id: costCenterId || undefined,
        manager_id: managerId || undefined,
        shift_id: shiftId || undefined,
        employment_type: empType,
        join_date: joinDate || undefined,
        status,
        leaving_reason: leavingReason || undefined,
        termination_date: terminationDate || undefined
      });
      setSuccessMsg('تم تحديث التعيينات والربط التنظيمي للموظف بنجاح.');
    } catch (err: any) {
      setErrorMsg('فشل تحديث البيانات الوظيفية: ' + err.message);
    }
  };

  // Submit Salary & Bank Info
  const handleSaveSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await onUpdate(employee.id, {
        basic_salary: Number(basicSalary),
        salary: Number(basicSalary), // Sync old field
        housing_allowance: Number(housingAllowance),
        transport_allowance: Number(transportAllowance),
        food_allowance: Number(foodAllowance),
        mobile_allowance: Number(mobileAllowance),
        bonus_allowance: Number(bonusAllowance),
        overtime_allowance: Number(overtimeAllowance),
        deductions: Number(deductions),
        net_salary: computedNetSalary,

        bank_name: bankName || undefined,
        bank_iban: bankIban || undefined,
        bank_account_no: bankAccountNo || undefined,
        bank_swift: bankSwift || undefined
      });
      setSuccessMsg('تم تحديث تفاصيل الراتب والبدلات والحساب البنكي بنجاح.');
    } catch (err: any) {
      setErrorMsg('فشل تحديث البيانات المالية: ' + err.message);
    }
  };

  // Upload/Add document entry
  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!docNo || !docExpiry) {
      setErrorMsg('الرجاء تعبئة رقم المستند وتاريخ الانتهاء.');
      return;
    }
    try {
      const mockFileUrl = `/assets/documents/${docType.toLowerCase().replace(/ /g, '_')}_mock.pdf`;
      const newDoc = await api.createEmployeeDocument(employee.id, {
        doc_type: docType,
        doc_number: docNo,
        expiry_date: docExpiry,
        file_url: mockFileUrl,
        alarm_days_before: Number(docAlarmDays)
      });
      setDocuments(prev => [...prev, newDoc]);
      setDocNo('');
      setDocExpiry('');
      setSuccessMsg('تم حفظ المستند الجديد بنجاح في خزنة الموظف.');
    } catch (err: any) {
      setErrorMsg('فشلت إضافة المستند: ' + err.message);
    }
  };

  // Export to Excel (CSV)
  const handleExportCSV = () => {
    const dataRow = [
      employee.employee_code,
      nameAr,
      nameEn,
      nationalId,
      passport,
      nationality,
      gender === 'male' ? 'ذكر' : 'أنثى',
      maritalStatus === 'single' ? 'أعزب' : 'متزوج',
      birthDate,
      religion === 'Muslim' ? 'مسلم' : 'مسيحي',
      email,
      phone,
      address,
      basicSalary,
      housingAllowance,
      transportAllowance,
      foodAllowance,
      mobileAllowance,
      bonusAllowance,
      overtimeAllowance,
      deductions,
      computedNetSalary,
      bankName,
      bankIban,
      bankAccountNo,
      bankSwift
    ];

    const headers = [
      'كود الموظف', 'الاسم بالعربية', 'الاسم بالإنجليزية', 'الرقم القومي', 'جواز السفر', 'الجنسية', 'النوع', 'الحالة الاجتماعية',
      'تاريخ الميلاد', 'الديانة', 'البريد الإلكتروني', 'الهاتف', 'العنوان', 'الراتب الأساسي', 'بدل السكن', 'بدل الانتقال',
      'بدل الغذاء', 'بدل الموبايل', 'الحوافز', 'الإضافي', 'الاستقطاعات', 'صافي الراتب', 'اسم البنك', 'IBAN', 'رقم الحساب', 'SWIFT'
    ];

    const csvContent = "\uFEFF" + [
      headers.join(','),
      dataRow.map(val => `"${(val || '').toString().replace(/"/g, '""')}"`).join(',')
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `employee_${employee.employee_code}_profile.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print Profile (Styled printable sheet)
  const handlePrintProfile = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <html dir="rtl">
      <head>
        <title>ملف الموظف - ${nameAr}</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #1e293b; line-height: 1.6; }
          .header { text-align: center; border-bottom: 2px solid #3b82f6; padding-bottom: 20px; margin-bottom: 30px; }
          .title { font-size: 24px; font-weight: bold; margin: 0; color: #1d4ed8; }
          .subtitle { font-size: 14px; color: #64748b; margin-top: 5px; }
          .section { margin-bottom: 30px; }
          .section-title { font-size: 18px; font-weight: bold; color: #1e3a8a; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; margin-bottom: 15px; }
          .grid { display: grid; grid-template-cols: 1fr 1fr; gap: 15px; }
          .item { font-size: 14px; }
          .item-label { font-weight: bold; color: #475569; }
          .footer { text-align: center; margin-top: 5px; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 20px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="title">ملف بيانات الموظف الشامل</h1>
          <div class="subtitle">المصنع الوطني للبلاستيك - نظام إدارة الموارد البشرية</div>
          <div style="font-weight: bold; margin-top: 10px;">كود الموظف: ${employee.employee_code}</div>
        </div>
        
        <div class="section">
          <div class="section-title">1. البيانات الشخصية والتعريفية</div>
          <div class="grid">
            <div class="item"><span class="item-label">الاسم بالعربية:</span> ${nameAr}</div>
            <div class="item"><span class="item-label">الاسم بالإنجليزية:</span> ${nameEn || 'N/A'}</div>
            <div class="item"><span class="item-label">الرقم القومي:</span> ${nationalId}</div>
            <div class="item"><span class="item-label">جواز السفر:</span> ${passport || 'N/A'}</div>
            <div class="item"><span class="item-label">الجنسية:</span> ${nationality}</div>
            <div class="item"><span class="item-label">تاريخ الميلاد:</span> ${birthDate || 'N/A'}</div>
            <div class="item"><span class="item-label">النوع:</span> ${gender === 'male' ? 'ذكر' : 'أنثى'}</div>
            <div class="item"><span class="item-label">الحالة الاجتماعية:</span> ${maritalStatus === 'single' ? 'أعزب' : 'متزوج'}</div>
            <div class="item"><span class="item-label">رقم الهاتف:</span> ${phone}</div>
            <div class="item"><span class="item-label">البريد الإلكتروني:</span> ${email || 'N/A'}</div>
            <div class="item" style="grid-column: span 2;"><span class="item-label">العنوان الوطني:</span> ${address || 'N/A'}</div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">2. التعيين والتوزيع الوظيفي</div>
          <div class="grid">
            <div class="item"><span class="item-label">الشركة:</span> ${companies.find(c => c.id === companyId)?.name || 'N/A'}</div>
            <div class="item"><span class="item-label">الفرع / المصنع:</span> ${branches.find(b => b.id === branchId)?.name || 'N/A'}</div>
            <div class="item"><span class="item-label">الإدارة العامة:</span> ${departments.find(d => d.id === deptId)?.name || 'N/A'}</div>
            <div class="item"><span class="item-label">القسم والورشة:</span> ${sections.find(s => s.id === sectId)?.name || 'N/A'}</div>
            <div class="item"><span class="item-label">المسمى الوظيفي:</span> ${jobTitles.find(t => t.id === jobTitleId)?.title || employee.position}</div>
            <div class="item"><span class="item-label">الدرجة الوظيفية:</span> ${grades.find(g => g.id === gradeId)?.name || 'N/A'}</div>
            <div class="item"><span class="item-label">تاريخ المباشرة:</span> ${joinDate}</div>
            <div class="item"><span class="item-label">نوع التعاقد:</span> ${empType === 'full-time' ? 'دوام كامل' : empType === 'part-time' ? 'دوام جزئي' : 'عقد مؤقت'}</div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">3. الهيكل المالي والمستحقات</div>
          <div class="grid">
            <div class="item"><span class="item-label">الراتب الأساسي:</span> ${basicSalary.toLocaleString()} ج.م</div>
            <div class="item"><span class="item-label">بدل السكن شهرياً:</span> ${housingAllowance.toLocaleString()} ج.م</div>
            <div class="item"><span class="item-label">بدل الانتقال شهرياً:</span> ${transportAllowance.toLocaleString()} ج.م</div>
            <div class="item"><span class="item-label">بدل الغذاء شهرياً:</span> ${foodAllowance.toLocaleString()} ج.m</div>
            <div class="item"><span class="item-label">أقساط واستقطاعات:</span> ${deductions.toLocaleString()} ج.م</div>
            <div class="item" style="font-size: 16px; color: #1d4ed8;"><span class="item-label">صافي الراتب المستحق:</span> ${computedNetSalary.toLocaleString()} ج.م</div>
          </div>
        </div>

        <div class="footer">
          تم طباعة هذا الملف رسمياً من نظام الموارد البشرية لشركة القدس - تاريخ الطباعة: ${new Date().toLocaleDateString('ar-EG')}
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  // Compile full Chronological Timeline
  const compileTimeline = () => {
    const timelineEvents: Array<{ date: string; title: string; desc: string; type: 'join' | 'career' | 'penalty' | 'reward' | 'leave' }> = [];

    // 1. Join Date
    if (joinDate) {
      timelineEvents.push({
        date: joinDate,
        title: 'تاريخ التعيين والمباشرة',
        desc: `تم مباشرة العمل بالمنشأة بمسمى (${employee.position}) وبقسم (${employee.department})`,
        type: 'join'
      });
    }

    // 2. Career history from DB
    careerHistory.forEach(ch => {
      timelineEvents.push({
        date: ch.change_date.split('T')[0],
        title: `تعديل وظيفي: ${ch.change_type}`,
        desc: ch.notes || `تم النقل من تفاصيل إلى أخرى بصلاحية HR`,
        type: 'career'
      });
    });

    // 3. Leaves
    leaves.filter(l => l.status === 'approved').forEach(l => {
      timelineEvents.push({
        date: l.start_date,
        title: `إجازة مصرحة: ${l.leave_type === 'annual' ? 'سنوية' : l.leave_type === 'sick' ? 'مرضية' : 'طارئة'}`,
        desc: `إجازة لمدة ${l.duration} أيام. السبب: ${l.reason}`,
        type: 'leave'
      });
    });

    // 4. Penalties
    penalties.forEach(p => {
      timelineEvents.push({
        date: p.penalty_date.split('T')[0],
        title: `لائحة جزاءات: ${p.penalty_type}`,
        desc: `السبب: ${p.reason}. الخصم المالي: ${p.amount || 0} ج.م`,
        type: 'penalty'
      });
    });

    // 5. Rewards
    rewards.forEach(r => {
      timelineEvents.push({
        date: r.reward_date.split('T')[0],
        title: `حافز ومكافأة تميز: ${r.reward_type}`,
        desc: `السبب: ${r.reason}. قيمة المكافأة المضافة: ${r.amount || 0} ج.م`,
        type: 'reward'
      });
    });

    // Sort descending by date
    return timelineEvents.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const timelineSorted = compileTimeline();

  // Metrics calculations for the dashboard
  const totalAttDays = attendance.length;
  const presentDays = attendance.filter(a => a.status === 'present').length;
  const lateDays = attendance.filter(a => a.status === 'late').length;
  const attendanceRate = totalAttDays > 0 ? Math.round((presentDays / totalAttDays) * 100) : 100;

  return (
    <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-md overflow-hidden animate-fade-in" id="profile_overlay_container">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-6xl w-full h-[90vh] flex flex-col text-right overflow-hidden" 
        dir="rtl"
      >
        {/* Cover Photo & Fast Profile Details */}
        <div className="relative bg-gradient-to-l from-indigo-700 via-blue-800 to-indigo-900 text-white p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-indigo-500/10 shrink-0">
          <div className="flex items-center gap-5">
            {/* Dynamic Avatar */}
            <div className="relative group">
              <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-white/10 backdrop-blur-md border-2 border-white/20 flex items-center justify-center overflow-hidden shadow-inner">
                {photoUrl ? (
                  <img src={photoUrl} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <User size={44} className="text-white/80" />
                )}
              </div>
              {/* Profile Avatar quick presets overlay */}
              <div 
                className="absolute -bottom-1 -left-1 bg-white hover:bg-slate-50 text-indigo-700 p-1.5 rounded-lg shadow-md cursor-pointer border border-slate-100 transition-all"
                title="تحديث الصورة"
                onClick={() => {
                  const presetUrl = prompt('أدخل رابط الصورة الشخصية للموظف أو اتركه فارغاً:');
                  if (presetUrl !== null) setPhotoUrl(presetUrl);
                }}
              >
                <Settings size={14} />
              </div>
            </div>

            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-bold font-sans tracking-tight">{nameAr}</h2>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  status === 'active' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                }`}>
                  {status === 'active' ? 'نشط بالمنشأة' : status === 'on_leave' ? 'إجازة مصرحة' : 'موقوف'}
                </span>
              </div>
              <p className="text-slate-300 font-mono text-sm mt-1">{nameEn || 'N/A'}</p>
              
              <div className="flex flex-wrap gap-4 mt-3 text-xs text-indigo-200">
                <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-lg">
                  <Briefcase size={12} />
                  <span>{employee.position}</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-lg">
                  <Building size={12} />
                  <span>{employee.department}</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-lg font-mono font-bold">
                  <Layers size={12} />
                  <span>ID: {employee.employee_code}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions Header */}
          <div className="flex gap-2.5">
            <button 
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border border-white/10"
              title="تصدير كملف إكسل للموظف الحالي"
            >
              <Download size={15} />
              <span>تصدير إكسل</span>
            </button>
            <button 
              onClick={handlePrintProfile}
              className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border border-white/10"
              title="طباعة الملف الوظيفي"
            >
              <Printer size={15} />
              <span>طباعة الملف</span>
            </button>
            <button 
              onClick={onClose}
              className="bg-white/10 hover:bg-white/20 p-2.5 rounded-xl transition-all border border-white/10 text-white"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Tab Navigation Menu */}
        <div className="bg-slate-50 border-b border-slate-100 px-6 overflow-x-auto flex gap-2 shrink-0 select-none">
          {[
            { id: 'dashboard', label: 'لوحة التحكم السريعة', icon: Activity },
            { id: 'profile', label: 'البيانات الشخصية والاتصال', icon: User },
            { id: 'employment', label: 'الربط والتعيينات', icon: Briefcase },
            { id: 'salary', label: 'الرواتب والبدلات والبنك', icon: DollarSign },
            { id: 'documents', label: 'خزنة المستندات', icon: FileText },
            { id: 'timeline', label: 'مسار التطور وال timeline', icon: TrendingUp },
            { id: 'actions', label: 'الإنهاء والأرشفة', icon: Archive }
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as any)}
                className={`flex items-center gap-2 py-3 px-4 text-xs font-bold whitespace-nowrap border-b-2 transition-all cursor-pointer ${
                  activeTab === t.id 
                    ? 'border-indigo-600 text-indigo-600' 
                    : 'border-transparent text-gray-500 hover:text-gray-900'
                }`}
              >
                <Icon size={14} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Toast notifications inside overlay */}
        <div className="px-6 pt-4 shrink-0">
          {successMsg && (
            <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-xl flex items-center gap-2 text-emerald-800 text-xs font-semibold animate-slide-in">
              <Award size={15} />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="bg-rose-50 border border-rose-100 p-3 rounded-xl flex items-center gap-2 text-rose-800 text-xs font-semibold animate-slide-in">
              <AlertTriangle size={15} />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Dynamic Inner Tab Body (Scrollable area) */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <Clock size={36} className="animate-spin text-indigo-500 mb-3" />
              <span className="text-sm font-semibold">جاري سحب وتجميع تفاصيل ملف الموظف من السيرفر الرئيسي...</span>
            </div>
          ) : (
            <div>
              {/* TAB 1: DASHBOARD */}
              {activeTab === 'dashboard' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6" id="emp_dash_tab">
                  {/* Attendance Performance */}
                  <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400 text-xs font-bold">الحضور والانضباط</span>
                      <Activity size={18} className="text-blue-600" />
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-black text-slate-800 font-mono">{attendanceRate}%</span>
                      <span className="text-slate-400 text-xs">نسبة الالتزام</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs pt-2">
                      <div className="bg-white p-2.5 rounded-xl border border-slate-100">
                        <span className="text-gray-400 block mb-0.5">أيام الحضور</span>
                        <span className="font-bold text-slate-700 font-mono">{presentDays} / {totalAttDays}</span>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-slate-100">
                        <span className="text-gray-400 block mb-0.5">تأخيرات مسجلة</span>
                        <span className="font-bold text-rose-600 font-mono">{lateDays}</span>
                      </div>
                    </div>
                  </div>

                  {/* Leave Metrics */}
                  <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400 text-xs font-bold">رصيد الإجازات</span>
                      <Calendar size={18} className="text-emerald-600" />
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-black text-slate-800 font-mono">
                        {leaves.filter(l => l.status === 'approved').reduce((acc, curr) => acc + curr.duration, 0)}
                      </span>
                      <span className="text-slate-400 text-xs">أيام مستهلكة</span>
                    </div>
                    <div className="text-xs bg-white p-3 rounded-xl border border-slate-100">
                      <span className="text-gray-400 block mb-1">آخر طلب إجازة مسجل</span>
                      {leaves.length > 0 ? (
                        <div className="flex justify-between items-center mt-1">
                          <span className="font-bold text-slate-700">{leaves[0].leave_type === 'annual' ? 'سنوية' : 'مرضية'} ({leaves[0].duration} أيام)</span>
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            leaves[0].status === 'approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          }`}>
                            {leaves[0].status === 'approved' ? 'معتمد' : 'معلق'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400">لا يوجد إجازات سابقة</span>
                      )}
                    </div>
                  </div>

                  {/* Financial Quickview */}
                  <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400 text-xs font-bold">صافي الراتب الشهري</span>
                      <DollarSign size={18} className="text-indigo-600" />
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-black text-slate-800 font-mono">{computedNetSalary.toLocaleString()}</span>
                      <span className="text-slate-400 text-xs">ج.م / شهري</span>
                    </div>
                    <div className="text-xs bg-white p-3 rounded-xl border border-slate-100">
                      <div className="flex justify-between">
                        <span className="text-gray-400">الأساسي:</span>
                        <span className="font-bold text-slate-700">{basicSalary.toLocaleString()} ج.م</span>
                      </div>
                      <div className="flex justify-between mt-1">
                        <span className="text-gray-400">إجمالي البدلات:</span>
                        <span className="font-bold text-emerald-600">
                          +{(Number(housingAllowance) + Number(transportAllowance) + Number(foodAllowance) + Number(mobileAllowance) + Number(bonusAllowance) + Number(overtimeAllowance)).toLocaleString()} ج.م
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Active Assigned Assets */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 md:col-span-2 space-y-3">
                    <h4 className="text-xs font-bold text-gray-400 block uppercase">العهد والأجهزة النشطة المسجلة</h4>
                    {assetAssignments.length === 0 ? (
                      <div className="text-gray-400 text-xs py-4">لا توجد أجهزة أو عهد مسلمة للموظف حالياً في النظام.</div>
                    ) : (
                      <div className="space-y-2">
                        {assetAssignments.map(as => (
                          <div key={as.id} className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl text-xs">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                              <span className="font-semibold text-slate-700">{(as as any).asset_name}</span>
                              <span className="text-slate-400">({(as as any).asset_type})</span>
                            </div>
                            <span className="text-gray-400 font-mono">سيريال: {(as as any).serial_number || 'N/A'}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Document Expiration Warnings */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 space-y-3">
                    <h4 className="text-xs font-bold text-gray-400 block uppercase">التنبيهات والمستندات منتهية الصلاحية</h4>
                    {documents.length === 0 ? (
                      <div className="text-gray-400 text-xs py-4">لا توجد مستندات مسجلة في خزنة الموظف.</div>
                    ) : (
                      <div className="space-y-2">
                        {documents.map(doc => {
                          const isExpired = new Date(doc.expiry_date) < new Date();
                          return (
                            <div key={doc.id} className={`flex justify-between items-center p-2.5 rounded-xl text-xs ${
                              isExpired ? 'bg-rose-50 text-rose-800' : 'bg-slate-50 text-slate-700'
                            }`}>
                              <span>{doc.doc_type}</span>
                              <span className="font-semibold">{isExpired ? 'منتهي الصلاحية!' : `ينتهي في: ${doc.expiry_date.split('T')[0]}`}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: PERSONAL PROFILE */}
              {activeTab === 'profile' && (
                <form onSubmit={handleSaveProfile} className="space-y-6" id="emp_profile_tab">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Basic details */}
                    <div className="md:col-span-3">
                      <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">البيانات الشخصية الأساسية</h3>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">الاسم بالعربية *</label>
                      <input 
                        type="text" 
                        value={nameAr}
                        onChange={(e) => setNameAr(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">الاسم بالإنجليزية</label>
                      <input 
                        type="text" 
                        value={nameEn}
                        onChange={(e) => setNameEn(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm font-mono text-left"
                        dir="ltr"
                        placeholder="e.g. Ahmed Mohamed"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">الرقم القومي (14 رقم) *</label>
                      <input 
                        type="text" 
                        value={nationalId}
                        onChange={(e) => setNationalId(e.target.value)}
                        maxLength={14}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm font-mono"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">رقم جواز السفر</label>
                      <input 
                        type="text" 
                        value={passport}
                        onChange={(e) => setPassport(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm font-mono uppercase"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">الجنسية</label>
                      <input 
                        type="text" 
                        value={nationality}
                        onChange={(e) => setNationality(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">النوع</label>
                      <select 
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      >
                        <option value="male">ذكر</option>
                        <option value="female">أنثى</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">الحالة الاجتماعية</label>
                      <select 
                        value={maritalStatus}
                        onChange={(e) => setMaritalStatus(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      >
                        <option value="single">أعزب</option>
                        <option value="married">متزوج</option>
                        <option value="divorced">مطلق</option>
                        <option value="widowed">أرمل</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">تاريخ الميلاد</label>
                      <input 
                        type="date" 
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">الديانة</label>
                      <select 
                        value={religion}
                        onChange={(e) => setReligion(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      >
                        <option value="Muslim">مسلم</option>
                        <option value="Christian">مسيحي</option>
                        <option value="Other">أخرى</option>
                      </select>
                    </div>

                    {/* Contact details */}
                    <div className="md:col-span-3 pt-4">
                      <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">بيانات الاتصال والتواصل الوطني</h3>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">البريد الإلكتروني</label>
                      <input 
                        type="email" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">رقم الهاتف الجوال *</label>
                      <input 
                        type="text" 
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm font-mono"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">العنوان السكني التفصيلي</label>
                      <input 
                        type="text" 
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                        placeholder="مثال: شبرا، القاهرة، ش 12 شقة 4"
                      />
                    </div>

                    {/* Emergency Contacts */}
                    <div className="md:col-span-3 pt-4">
                      <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">جهة الاتصال المعتمدة في الطوارئ</h3>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">اسم جهة الاتصال</label>
                      <input 
                        type="text" 
                        value={emergencyName}
                        onChange={(e) => setEmergencyName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                        placeholder="e.g. محمد سليمان (أخ)"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">هاتف جهة الاتصال</label>
                      <input 
                        type="text" 
                        value={emergencyPhone}
                        onChange={(e) => setEmergencyPhone(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-4">
                    <button
                      type="submit"
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-8 rounded-xl text-xs transition-all shadow-xs cursor-pointer"
                    >
                      حفظ وتحديث البيانات الشخصية
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: EMPLOYMENT */}
              {activeTab === 'employment' && (
                <form onSubmit={handleSaveEmployment} className="space-y-6" id="emp_employment_tab">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-3">
                      <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">التنسيب والهيكل التنظيمي والدرجة</h3>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">الشركة التابع لها</label>
                      <select 
                        value={companyId} 
                        onChange={(e) => setCompanyId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      >
                        <option value="">اختر الشركة...</option>
                        {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">الفرع / المصنع</label>
                      <select 
                        value={branchId} 
                        onChange={(e) => setBranchId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      >
                        <option value="">اختر الفرع...</option>
                        {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">الإدارة العامة</label>
                      <select 
                        value={deptId} 
                        onChange={(e) => setDeptId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      >
                        <option value="">اختر الإدارة...</option>
                        {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">القسم الفرعي / الورشة</label>
                      <select 
                        value={sectId} 
                        onChange={(e) => setSectId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      >
                        <option value="">اختر القسم...</option>
                        {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">المسمى الوظيفي الرسمي *</label>
                      <select 
                        value={jobTitleId} 
                        onChange={(e) => setJobTitleId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                        required
                      >
                        <option value="">اختر المسمى...</option>
                        {jobTitles.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">الدرجة الوظيفية (Grade)</label>
                      <select 
                        value={gradeId} 
                        onChange={(e) => setGradeId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      >
                        <option value="">اختر الدرجة...</option>
                        {grades.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">المدير المباشر</label>
                      <select 
                        value={managerId} 
                        onChange={(e) => setManagerId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      >
                        <option value="">لا يوجد (أو رئيس المنشأة)</option>
                        {employees.filter(e => e.id !== employee.id).map(emp => (
                          <option key={emp.id} value={emp.id}>{emp.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">وردية العمل الافتراضية (Shift)</label>
                      <select 
                        value={shiftId} 
                        onChange={(e) => setShiftId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      >
                        <option value="">اختر الوردية...</option>
                        {shifts.map(s => <option key={s.id} value={s.id}>{s.name} ({s.start_time} - {s.end_time})</option>)}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">مركز التكلفة المحاسبي (Cost Center)</label>
                      <select 
                        value={costCenterId} 
                        onChange={(e) => setCostCenterId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      >
                        <option value="">اختر مركز التكلفة...</option>
                        {costCenters.map(cc => <option key={cc.id} value={cc.id}>{cc.name}</option>)}
                      </select>
                    </div>

                    <div className="md:col-span-3 pt-4">
                      <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">تفاصيل العقد وتاريخ التعيين</h3>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">نوع التوظيف</label>
                      <select 
                        value={empType} 
                        onChange={(e) => setEmpType(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      >
                        <option value="full-time">دوام كامل (Full-time)</option>
                        <option value="part-time">دوام جزئي (Part-time)</option>
                        <option value="temporary">عقد مؤقت (Temporary)</option>
                        <option value="consultant">مستشار (Consultant)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">تاريخ المباشرة والالتحاق *</label>
                      <input 
                        type="date" 
                        value={joinDate}
                        onChange={(e) => setJoinDate(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">حالة العمل الحالية</label>
                      <select 
                        value={status} 
                        onChange={(e) => setStatus(e.target.value as any)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      >
                        <option value="active">نشط بالعمل (Active)</option>
                        <option value="on_leave">في إجازة مصرحة (On Leave)</option>
                        <option value="suspended">موقوف احتياطياً (Suspended)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end pt-4">
                    <button
                      type="submit"
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-8 rounded-xl text-xs transition-all shadow-xs cursor-pointer"
                    >
                      حفظ وتحديث الربط التنظيمي والوظيفي
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 4: SALARY & BANK INFO */}
              {activeTab === 'salary' && (
                <form onSubmit={handleSaveSalary} className="space-y-6" id="emp_salary_tab">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Salary inputs */}
                    <div className="md:col-span-3">
                      <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">هيكل الراتب وبدلات الموظف</h3>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">الراتب الأساسي (Basic Salary) *</label>
                      <input 
                        type="number" 
                        value={basicSalary}
                        onChange={(e) => setBasicSalary(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm font-semibold"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">بدل السكن شهرياً</label>
                      <input 
                        type="number" 
                        value={housingAllowance}
                        onChange={(e) => setHousingAllowance(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">بدل الانتقالات / النقل</label>
                      <input 
                        type="number" 
                        value={transportAllowance}
                        onChange={(e) => setTransportAllowance(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">بدل الغذاء والوجبات</label>
                      <input 
                        type="number" 
                        value={foodAllowance}
                        onChange={(e) => setFoodAllowance(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">بدل الجوال والاتصالات</label>
                      <input 
                        type="number" 
                        value={mobileAllowance}
                        onChange={(e) => setMobileAllowance(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">مكافآت وحوافز التميز المعتادة</label>
                      <input 
                        type="number" 
                        value={bonusAllowance}
                        onChange={(e) => setBonusAllowance(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm text-emerald-600 font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">ساعات العمل الإضافية (Overtime)</label>
                      <input 
                        type="number" 
                        value={overtimeAllowance}
                        onChange={(e) => setOvertimeAllowance(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm text-emerald-600"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">الاستقطاعات والخصومات والتأمينات</label>
                      <input 
                        type="number" 
                        value={deductions}
                        onChange={(e) => setDeductions(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm text-rose-600"
                      />
                    </div>

                    {/* Massive Bold calculated digital display of Net Salary */}
                    <div className="bg-slate-900 text-white rounded-2xl p-5 flex flex-col justify-center items-center">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">صافي الراتب المستحق تلقائياً</span>
                      <span className="text-2xl font-black font-mono text-amber-400">{computedNetSalary.toLocaleString()} ج.م</span>
                      <span className="text-[9px] text-slate-500 mt-2">مباشر: الراتب + البدلات - الخصومات</span>
                    </div>

                    {/* Bank Information */}
                    <div className="md:col-span-3 pt-4">
                      <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">بيانات الحساب البنكي والتحويل المباشر</h3>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">اسم البنك المحول إليه</label>
                      <input 
                        type="text" 
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm"
                        placeholder="e.g. البنك الأهلي المصري"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">رقم الآيبان الدولي (IBAN)</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          value={bankIban}
                          onChange={(e) => setBankIban(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 pl-10 pr-3.5 rounded-xl text-sm font-mono text-left uppercase"
                          dir="ltr"
                          placeholder="EG0000000000000000000000000"
                        />
                        {bankIban && (
                          <button 
                            type="button"
                            onClick={() => copyToClipboard(bankIban, 'iban')}
                            className="absolute left-3.5 top-3 text-slate-400 hover:text-indigo-600"
                          >
                            {copiedField === 'iban' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">رقم الحساب البنكي الداخلي</label>
                      <input 
                        type="text" 
                        value={bankAccountNo}
                        onChange={(e) => setBankAccountNo(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm font-mono"
                        placeholder="0000-000000-000"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-600 block">كود السويفت (SWIFT Code)</label>
                      <input 
                        type="text" 
                        value={bankSwift}
                        onChange={(e) => setBankSwift(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3.5 rounded-xl text-sm font-mono uppercase"
                        placeholder="NBEGEGCX"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-4">
                    <button
                      type="submit"
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-8 rounded-xl text-xs transition-all shadow-xs cursor-pointer"
                    >
                      تحديث الراتب وتفاصيل البنك
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 5: DOCUMENTS */}
              {activeTab === 'documents' && (
                <div className="space-y-8" id="emp_docs_tab">
                  {/* Upload new Document Form */}
                  <form onSubmit={handleAddDocument} className="bg-slate-50/50 p-6 rounded-2xl border border-slate-100 space-y-4">
                    <h3 className="text-xs font-bold text-indigo-700 block uppercase">تسجيل وأرشفة مستند جديد في خزنة الموظف</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-gray-600 block">نوع المستند</label>
                        <select 
                          value={docType}
                          onChange={(e) => setDocType(e.target.value)}
                          className="w-full bg-white border border-slate-200 py-2 px-3 rounded-xl text-xs"
                        >
                          <option value="National ID">بطاقة الرقم القومي (National ID)</option>
                          <option value="Passport">جواز السفر (Passport)</option>
                          <option value="SOCIETY INSURANCE">الاستمارة التأمينية (Social Insurance)</option>
                          <option value="Graduation Certificate">مؤهل التخرج (Graduation Cert)</option>
                          <option value="Criminal Record">فيش وتشبيه (Criminal Record)</option>
                          <option value="Military Status">شهادة الجيش (Military Status)</option>
                          <option value="CV">السيرة الذاتية (CV)</option>
                          <option value="Other">مستند إداري آخر (Other)</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-gray-600 block">رقم المستند / الرقم التعريفي</label>
                        <input 
                          type="text"
                          value={docNo}
                          onChange={(e) => setDocNo(e.target.value)}
                          className="w-full bg-white border border-slate-200 py-2 px-3 rounded-xl text-xs font-mono"
                          placeholder="e.g. 10029302"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-gray-600 block">تاريخ انتهاء المستند</label>
                        <input 
                          type="date"
                          value={docExpiry}
                          onChange={(e) => setDocExpiry(e.target.value)}
                          className="w-full bg-white border border-slate-200 py-2 px-3 rounded-xl text-xs"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-gray-600 block">تنبيه قبل الانتهاء بـ (أيام)</label>
                        <input 
                          type="number"
                          value={docAlarmDays}
                          onChange={(e) => setDocAlarmDays(Number(e.target.value))}
                          className="w-full bg-white border border-slate-200 py-2 px-3 rounded-xl text-xs font-mono"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button 
                        type="submit"
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-6 rounded-xl text-xs transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                      >
                        <Plus size={14} />
                        <span>أرشفة وحفظ المستند</span>
                      </button>
                    </div>
                  </form>

                  {/* Documents vault listing */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-slate-800">المستندات والأوراق المؤرشفة حالياً في الخزنة الإلكترونية</h3>
                    
                    {documents.length === 0 ? (
                      <div className="text-center py-10 border border-dashed border-slate-200 rounded-2xl text-gray-400 text-xs">
                        لا توجد مستندات مؤرشفة حالياً لهذا الموظف. يمكنك استخدام النموذج بالأعلى لحفظ أول بطاقة أو ملف.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {documents.map(doc => {
                          const isExpired = new Date(doc.expiry_date) < new Date();
                          return (
                            <div key={doc.id} className="bg-white p-4 rounded-2xl border border-slate-100 flex justify-between items-center gap-4 hover:shadow-xs transition-shadow">
                              <div className="flex items-center gap-3">
                                <div className={`p-3 rounded-xl ${
                                  isExpired ? 'bg-rose-50 text-rose-600' : 'bg-indigo-50 text-indigo-600'
                                }`}>
                                  <FileText size={20} />
                                </div>
                                <div className="space-y-1">
                                  <span className="font-bold text-slate-800 text-xs block">{doc.doc_type}</span>
                                  <div className="flex gap-4 text-[10px] text-gray-400">
                                    <span>رقم: {doc.doc_number || 'غير مسجل'}</span>
                                    <span className={isExpired ? 'text-rose-600 font-bold' : ''}>
                                      {isExpired ? 'انتهى صلاحيته!' : `تاريخ الانتهاء: ${doc.expiry_date.split('T')[0]}`}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex gap-1.5">
                                <button 
                                  onClick={() => setPreviewDoc(doc)}
                                  className="p-2 hover:bg-slate-100 text-slate-600 rounded-xl transition-all"
                                  title="معاينة المستند"
                                >
                                  <Eye size={14} />
                                </button>
                                <a 
                                  href={doc.file_url} 
                                  download 
                                  className="p-2 hover:bg-slate-100 text-slate-600 rounded-xl transition-all block"
                                  title="تحميل المستند"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    alert(`جاري تحميل ملف المستند المحاكي: ${doc.doc_type}\nالاسم: ${employee.employee_code || employee.name}`);
                                  }}
                                >
                                  <Download size={14} />
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* DOCUMENT PREVIEW OVERLAY MODAL */}
                  <AnimatePresence>
                    {previewDoc && (
                      <div className="fixed inset-0 bg-slate-900/70 flex items-center justify-center p-6 z-50 backdrop-blur-md">
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          className="bg-white rounded-2xl border border-slate-100 shadow-2xl max-w-lg w-full p-6 text-right space-y-4"
                        >
                          <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                            <span className="font-bold text-slate-800 font-sans">معاينة مستند الموظف الشامل</span>
                            <button onClick={() => setPreviewDoc(null)} className="text-gray-400 hover:text-gray-600">
                              <X size={18} />
                            </button>
                          </div>

                          <div className="bg-slate-100 rounded-xl p-8 border border-slate-200/60 flex flex-col items-center justify-center space-y-3">
                            {/* Simulated graphical passport or national id card */}
                            <div className="w-full bg-linear-to-r from-indigo-600 to-indigo-800 text-white rounded-2xl p-5 shadow-lg relative overflow-hidden text-right font-mono max-w-sm">
                              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-10 -mt-10"></div>
                              <div className="text-[9px] text-indigo-200 tracking-wider">THE NATIONAL FACTORY FOR PLASTICS</div>
                              <div className="text-sm font-bold mt-1 font-sans">{previewDoc.doc_type}</div>
                              <div className="text-xs text-indigo-100 mt-3">رقم المستند: {previewDoc.doc_number || 'N/A'}</div>
                              <div className="text-xs text-indigo-100">المستفيد: {nameAr}</div>
                              <div className="text-[10px] text-amber-300 mt-4">ينتهي في: {previewDoc.expiry_date.split('T')[0]}</div>
                            </div>
                            <span className="text-[10px] text-gray-400">هذه نسخة إلكترونية مأرشفة محاكاة للمستند الأصلي.</span>
                          </div>

                          <div className="flex justify-end gap-2.5 pt-2">
                            <button 
                              onClick={() => setPreviewDoc(null)} 
                              className="bg-slate-100 hover:bg-slate-200 text-gray-700 py-2 px-4 rounded-xl text-xs font-bold transition-all"
                            >
                              إغلاق المعاينة
                            </button>
                            <button 
                              onClick={() => alert('جاري توجيه الأمر للطابعة...')}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                            >
                              <Printer size={13} />
                              <span>طباعة فورية</span>
                            </button>
                          </div>
                        </motion.div>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* TAB 6: TIMELINE */}
              {activeTab === 'timeline' && (
                <div className="space-y-6" id="emp_timeline_tab">
                  <h3 className="text-sm font-bold text-slate-800 mb-4">مسار التطور والجدول الزمني الموحد لوثائق الموظف</h3>
                  
                  {timelineSorted.length === 0 ? (
                    <div className="text-center py-12 text-gray-400 text-xs">
                      لا توجد أحداث مسجلة في خط الموظف حالياً.
                    </div>
                  ) : (
                    <div className="relative border-r-2 border-slate-200 mr-4 pl-4 space-y-6 text-right">
                      {timelineSorted.map((ev, index) => {
                        const Icon = ev.type === 'join' ? Briefcase : ev.type === 'career' ? TrendingUp : ev.type === 'penalty' ? AlertTriangle : ev.type === 'reward' ? Award : Calendar;
                        const iconBg = ev.type === 'join' ? 'bg-indigo-500' : ev.type === 'career' ? 'bg-blue-500' : ev.type === 'penalty' ? 'bg-rose-500' : ev.type === 'reward' ? 'bg-amber-500' : 'bg-emerald-500';
                        return (
                          <div key={index} className="relative pr-6">
                            {/* Circular bullet */}
                            <div className={`absolute -right-[27px] top-1.5 w-6 h-6 rounded-full flex items-center justify-center text-white ${iconBg} shadow-md`}>
                              <Icon size={12} />
                            </div>

                            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-1 hover:bg-white hover:shadow-xs transition-all">
                              <span className="text-[10px] text-gray-400 font-mono font-bold block">{ev.date}</span>
                              <h4 className="font-bold text-slate-800 text-xs">{ev.title}</h4>
                              <p className="text-gray-500 text-xs mt-1 leading-relaxed">{ev.desc}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 7: ACTIONS & TERMINATION */}
              {activeTab === 'actions' && (
                <form onSubmit={handleSaveEmployment} className="space-y-6" id="emp_actions_tab">
                  <div className="bg-rose-50/50 p-6 rounded-2xl border border-rose-100/60 space-y-4">
                    <div className="flex items-center gap-3 text-rose-800">
                      <AlertTriangle size={24} />
                      <h3 className="text-sm font-bold">إيقاف الخدمة أو الاستقالة / إنهاء التعاقد المباشر</h3>
                    </div>
                    <p className="text-gray-500 text-xs">
                      عند إنهاء خدمة موظف، يرجى تدوين سبب ترك العمل بوضوح باللغة العربية وتحديد تاريخ التمكين النهائي، لكي تحفظ حقوقه ويصنف كـ "موقوف" أو "مؤرشف" في شؤون الأفراد.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-rose-900 block">سبب ترك العمل / الاستقالة</label>
                        <textarea 
                          value={leavingReason}
                          onChange={(e) => setLeavingReason(e.target.value)}
                          rows={2}
                          className="w-full bg-white border border-rose-200 focus:border-rose-500 focus:outline-hidden py-2 px-3 rounded-xl text-xs text-right"
                          placeholder="اكتب تفاصيل الاستقالة أو الاستغناء..."
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-rose-900 block">تاريخ إنهاء الخدمة الفعلي</label>
                        <input 
                          type="date"
                          value={terminationDate}
                          onChange={(e) => setTerminationDate(e.target.value)}
                          className="w-full bg-white border border-rose-200 focus:border-rose-500 focus:outline-hidden py-2 px-3 rounded-xl text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button 
                        type="button"
                        onClick={async () => {
                          if (!confirm('هل أنت متأكد من أرشفة هذا الموظف كموقوف؟')) return;
                          try {
                            await onUpdate(employee.id, {
                              status: 'suspended',
                              leaving_reason: leavingReason,
                              termination_date: terminationDate || new Date().toISOString().split('T')[0]
                            });
                            setStatus('suspended');
                            setSuccessMsg('تم أرشفة الموظف وتعديل حالته بنجاح.');
                          } catch (err: any) {
                            setErrorMsg('فشل الإجراء: ' + err.message);
                          }
                        }}
                        className="bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 px-6 rounded-xl text-xs transition-all shadow-xs flex items-center gap-1"
                      >
                        <Archive size={14} />
                        <span>تنفيذ إنهاء الخدمة والأرشفة</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
