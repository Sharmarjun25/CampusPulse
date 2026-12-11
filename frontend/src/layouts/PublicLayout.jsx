import { Link, Outlet, useLocation } from 'react-router-dom';
import { GraduationCap, MessageSquarePlus, ShieldCheck } from 'lucide-react';

export default function PublicLayout() {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold text-slate-900 tracking-tight">CampusPulse</span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/feedback"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                pathname === '/feedback'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>Submit Feedback</span>
            </Link>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-slate-900 text-white hover:bg-slate-800 transition"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>CampusPulse — Serverless Student Feedback &amp; Analytics Platform</p>
          <p>Powered by AWS Lambda, API Gateway, DynamoDB &amp; Cognito</p>
        </div>
      </footer>
    </div>
  );
}

