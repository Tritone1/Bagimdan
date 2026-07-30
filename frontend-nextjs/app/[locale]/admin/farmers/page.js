'use client';
import { useState, useEffect, useCallback } from 'react';
import { useLocale } from 'next-intl';
import { admin as adminApi } from '../../../../lib/api';
import { useAuth } from '../../../../context/AuthContext';
import { CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const copy = {
  en: { verifiedToast: 'Seller verified!', revokedToast: 'Verification revoked', failed: 'Action failed', title: 'Seller Management', all: 'All', pendingVerification: 'Pending Verification', verified: 'Verified', farm: 'Farm', seller: 'Seller', location: 'Location', status: 'Status', action: 'Action', pending: 'Pending', verify: 'Verify', revoke: 'Revoke', empty: 'No sellers found' },
  az: { verifiedToast: 'Satıcı təsdiqləndi!', revokedToast: 'Təsdiq ləğv edildi', failed: 'Əməliyyat alınmadı', title: 'Satıcıların idarə edilməsi', all: 'Hamısı', pendingVerification: 'Təsdiq gözləyir', verified: 'Təsdiqlənib', farm: 'Təsərrüfat', seller: 'Satıcı', location: 'Yer', status: 'Status', action: 'Əməliyyat', pending: 'Gözləyir', verify: 'Təsdiqlə', revoke: 'Ləğv et', empty: 'Satıcı tapılmadı' },
  ru: { verifiedToast: 'Продавец подтверждён!', revokedToast: 'Подтверждение отозвано', failed: 'Не удалось выполнить действие', title: 'Управление продавцами', all: 'Все', pendingVerification: 'Ожидают проверки', verified: 'Подтверждены', farm: 'Хозяйство', seller: 'Продавец', location: 'Регион', status: 'Статус', action: 'Действие', pending: 'Ожидает', verify: 'Подтвердить', revoke: 'Отозвать', empty: 'Продавцы не найдены' },
};

export default function AdminFarmersPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const { user } = useAuth();
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  const load = useCallback(() => {
    const params = {};
    if (filter === 'verified') params.verified = 'true';
    if (filter === 'pending') params.verified = 'false';
    adminApi.farmers(params)
      .then(r => setFarmers(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => {
    if (user?.role === 'admin') load();
  }, [user, load]);

  const handleVerify = async (userId, verify) => {
    try {
      await adminApi.verifyFarmer(userId, verify);
      toast.success(verify ? text.verifiedToast : text.revokedToast);
      load();
    } catch {
      toast.error(text.failed);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold mb-6">{text.title}</h1>

      <div className="flex gap-2 mb-6">
        {[['', text.all], ['pending', text.pendingVerification], ['verified', text.verified]].map(([val, label]) => (
          <button key={val} onClick={() => setFilter(val)} className={`px-3 py-1.5 rounded-full text-sm ${filter === val ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="card h-16 animate-pulse" />)}</div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">{text.farm}</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">{text.seller}</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">{text.location}</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">{text.status}</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">{text.action}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {farmers.map(f => (
                <tr key={f.user_id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{f.farm_name || '—'}</td>
                  <td className="px-4 py-3">
                    <p>{f.full_name}</p>
                    <p className="text-xs text-gray-400">{f.email}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{f.farm_location || '—'}</td>
                  <td className="px-4 py-3">
                    {f.is_verified ? (
                      <span className="flex items-center gap-1 text-green-600 text-xs font-medium"><CheckCircle2 className="w-3.5 h-3.5" /> {text.verified}</span>
                    ) : (
                      <span className="text-orange-500 text-xs font-medium">{text.pending}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {!f.is_verified ? (
                      <button onClick={() => handleVerify(f.user_id, true)} className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {text.verify}
                      </button>
                    ) : (
                      <button onClick={() => handleVerify(f.user_id, false)} className="text-xs text-red-500 hover:text-red-600 font-medium flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> {text.revoke}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {farmers.length === 0 && <p className="text-center py-8 text-gray-400 text-sm">{text.empty}</p>}
        </div>
      )}
    </div>
  );
}
