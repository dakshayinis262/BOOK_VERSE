import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, AreaChart, Area } from 'recharts';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { BOOK_CATEGORIES } from '@/data/seedBooks';
import { analyticsService } from '@/services/analytics/analyticsService';
import type { AnalyticsOverview } from '@/types';

export function AdminAnalyticsPage() {
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    analyticsService.getOverview(categoryFilter).then((res) => {
      setData(res.data);
      setLoading(false);
    });
  }, [categoryFilter]);

  const handleExport = () => {
    if (!data) return;
    const rows = [
      ['Metric', 'Value'],
      ['Total Copies', data.totalBooks],
      ['Available Copies', data.availableBooks],
      ['Active Borrowed', data.borrowedBooks],
      ['Return Rate (%)', data.returnRate],
      ['Inventory Utilization (%)', data.utilizationRate],
      ['Overdue Books', data.overdueBooks],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookverse-analytics-${categoryFilter.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout
      mode="admin"
      title="Library Analytics"
      subtitle="Inventory utilization, return rates, subject demand, and circulation velocity."
    >
      <div className="glass-panel rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter analytics by category"
          className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
        >
          <option value="All">All Categories</option>
          {BOOK_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <Button variant="secondary" size="sm" onClick={handleExport} disabled={!data}>
          <Download className="w-4 h-4" />
          Export Report CSV
        </Button>
      </div>

      {loading || !data ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-panel rounded-xl p-4">
              <p className="text-xs text-[#94A39C]">Inventory Utilization</p>
              <p className="text-2xl font-bold font-mono-tech text-[#14DCC0] mt-1">{data.utilizationRate}%</p>
            </div>
            <div className="glass-panel rounded-xl p-4">
              <p className="text-xs text-[#94A39C]">Return Rate</p>
              <p className="text-2xl font-bold font-mono-tech text-[#10B981] mt-1">{data.returnRate}%</p>
            </div>
            <div className="glass-panel rounded-xl p-4">
              <p className="text-xs text-[#94A39C]">Active Borrowed</p>
              <p className="text-2xl font-bold font-mono-tech mt-1">{data.borrowedBooks}</p>
            </div>
            <div className="glass-panel rounded-xl p-4">
              <p className="text-xs text-[#94A39C]">Overdue Loans</p>
              <p className="text-2xl font-bold font-mono-tech text-rose-400 mt-1">{data.overdueBooks}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-panel rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-semibold">Most Popular Subjects</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.popularSubjects}>
                    <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis dataKey="subject" stroke="#94A39C" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94A39C" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0E1714',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="demand" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-panel rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-semibold">Borrowing vs. Return Velocity</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.borrowingTrends}>
                    <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis dataKey="month" stroke="#94A39C" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94A39C" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0E1714',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Area type="monotone" dataKey="borrows" stroke="#14DCC0" fill="#14DCC0" fillOpacity={0.18} />
                    <Area type="monotone" dataKey="returns" stroke="#10B981" fill="#10B981" fillOpacity={0.15} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-panel rounded-xl p-5 space-y-4 lg:col-span-2">
              <h2 className="text-sm font-semibold">Category Inventory Breakdown</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.categoryDistribution}>
                    <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis dataKey="category" stroke="#94A39C" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94A39C" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0E1714',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" fill="#14DCC0" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
