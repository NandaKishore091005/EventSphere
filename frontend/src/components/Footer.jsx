import { Link } from 'react-router-dom'
import { Sparkles } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-sky-500 text-white">
                <Sparkles className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                Event<span className="text-brand-600">Sphere</span>
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-500">
              Smart college event discovery powered by TF-IDF vectorization and cosine similarity.
              Find hackathons, workshops, tech fests, cultural nights, and sports tournaments tailored to your interests.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link to="/events" className="hover:text-brand-600">Explore Events</Link></li>
              <li><Link to="/recommendations" className="hover:text-brand-600">AI Recommendations</Link></li>
              <li><Link to="/events?category=hackathon" className="hover:text-brand-600">Hackathons</Link></li>
              <li><Link to="/events?category=technical-workshop" className="hover:text-brand-600">Workshops</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Accounts</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link to="/login" className="hover:text-brand-600">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-brand-600">Create Student Account</Link></li>
              <li><Link to="/register?role=organizer" className="hover:text-brand-600">Host an Event</Link></li>
              <li><Link to="/forgot-password" className="hover:text-brand-600">Reset Password</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} EventSphere — Smart College Event Discovery & Recommendation Platform.</p>
          <p>Built with React, Django REST Framework, MySQL & Scikit-learn.</p>
        </div>
      </div>
    </footer>
  )
}
