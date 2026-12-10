import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookCheck,
  BookOpen,
  Clock,
  Library,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { analyticsService } from '@/services/analytics/analyticsService';
import { bookService } from '@/services/books/bookService';
import type { AnalyticsOverview, Book } from '@/types';

const CHART_COLORS = ['#10B981', '#14DCC0', '#059669', '#0D9488', '#34D399', '#6EE7B7'];

export function AdminOverviewPage() {
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [lowStockBooks, setLowStockBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([analyticsService.getOverview(), bookService.listBooks({})]).then(([aRes, bRes]) => {
      setData(aRes.data);
      setLowStockBooks((bRes.data ?? []).filter((b) => b.available_copies <= 1).slice(0, 6));
      setLoading(false);
    });
  }, []);

  const stats = data
    ? [
        { label: 'Total Copies', value: data.totalBooks, icon: Library, color: 'text-[#14DCC0]' },
        { label: 'Available Books', value: data.availableBooks, icon: BookOpen, color: 'text-[#10B981]' },
        { label: 'Active Borrowed', value: data.borrowedBooks, icon: BookCheck, color: 'text-[#14DCC0]' },
        { label: 'Registered Students', value: data.registeredStudents, icon: Users, color: 'text-[#10B981]' },
        { label: 'Pending Requests', value: data.pendingRequests, icon: Clock, color: 'text-amber-300' },
        { label: 'Overdue Books', value: data.overdueBooks, icon: AlertTriangle, color: 'text-rose-400' },
      ]
    : [];

  return (
    <DashboardLayout
      mode="admin"
      title="Library Administration Overview"
      subtitle="Real-time inventory, borrowing operations, and student engagement metrics."
    >
      {/* 6 Admin KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
          : stats.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="glass-panel rounded-xl p-4 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[#94A39C]">{s.label}</span>
                    <Icon className={`w-4 h-4 ${s.color}`} />
                  </div>
                  <p className="text-2xl font-bold font-mono-tech">{s.value}</p>
                </div>
              );
            })}
      </div>

      {/* Inventory & Overdue Alerts */}
      {!loading && data && (lowStockBooks.length > 0 || data.overdueBooks > 0) && (
        <div className="glass-panel rounded-xl p-5 space-y-3 border border-amber-500/20">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-300" />
              Inventory & Circulation Alerts
            </h2>
            {data.overdueBooks > 0 && <Badge variant="rose">{data.overdueBooks} Overdue Loans</Badge>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {lowStockBooks.map((b) => (
              <div
                key={b.id}
                className="p-2.5 rounded-lg bg-[#050807] border border-white/[0.06] flex items-center justify-between gap-2"
              >
                <span className="truncate text-[#F5F7F6]">{b.title}</span>
                <Badge variant={b.available_copies === 0 ? 'rose' : 'amber'}>
                  {b.available_copies} left
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts */}
      {loading || !data ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Monthly Borrowing Trends */}
          <div className="glass-panel rounded-xl p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold">Monthly Borrowing Trends</h2>
              <p className="text-xs text-[#94A39C]">Borrows vs. returns over recent months</p>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.borrowingTrends}>
                  <defs>
                    <linearGradient id="adminBorrows" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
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
                  <Area type="monotone" dataKey="borrows" stroke="#10B981" fill="url(#adminBorrows)" strokeWidth={2} />
                  <Area type="monotone" dataKey="returns" stroke="#14DCC0" fill="transparent" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Popular Categories */}
          <div className="glass-panel rounded-xl p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold">Catalog Category Distribution</h2>
              <p className="text-xs text-[#94A39C]">Titles per academic discipline</p>
            </div>
            <div className="h-60 flex items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.categoryDistribution.slice(0, 6)}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={86}
                    paddingAngle={3}
                  >
                    {data.categoryDistribution.slice(0, 6).map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0E1714',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Most Borrowed Books */}
          <div className="glass-panel rounded-xl p-5 space-y-4 lg:col-span-2">
            <div>
              <h2 className="text-sm font-semibold">Most Popular Books</h2>
              <p className="text-xs text-[#94A39C]">Ranked by reader engagement & reviews</p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.popularBooks} layout="vertical" margin={{ left: 20 }}>
                  <XAxis type="number" stroke="#94A39C" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis
                    dataKey="title"
                    type="category"
                    stroke="#94A39C"
                    fontSize={11}
                    width={160}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0E1714',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="borrows" fill="#14DCC0" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
