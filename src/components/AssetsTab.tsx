/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Laptop, 
  Smartphone, 
  Car, 
  Wrench, 
  Plus, 
  QrCode, 
  User, 
  Calendar, 
  Check, 
  Loader, 
  AlertCircle,
  Inbox
} from 'lucide-react';
import * as api from '../lib/api';
import { Asset, AssetAssignment, AssetMaintenance, Employee } from '../types';

interface AssetsTabProps {
  employees: Employee[];
  currentUserRole: 'owner' | 'hr' | 'employee';
}

export default function AssetsTab({ employees, currentUserRole }: AssetsTabProps) {
  const isEmployee = currentUserRole === 'employee';

  const [assets, setAssets] = useState<Asset[]>([]);
  const [assignments, setAssignments] = useState<AssetAssignment[]>([]);
  const [maintenance, setMaintenance] = useState<AssetMaintenance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeSubTab, setActiveSubTab] = useState<'inventory' | 'assignments' | 'maintenance'>('inventory');

  // Modal control
  const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isMaintenanceModalOpen, setIsMaintenanceModalOpen] = useState(false);

  // New Asset states
  const [assetName, setAssetName] = useState('');
  const [assetType, setAssetType] = useState('IT Hardware');
  const [assetSerial, setAssetSerial] = useState('');
  const [assetBarcode, setAssetBarcode] = useState('');
  const [assetDetails, setAssetDetails] = useState('');

  // Assignment checkout states
  const [assignAssetId, setAssignAssetId] = useState('');
  const [assignEmpId, setAssignEmpId] = useState('');
  const [assignDueDate, setAssignDueDate] = useState('');

  // Maintenance states
  const [maintAssetId, setMaintAssetId] = useState('');
  const [maintDesc, setMaintDesc] = useState('');
  const [maintCost, setMaintCost] = useState(0);

  useEffect(() => {
    loadAssetData();
  }, []);

  const loadAssetData = async () => {
    setLoading(true);
    setError('');
    try {
      const fetchedAssets = await api.getAssets();
      setAssets(fetchedAssets);
      if (!isEmployee) {
        const fetchedAssigns = await api.getAssetAssignments();
        setAssignments(fetchedAssigns);
        const fetchedMaint = await api.getAssetMaintenance();
        setMaintenance(fetchedMaint);
      }
    } catch (err: any) {
      console.error(err);
      setError('فشل في تحميل بيانات الأصول والعهدة: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetName || !assetType) {
      setError('يرجى كتابة اسم الأصل وتحديد نوعه.');
      return;
    }
    try {
      const genQr = 'QR-' + (assetBarcode || Math.random().toString(36).substr(2, 9).toUpperCase());
      await api.createAsset({
        name: assetName,
        type: assetType,
        serial_number: assetSerial || undefined,
        barcode: assetBarcode || undefined,
        qr_code: genQr,
        details: assetDetails || undefined
      });
      setIsAssetModalOpen(false);
      resetAssetForm();
      loadAssetData();
    } catch (err: any) {
      setError('فشل في إضافة الأصل: ' + err.message);
    }
  };

  const resetAssetForm = () => {
    setAssetName('');
    setAssetType('IT Hardware');
    setAssetSerial('');
    setAssetBarcode('');
    setAssetDetails('');
  };

  const handleAssignAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignAssetId || !assignEmpId) {
      setError('يرجى تحديد الأصل واختيار الموظف المستلم.');
      return;
    }
    try {
      await api.assignAsset({
        asset_id: assignAssetId,
        employee_id: assignEmpId,
        assigned_date: new Date().toISOString().split('T')[0],
        return_due_date: assignDueDate || undefined
      });
      setIsAssignModalOpen(false);
      resetAssignForm();
      loadAssetData();
    } catch (err: any) {
      setError('فشل في إتمام عملية تسليم العهدة: ' + err.message);
    }
  };

  const resetAssignForm = () => {
    setAssignAssetId('');
    setAssignEmpId('');
    setAssignDueDate('');
  };

  const handleReturnAsset = async (assignmentId: string) => {
    const returnDate = new Date().toISOString().split('T')[0];
    const condition = prompt('أدخل حالة الأصل عند الاسترجاع (مثال: سليمة، يوجد خدوش بسيطة):', 'سليمة');
    if (condition === null) return; // cancelled
    try {
      await api.returnAsset(assignmentId, returnDate, condition);
      loadAssetData();
    } catch (err: any) {
      setError('فشل في إثبات استرجاع العهدة: ' + err.message);
    }
  };

  const handleLogMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!maintAssetId || !maintDesc) {
      setError('يرجى تحديد الأصل ووصف العطل.');
      return;
    }
    try {
      await api.logAssetMaintenance({
        asset_id: maintAssetId,
        maintenance_date: new Date().toISOString().split('T')[0],
        description: maintDesc,
        cost: maintCost,
        status: 'pending' // Send to maintenance state
      });
      setIsMaintenanceModalOpen(false);
      setMaintAssetId('');
      setMaintDesc('');
      setMaintCost(0);
      loadAssetData();
    } catch (err: any) {
      setError('فشل في تسجيل عملية الصيانة: ' + err.message);
    }
  };

  const getAssetTypeIcon = (type: string) => {
    if (type.toLowerCase().includes('car') || type.toLowerCase().includes('vehicle')) return <Car className="w-5 h-5 text-indigo-600" />;
    if (type.toLowerCase().includes('phone') || type.toLowerCase().includes('mobile')) return <Smartphone className="w-5 h-5 text-teal-600" />;
    return <Laptop className="w-5 h-5 text-blue-600" />;
  };

  return (
    <div className="space-y-6" id="assets-tab-root">
      {/* Tab Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">إدارة الأصول والعهد والمستودعات (Assets)</h2>
          <p className="text-sm text-gray-500">جرد وتخصيص الأجهزة للشباب والمهندسين وتتبع طلبات الصيانة والفحص الدوري.</p>
        </div>
        {!isEmployee && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAssetModalOpen(true)}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              إضافة أصل جديد للجرد
            </button>
            <button
              onClick={() => {
                const availables = assets.filter(a => a.status === 'available');
                if (availables.length > 0) {
                  setAssignAssetId(availables[0].id);
                }
                if (employees.length > 0) {
                  setAssignEmpId(employees[0].id);
                }
                setIsAssignModalOpen(true);
              }}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
              disabled={assets.filter(a => a.status === 'available').length === 0}
            >
              <Inbox className="w-4 h-4" />
              تسليم عهدة لموظف
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border-r-4 border-red-500 text-red-800 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      {/* Subtab Navigation */}
      <div className="flex bg-gray-100 p-1 rounded-lg w-max">
        <button
          onClick={() => setActiveSubTab('inventory')}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
            activeSubTab === 'inventory' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          مستودع الأصول المخزنة ({assets.length})
        </button>
        {!isEmployee && (
          <>
            <button
              onClick={() => setActiveSubTab('assignments')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                activeSubTab === 'assignments' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              العهد المسلمة النشطة ({assignments.filter(a => a.status === 'active').length})
            </button>
            <button
              onClick={() => setActiveSubTab('maintenance')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                activeSubTab === 'maintenance' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              سجلات الفحص والصيانة ({maintenance.length})
            </button>
          </>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-gray-400">
          <Loader className="w-8 h-8 animate-spin" />
          <p className="text-sm">جاري جلب بيانات المستودع الفعلي من Supabase...</p>
        </div>
      ) : activeSubTab === 'inventory' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {assets.length === 0 ? (
            <div className="col-span-full py-12 text-center border-2 border-dashed border-gray-200 rounded-xl text-gray-400">
              <Laptop className="w-12 h-12 mx-auto mb-2 opacity-55" />
              المستودع فارغ ولا توجد أصول مدرجة حالياً.
            </div>
          ) : (
            assets.map(asset => (
              <div key={asset.id} className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                      {getAssetTypeIcon(asset.type)}
                    </div>
                    <div>
                      <span className="text-xs text-gray-400 uppercase font-bold">{asset.type}</span>
                      <h4 className="font-bold text-gray-800">{asset.name}</h4>
                    </div>
                  </div>
                  <span className={`text-xxs font-black px-2.5 py-1 rounded-full uppercase ${
                    asset.status === 'available' ? 'bg-emerald-50 text-emerald-700' :
                    asset.status === 'assigned' ? 'bg-blue-50 text-blue-700' :
                    asset.status === 'maintenance' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
                  }`}>
                    {asset.status === 'available' ? 'متاح ومخزن' :
                     asset.status === 'assigned' ? 'مسلّم عهدة' :
                     asset.status === 'maintenance' ? 'تحت الصيانة' : 'تالف / خارج الخدمة'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-gray-500 bg-gray-50 p-3 rounded-xl border border-gray-50">
                  {asset.serial_number && (
                    <p>
                      <span className="text-gray-400 font-bold block">الرقم التسلسلي:</span>
                      <span className="font-mono font-medium">{asset.serial_number}</span>
                    </p>
                  )}
                  {asset.barcode && (
                    <p>
                      <span className="text-gray-400 font-bold block">الباركود التتبعي:</span>
                      <span className="font-mono font-medium">{asset.barcode}</span>
                    </p>
                  )}
                </div>

                {asset.details && (
                  <p className="text-xs text-gray-500 leading-relaxed italic">{asset.details}</p>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-gray-50 text-xxs text-gray-400 font-mono">
                  <span className="flex items-center gap-1">
                    <QrCode className="w-3.5 h-3.5" />
                    {asset.qr_code || 'بدون رمز'}
                  </span>
                  {!isEmployee && asset.status === 'available' && (
                    <button
                      onClick={() => {
                        setMaintAssetId(asset.id);
                        setIsMaintenanceModalOpen(true);
                      }}
                      className="text-amber-600 hover:underline cursor-pointer flex items-center gap-0.5"
                    >
                      <Wrench className="w-3 h-3" />
                      إحالة للصيانة
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      ) : activeSubTab === 'assignments' ? (
        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4">اسم الأصل العهدة</th>
                  <th className="px-6 py-4">كود المستلم</th>
                  <th className="px-6 py-4">اسم الموظف المستلم</th>
                  <th className="px-6 py-4">تاريخ الاستلام</th>
                  <th className="px-6 py-4">موعد الرد المتوقع</th>
                  <th className="px-6 py-4">تاريخ الرد الفعلي</th>
                  <th className="px-6 py-4 text-left">التحكم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {assignments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-gray-400">
                      لا يوجد عهد نشطة حالياً.
                    </td>
                  </tr>
                ) : (
                  assignments.map(ass => (
                    <tr key={ass.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {getAssetTypeIcon(ass.asset_type || '')}
                          <div>
                            <p className="font-bold">{ass.asset_name}</p>
                            <p className="text-xs text-gray-400 font-mono">{ass.serial_number}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs">{ass.employee_code}</td>
                      <td className="px-6 py-4 font-semibold">{ass.employee_name}</td>
                      <td className="px-6 py-4 text-xs">
                        {ass.assigned_date ? new Date(ass.assigned_date).toLocaleDateString('ar') : 'مجهول'}
                      </td>
                      <td className="px-6 py-4 text-xs text-amber-600 font-bold">
                        {ass.return_due_date ? new Date(ass.return_due_date).toLocaleDateString('ar') : 'مفتوح'}
                      </td>
                      <td className="px-6 py-4 text-xs text-emerald-600 font-bold">
                        {ass.returned_date ? (
                          <span>
                            {new Date(ass.returned_date).toLocaleDateString('ar')}
                            <span className="block text-xxs text-gray-400 font-normal">الحالة: {ass.return_condition}</span>
                          </span>
                        ) : (
                          <span className="text-gray-400">تحت يد الموظف</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-left">
                        {ass.status === 'active' && (
                          <button
                            onClick={() => handleReturnAsset(ass.id)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                          >
                            تأكيد استرداد العهدة
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4">اسم الأصل</th>
                  <th className="px-6 py-4">تاريخ الفحص والصيانة</th>
                  <th className="px-6 py-4">تفاصيل العطل والتدخل الفني</th>
                  <th className="px-6 py-4">تكلفة الإصلاح الفعلي</th>
                  <th className="px-6 py-4">الحالة الحالية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {maintenance.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-12 text-gray-400">
                      لا توجد عمليات صيانة مسجلة حالياً.
                    </td>
                  </tr>
                ) : (
                  maintenance.map(m => (
                    <tr key={m.id}>
                      <td className="px-6 py-4 font-bold">{m.asset_name}</td>
                      <td className="px-6 py-4 text-xs">{new Date(m.maintenance_date).toLocaleDateString('ar')}</td>
                      <td className="px-6 py-4 text-xs max-w-xs">{m.description}</td>
                      <td className="px-6 py-4 font-bold text-gray-800">{m.cost} ج.م</td>
                      <td className="px-6 py-4">
                        <span className={`text-xxs px-2 py-0.5 rounded font-bold ${
                          m.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {m.status === 'completed' ? 'تمت الصيانة بنجاح' : 'جاري الفحص والإصلاح'}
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

      {/* Modal 1: Create Asset */}
      {isAssetModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">إضافة أصل جديد للجرد</h3>
              <button onClick={() => setIsAssetModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateAsset} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">اسم الأصل العيني *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: لاب توب ديل لاتيتيود 5420"
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">نوع الأصل *</label>
                <select
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={assetType}
                  onChange={(e) => setAssetType(e.target.value)}
                >
                  <option value="IT Hardware">أجهزة وتقنيات حاسوبية (IT Hardware)</option>
                  <option value="Office Furniture">أثاث وتجهيزات مكتبية (Furniture)</option>
                  <option value="Company Vehicle">مركبات وسيارات المصنع (Vehicle)</option>
                  <option value="Industrial Machine">معدات ومكابس صناعية (Machine)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">الرقم التسلسلي S/N</label>
                  <input
                    type="text"
                    placeholder="S/N..."
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm font-mono"
                    value={assetSerial}
                    onChange={(e) => setAssetSerial(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">الباركود الكودي Barcode</label>
                  <input
                    type="text"
                    placeholder="BAR-..."
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm font-mono"
                    value={assetBarcode}
                    onChange={(e) => setAssetBarcode(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">تفاصيل ومواصفات العهدة</label>
                <textarea
                  rows={3}
                  placeholder="الرامات، كارت الشاشة، الحالة عند التخزين..."
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={assetDetails}
                  onChange={(e) => setAssetDetails(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAssetModalOpen(false)}
                  className="border border-gray-200 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  حفظ الأصل بالمخازن
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Assign Asset to Employee */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">تخصيص وتسليم عهدة عينية</h3>
              <button onClick={() => setIsAssignModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAssignAsset} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">اختر الأصل الجاهز للتسليم *</label>
                <select
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={assignAssetId}
                  onChange={(e) => setAssignAssetId(e.target.value)}
                >
                  {assets.filter(a => a.status === 'available').length === 0 ? (
                    <option value="">لا توجد أصول متوفرة بالمستودع حالياً</option>
                  ) : (
                    assets.filter(a => a.status === 'available').map(a => (
                      <option key={a.id} value={a.id}>{a.name} ({a.type})</option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">الموظف المستلم *</label>
                <select
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={assignEmpId}
                  onChange={(e) => setAssignEmpId(e.target.value)}
                >
                  {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.employee_code})</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">تاريخ رد العهدة المتوقع (اختياري)</label>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={assignDueDate}
                  onChange={(e) => setAssignDueDate(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAssignModalOpen(false)}
                  className="border border-gray-200 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={assets.filter(a => a.status === 'available').length === 0}
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50 cursor-pointer"
                >
                  إتمام تسليم العهدة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Maintenance */}
      {isMaintenanceModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">إحالة أصل للصيانة والتدقيق</h3>
              <button onClick={() => setIsMaintenanceModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleLogMaintenance} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">وصف العطل الفني أو الصيانة الدورية *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="وصف طبيعة العطل وتفاصيل الشكوى الفنية للبدء في تشخيص المشكلة..."
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={maintDesc}
                  onChange={(e) => setMaintDesc(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">التكلفة المتوقعة ج.م</label>
                <input
                  type="number"
                  min={0}
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={maintCost}
                  onChange={(e) => setMaintCost(parseInt(e.target.value) || 0)}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsMaintenanceModalOpen(false)}
                  className="border border-gray-200 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-amber-600 hover:bg-amber-700 text-white rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  بدء فحص وصيانة العهدة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Simple local X icon component helper
function X(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}
