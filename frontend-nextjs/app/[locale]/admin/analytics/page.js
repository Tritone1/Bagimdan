'use client';
import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { analytics as analyticsApi } from '../../../../lib/api';
import { useAuth } from '../../../../context/AuthContext';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';

const COLORS = ['#22c55e', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6'];

export default function AdminAnalyticsPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    analyticsApi.dashboard()
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="h-8 w-40 bg-gray-100 rounded animate-pulse mb-6" />
      <div className="grid md:grid-cols-2 gap-6">
        {[1,2,3,4].map(i => <div key={i} className="card h-64 animate-pulse" />)}
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold mb-6">Analytics Dashboard</h1>

      {/* Overview */}
      {data?.overview && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Revenue', value: `₼${parseFloat(data.overview.total_revenue || 0).toFixed(2)}` },
            { label: 'Total Orders', value: data.overview.total_orders },
            { label: 'Active Users', value: data.overview.total_users },
            { label: 'Avg Order', value: `₼${parseFloat(data.overview.avg_order_value || 0).toFixed(2)}` },
          ].map(({ label, value }) => (
            <div key={label} className="card p-4 text-center">
              <p className="text-xl font-bold">{value}</p>
              <p className="text-xs text-gray-500 mt-1">{label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Order trend */}
        {data?.orderTrend?.length > 0 && (
          <div className="card p-5">
            <h2 className="font-semibold mb-4">Orders (Last 30 Days)</h2>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={data.orderTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="order_count" stroke="#22c55e" strokeWidth={2} dot={false} name="Orders" />
                <Line type="monotone" dataKey="revenue" stroke="#f59e0b" strokeWidth={2} dot={false} name="Revenue (₼)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Category breakdown */}
        {data?.categoryStats?.length > 0 && (
          <div className="card p-5">
            <h2 className="font-semibold mb-4">Sales by Category</h2>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={data.categoryStats} dataKey="total_revenue" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {data.categoryStats.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(val) => `₼${parseFloat(val).toFixed(2)}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Top farmers */}
        {data?.topFarmers?.length > 0 && (
          <div className="card p-5">
            <h2 className="font-semibold mb-4">Top Farmers</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.topFarmers.slice(0, 8)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={v => `₼${v}`} />
                <YAxis type="category" dataKey="farm_name" width={100} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => `₼${parseFloat(val).toFixed(2)}`} />
                <Bar dataKey="total_revenue" fill="#22c55e" radius={[0, 4, 4, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Top products */}
        {data?.topProducts?.length > 0 && (
          <div className="card p-5">
            <h2 className="font-semibold mb-4">Top Products by Sales</h2>
            <div className="space-y-2">
              {data.topProducts.slice(0, 8).map((p, i) => (
                <div key={p.id} className="flex items-center gap-3 text-sm">
                  <span className="text-gray-400 text-xs w-5">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="truncate font-medium">{p.name}</p>
                    <div className="h-1.5 bg-gray-100 rounded-full mt-1">
                      <div className="h-full bg-primary-500 rounded-full" style={{ width: `${(p.units_sold / data.topProducts[0].units_sold) * 100}%` }} />
                    </div>
                  </div>
                  <span className="text-gray-500 text-xs">{p.units_sold} sold</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
