import { useState } from 'react';
import { Star, Send, CheckCircle2 } from 'lucide-react';
import { feedbackApi } from '../services/api';
import { useToast } from '../context/ToastContext';

const SUBJECTS = [
  'Cloud Computing & DevOps',
  'Data Structures & Algorithms',
  'Database Management Systems',
  'Computer Networks',
  'Software Engineering',
  'Campus Facilities & Labs',
];

const FACULTY_LIST = [
  'Dr. Ananya Sharma',
  'Prof. Rajesh Verma',
  'Dr. Priya Nair',
  'Prof. Vikram Patel',
  'Dr. Meera Iyer',
  'Campus Administration',
];

export default function FeedbackFormPage() {
  const toast = useToast();
  const [form, setForm] = useState({
    subject: '',
    faculty: '',
    rating: 0,
    comments: '',
    studentId: '',
  });
  const [hoverRating, setHoverRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState(null);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const nextErrors = {};
    if (!form.subject.trim()) nextErrors.subject = 'Please select a subject or category.';
    if (!form.faculty.trim()) nextErrors.faculty = 'Please select a faculty member.';
    if (form.rating < 1 || form.rating > 5) nextErrors.rating = 'Please select a rating from 1 to 5.';
    if (!form.comments.trim() || form.comments.trim().length < 10) {
      nextErrors.comments = 'Please enter at least 10 characters of feedback.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        subject: form.subject.trim(),
        faculty: form.faculty.trim(),
        rating: form.rating,
        comments: form.comments.trim(),
        ...(form.studentId.trim() ? { studentId: form.studentId.trim() } : {}),
      };
      const res = await feedbackApi.create(payload);
      setSubmittedId(res?.data?.feedbackId || 'submitted');
      toast.success('Thank you! Your feedback has been submitted.');
      setForm({ subject: '', faculty: '', rating: 0, comments: '', studentId: '' });
      setErrors({});
    } catch (err) {
      toast.error(err.message || 'Failed to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xs">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-slate-900">Feedback Submitted!</h2>
          <p className="mt-2 text-sm text-slate-600">
            Your response has been recorded. Reference ID:{' '}
            <span className="font-mono text-slate-800">{submittedId}</span>
          </p>
          <button
            onClick={() => setSubmittedId(null)}
            className="mt-6 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition"
          >
            Submit Another Response
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 sm:py-14">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">Student Feedback Form</h1>
        <p className="mt-1 text-sm text-slate-600">
          Share your honest experience. No login required.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Subject / Facility <span className="text-rose-500">*</span>
              </label>
              <select
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Select subject...</option>
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {errors.subject && <p className="mt-1 text-xs text-rose-600">{errors.subject}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Faculty Member <span className="text-rose-500">*</span>
              </label>
              <select
                value={form.faculty}
                onChange={(e) => setForm({ ...form, faculty: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Select faculty...</option>
                {FACULTY_LIST.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              {errors.faculty && <p className="mt-1 text-xs text-rose-600">{errors.faculty}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Rating <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= (hoverRating || form.rating);
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setForm({ ...form, rating: star })}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 focus:outline-none"
                    aria-label={`Rate ${star} out of 5`}
                  >
                    <Star
                      className={`w-8 h-8 transition ${
                        active ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  </button>
                );
              })}
              <span className="ml-2 text-sm text-slate-600">
                {form.rating ? `${form.rating} / 5` : 'Select rating'}
              </span>
            </div>
            {errors.rating && <p className="mt-1 text-xs text-rose-600">{errors.rating}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Comments <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              value={form.comments}
              onChange={(e) => setForm({ ...form, comments: e.target.value })}
              placeholder="Share what went well and what could be improved..."
              maxLength={1000}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="mt-1 flex justify-between text-xs text-slate-400">
              <span>{errors.comments ? <span className="text-rose-600">{errors.comments}</span> : 'Minimum 10 characters'}</span>
              <span>{form.comments.length}/1000</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Student ID <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
              placeholder="Leave blank to remain anonymous"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 disabled:opacity-60 transition"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Submitting...' : 'Submit Feedback'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

