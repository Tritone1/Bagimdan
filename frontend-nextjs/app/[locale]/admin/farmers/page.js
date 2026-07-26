'use client';
import { useState, useEffect, useCallback } from 'react';
import { useLocale } from 'next-intl';
import { admin as adminApi } from '../../../../lib/api';
import { useAuth } from '../../../../context/AuthContext';
import { CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminFarmersPage() {
  const locale = useLocale();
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
      toast.success(verify ? 'Farmer verified!' : 'Verification revoked');
      load();
    } catch {
      toast.error('Action failed');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold mb-6">Farmer Management</h1>

      <div className="flex gap-2 mb-6">
        {[['', 'All'], ['pending', 'Pending Verification'], ['verified', 'Verified']].map(([val, label]) => (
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
                <th className="text-left px-4 py-3 font-medium text-gray-600">Farm</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Farmer</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Location</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Action</th>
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
                      <span className="flex items-center gap-1 text-green-600 text-xs font-medium"><CheckCircle2 className="w-3.5 h-3.5" /> Verified</span>
                    ) : (
                      <span className="text-orange-500 text-xs font-medium">Pending</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {!f.is_verified ? (
                      <button onClick={() => handleVerify(f.user_id, true)} className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                      </button>
                    ) : (
                      <button onClick={() => handleVerify(f.user_id, false)} className="text-xs text-red-500 hover:text-red-600 font-medium flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {farmers.length === 0 && <p className="text-center py-8 text-gray-400 text-sm">No farmers found</p>}
        </div>
      )}
    </div>
  );
}
