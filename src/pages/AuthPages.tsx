import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';

export function LoginPage() {
  const { login, notify } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Sign In — SOLÉRA';
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      notify(`Welcome back, ${user.full_name.split(' ')[0]}.`, 'success');
      navigate(user.role === 'admin' ? '/admin' : '/account');
    } catch (err: any) {
      setError(err?.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-5 py-16 md:py-24">
      <div className="bg-[#FAF5F0] border border-[#DFCFC1] p-8">
        <p className="text-xs tracking-[0.16em] uppercase text-[#85701C] mb-2">
          Customer Portal
        </p>
        <h1 className="font-serif text-4xl text-[#5C1D2E] mb-6">Sign In</h1>

        {error && (
          <p className="mb-4 p-3 bg-[#F6E4E1] border border-[#E0B8B2] text-xs text-[#752F26]">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-[#7F6759] mb-1">Email Address</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm focus:border-[#5C1D2E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#7F6759] mb-1">Password</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm focus:border-[#5C1D2E] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#5C1D2E] text-[#F4ECE4] text-xs font-medium uppercase tracking-[0.12em] hover:bg-[#3E121F] cursor-pointer"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#DFCFC1] flex flex-col gap-2 text-xs text-[#7F6759]">
          <Link to="/forgot-password" className="hover:text-[#5C1D2E] underline underline-offset-4">
            Forgot your password?
          </Link>
          <p>
            New to SOLÉRA?{' '}
            <Link to="/signup" className="text-[#5C1D2E] underline underline-offset-4">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function SignupPage() {
  const { signup, notify } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Create Account — SOLÉRA';
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await signup(form);
      notify(`Welcome to SOLÉRA, ${user.full_name.split(' ')[0]}.`, 'success');
      navigate('/account');
    } catch (err: any) {
      setError(err?.message || 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-5 py-16 md:py-24">
      <div className="bg-[#FAF5F0] border border-[#DFCFC1] p-8">
        <p className="text-xs tracking-[0.16em] uppercase text-[#85701C] mb-2">
          Join the Studio
        </p>
        <h1 className="font-serif text-4xl text-[#5C1D2E] mb-6">Create Account</h1>

        {error && (
          <p className="mb-4 p-3 bg-[#F6E4E1] border border-[#E0B8B2] text-xs text-[#752F26]">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-[#7F6759] mb-1">Full Name</label>
            <input
              required
              type="text"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm focus:border-[#5C1D2E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#7F6759] mb-1">Email Address</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm focus:border-[#5C1D2E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#7F6759] mb-1">Phone (Optional)</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm focus:border-[#5C1D2E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#7F6759] mb-1">Password (min. 8 characters)</label>
            <input
              required
              minLength={8}
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm focus:border-[#5C1D2E] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#5C1D2E] text-[#F4ECE4] text-xs font-medium uppercase tracking-[0.12em] hover:bg-[#3E121F] cursor-pointer"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 pt-5 border-t border-[#DFCFC1] text-xs text-[#7F6759]">
          Already have an account?{' '}
          <Link to="/login" className="text-[#5C1D2E] underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Reset Password — SOLÉRA';
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage(res.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-5 py-16 md:py-24">
      <div className="bg-[#FAF5F0] border border-[#DFCFC1] p-8">
        <h1 className="font-serif text-4xl text-[#5C1D2E] mb-3">Reset Password</h1>
        <p className="text-sm text-[#7F6759] mb-6">
          Enter your email address and we will prepare password recovery instructions.
        </p>
        {message ? (
          <p className="p-4 bg-[#FBF5DA] border border-[#DFCFC1] text-sm text-[#5C1D2E]">
            {message}
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm focus:border-[#5C1D2E] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-[#5C1D2E] text-[#F4ECE4] text-xs font-medium uppercase tracking-[0.12em] cursor-pointer"
            >
              {submitting ? 'Preparing...' : 'Request Reset Link'}
            </button>
          </form>
        )}
        <Link to="/login" className="mt-6 inline-block text-xs text-[#7F6759] underline underline-offset-4">
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
