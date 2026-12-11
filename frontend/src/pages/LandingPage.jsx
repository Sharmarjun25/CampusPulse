import { Link } from 'react-router-dom';
import { MessageSquarePlus, BarChart3, ShieldCheck, Zap, ArrowRight } from 'lucide-react';

const features = [
  {
    icon: MessageSquarePlus,
    title: 'Anonymous Student Feedback',
    description:
      'Submit honest feedback on subjects, faculty, and campus facilities in seconds without mandatory sign-up.',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Analytics',
    description:
      'Administrators gain instant visibility into subject-wise ratings, faculty performance, and rating distributions.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Role-Based Access',
    description:
      'Protected by Amazon Cognito User Pools with strict Admin group authorization on every management endpoint.',
  },
  {
    icon: Zap,
    title: 'Serverless & Canary-Ready',
    description:
      'Built on AWS Lambda, API Gateway, DynamoDB, and CodeDeploy Canary releases with automatic CloudWatch rollback.',
  },
];

export default function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-b from-indigo-50/70 via-white to-slate-50 py-16 sm:py-24 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700 mb-6">
            Serverless Student Feedback &amp; Analytics
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Make Every Campus Voice Count with <span className="text-indigo-600">CampusPulse</span>
          </h1>
          <p className="mt-5 text-lg text-slate-600 max-w-2xl mx-auto">
            A modern, serverless platform for students to share constructive feedback on courses,
            faculty, and facilities—and for administrators to turn insights into action.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/feedback"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 shadow-sm transition"
            >
              <span>Submit Feedback</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/admin/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-slate-700 font-semibold border border-slate-300 hover:bg-slate-50 transition"
            >
              <span>Admin Portal</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-14 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md transition"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

