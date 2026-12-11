import { useEffect, useState } from 'react';
import { MessageSquareText, Star, BookOpen, Users, RefreshCw } from 'lucide-react';
import { feedbackApi } from '../services/api';
import StatCard from '../components/StatCard';
import { useToast } from '../context/ToastContext';

export default function AdminDashboardPage() {
  const toast = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [analyticsRes, feedbackRes] = await Promise.all([
        feedbackApi.getAnalytics(),
        feedbackApi.list({ limit: 5 }),
      ]);
      setAnalytics(analyticsRes?.data || analyticsRes);
      setRecent(feedbackRes?.data?.items || feedbackRes?.items || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">Overview of student feedback and platform metrics</p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Feedback"
          value={loading ? '—' : analytics?.totalFeedback ?? 0}
          subtitle="All submitted responses"
          icon={MessageSquareText}
          accent="indigo"
        />
        <StatCard
          title="Average Rating"
          value={loading ? '—' : `${Number(analytics?.averageRating ?? 0).toFixed(2)} / 5`}
          subtitle="Overall satisfaction"
          icon={Star}
          accent="amber"
        />
        <StatCard
          title="Subjects Covered"
          value={loading ? '—' : Object.keys(analytics?.bySubject || {}).length}
          subtitle="Unique courses & facilities"
          icon={BookOpen}
          accent="emerald"
        />
        <StatCard
          title="Faculty Reviewed"
          value={loading ? '—' : Object.keys(analytics?.byFaculty || {}).length}
          subtitle="Unique faculty members"
          icon={Users}
          accent="violet"
        />
      </div>

      {/* Recent Submissions */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Recent Feedback Submissions</h2>
        </div>
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading recent submissions...</div>
        ) : recent.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No feedback submissions found yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recent.map((item) => (
              <div key={item.feedbackId} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.subject} <span className="font-normal text-slate-500">• {item.faculty}</span>
                  </p>
                  <p className="text-sm text-slate-600 mt-0.5 line-clamp-2">{item.comments}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 text-xs font-semibold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {item.rating}/5
                  </span>
                  <span className="text-xs text-slate-400">
                    {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

