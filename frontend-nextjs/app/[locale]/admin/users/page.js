'use client';
import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { admin as adminApi } from '../../../../lib/api';
import { useAuth } from '../../../../context/AuthContext';
import toast from 'react-hot-toast';
import { dateLocale } from '../../../../lib/localization';

const copy = {
  en: { updated: 'User status updated', failed: 'Failed to update user', title: 'User Management', placeholder: 'Search by name or email...', search: 'Search', user: 'User', role: 'Role', joined: 'Joined', status: 'Status', action: 'Action', active: 'Active', suspended: 'Suspended', suspend: 'Suspend', activate: 'Activate', empty: 'No users found', roles: { admin: 'Admin', farmer: 'Seller', buyer: 'Buyer' } },
  az: { updated: 'İstifadəçi statusu yeniləndi', failed: 'İstifadəçini yeniləmək mümkün olmadı', title: 'İstifadəçilərin idarə edilməsi', placeholder: 'Ad və ya e-poçt üzrə axtar...', search: 'Axtar', user: 'İstifadəçi', role: 'Rol', joined: 'Qoşulub', status: 'Status', action: 'Əməliyyat', active: 'Aktiv', suspended: 'Dayandırılıb', suspend: 'Dayandır', activate: 'Aktivləşdir', empty: 'İstifadəçi tapılmadı', roles: { admin: 'Admin', farmer: 'Satıcı', buyer: 'Alıcı' } },
  ru: { updated: 'Статус пользователя обновлён', failed: 'Не удалось обновить пользователя', title: 'Управление пользователями', placeholder: 'Поиск по имени или почте...', search: 'Поиск', user: 'Пользователь', role: 'Роль', joined: 'Регистрация', status: 'Статус', action: 'Действие', active: 'Активен', suspended: 'Приостановлен', suspend: 'Приостановить', activate: 'Активировать', empty: 'Пользователи не найдены', roles: { admin: 'Администратор', farmer: 'Продавец', buyer: 'Покупатель' } },
};

export default function AdminUsersPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = (q) => {
    adminApi.users({ search: q || undefined })
      .then(r => setUsers(r.data.users))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { if (user?.role === 'admin') load(); }, [user]);

  const handleToggle = async (userId) => {
    try {
      await adminApi.toggleUser(userId);
      toast.success(text.updated);
      load(search);
    } catch {
      toast.error(text.failed);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold mb-6">{text.title}</h1>

      <form onSubmit={e => { e.preventDefault(); load(search); }} className="flex gap-2 mb-6 max-w-sm">
        <input value={search} onChange={e => setSearch(e.target.value)} className="input flex-1" placeholder={text.placeholder} />
        <button type="submit" className="btn-primary">{text.search}</button>
      </form>

      {loading ? (
        <div className="space-y-2">{[1,2,3,4].map(i => <div key={i} className="card h-12 animate-pulse" />)}</div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">{text.user}</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">{text.role}</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">{text.joined}</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">{text.status}</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">{text.action}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-medium">{u.full_name}</p>
                    <p className="text-xs text-gray-400">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : u.role === 'farmer' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                      {text.roles[u.role] || u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{new Date(u.created_at).toLocaleDateString(dateLocale(locale))}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium ${u.is_active ? 'text-green-600' : 'text-red-500'}`}>{u.is_active ? text.active : text.suspended}</span>
                  </td>
                  <td className="px-4 py-3">
                    {u.role !== 'admin' && (
                      <button onClick={() => handleToggle(u.id)} className={`text-xs font-medium ${u.is_active ? 'text-red-500 hover:text-red-600' : 'text-green-600 hover:text-green-700'}`}>
                        {u.is_active ? text.suspend : text.activate}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && <p className="text-center py-8 text-gray-400 text-sm">{text.empty}</p>}
        </div>
      )}
    </div>
  );
}
