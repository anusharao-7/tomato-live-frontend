import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pizza, ArrowLeft } from 'lucide-react';

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-background">
      {/* Brand panel */}
      <div className="relative hidden w-[42%] flex-col justify-between overflow-hidden bg-primary p-10 text-primary-foreground lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-black/10 blur-2xl"
        />
        <Link to="/" className="relative flex items-center gap-2 font-display text-xl font-bold">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
            <Pizza className="h-5 w-5" />
          </span>
          Tomato Live
        </Link>
        <div className="relative">
          <h2 className="font-display text-4xl font-extrabold leading-tight tracking-tight">
            Every order. Every rider. Live.
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/85">
            Real-time dispatch, live rider tracking and intelligent delivery operations — all in
            one console.
          </p>
        </div>
        <p className="relative text-xs text-white/70">© 2026 Tomato Live</p>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Back to home
          </Link>
          <div className="animate-fade-up">
            <div className="mb-8 flex items-center gap-2 lg:hidden">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Pizza className="h-5 w-5" />
              </span>
              <span className="font-display text-lg font-bold">Tomato Live</span>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-6 text-center text-sm">{footer}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
