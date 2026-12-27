import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bike,
  ChefHat,
  Clock,
  LineChart,
  MapPin,
  Radio,
  ShieldCheck,
  ShoppingBag,
  Pizza,
  Zap,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { useAuth } from '../contexts/AuthContext';
import { homeForRole } from '../App';

const FEATURES = [
  {
    icon: <Radio className="h-5 w-5" />,
    title: 'Real-time dispatch',
    description:
      'Orders flow to the right rider in seconds. Live assignment, auto-escalation and countdown offers keep every kitchen moving.',
  },
  {
    icon: <MapPin className="h-5 w-5" />,
    title: 'Live order tracking',
    description:
      'Customers watch their rider move on a live map, with status milestones streamed straight from the dispatch engine.',
  },
  {
    icon: <LineChart className="h-5 w-5" />,
    title: 'Intelligent operations',
    description:
      'One control room for total orders, active deliveries, available riders and delay insights — all updating live.',
  },
];

const ROLES = [
  {
    icon: <ShoppingBag className="h-5 w-5" />,
    title: 'Customers',
    points: ['Place orders in seconds', 'Live rider map & timeline', 'ETA and support assistant'],
  },
  {
    icon: <ChefHat className="h-5 w-5" />,
    title: 'Restaurants',
    points: ['Incoming order board', 'One-tap accept & READY', 'Active vs completed queues'],
  },
  {
    icon: <Bike className="h-5 w-5" />,
    title: 'Riders',
    points: ['Go online in one tap', 'Offers with countdown timers', 'Guided active delivery'],
  },
];

export function LandingPage() {
  const { isAuthenticated, role } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Pizza className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">Tomato Live</span>
          </div>
          <nav className="flex items-center gap-2 sm:gap-3">
            {isAuthenticated ? (
              <Button asChild>
                <Link to={homeForRole(role)}>
                  Go to dashboard <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link to="/auth/login">Login</Link>
                </Button>
                <Button asChild>
                  <Link to="/auth/register">Get Started</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[820px] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
          />
          <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-20 text-center sm:px-6 sm:pt-28">
            <span className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-primary/20 bg-accent px-4 py-1.5 text-xs font-semibold text-accent-foreground">
              <Zap className="h-3.5 w-3.5" />
              Real-time food delivery operations
            </span>
            <h1 className="animate-fade-up mx-auto mt-6 max-w-3xl font-display text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl" style={{ animationDelay: '60ms' }}>
              Every order. Every rider.{' '}
              <span className="text-primary">Live.</span>
            </h1>
            <p className="animate-fade-up mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg" style={{ animationDelay: '120ms' }}>
              Tomato Live is the dispatch engine behind great delivery: real-time rider
              assignment, live order tracking on the map, and intelligent delivery operations
              for your whole fleet.
            </p>
            <div className="animate-fade-up mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row" style={{ animationDelay: '180ms' }}>
              <Button size="lg" className="h-12 px-8 text-base shadow-cardHover transition-transform hover:-translate-y-0.5" asChild>
                <Link to="/auth/register">Get Started</Link>
              </Button>
              <Button size="lg" variant="outline" className="h-12 px-8 text-base" asChild>
                <Link to="/auth/login">Login</Link>
              </Button>
            </div>

            {/* Live dispatch mock strip */}
            <div className="animate-fade-up relative mx-auto mt-16 max-w-4xl" style={{ animationDelay: '240ms' }}>
              <div className="rounded-2xl border border-border bg-card p-4 shadow-card sm:p-6">
                <div className="flex items-center justify-between border-b border-border pb-3 text-left">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    </span>
                    <span className="text-sm font-semibold">Dispatch console</span>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">LIVE</span>
                </div>
                <div className="grid gap-3 pt-4 text-left sm:grid-cols-3">
                  {[
                    { icon: <ChefHat className="h-4 w-4 text-amber-600" />, label: 'Kitchen', value: 'Order #481 — PREPARING' },
                    { icon: <Bike className="h-4 w-4 text-primary" />, label: 'Rider', value: '2 min away · EN ROUTE' },
                    { icon: <MapPin className="h-4 w-4 text-emerald-600" />, label: 'Tracking', value: 'Live on map · ETA 12 min' },
                  ].map((item) => (
                    <div key={item.label} className="flex items-start gap-3 rounded-xl bg-muted/60 p-3">
                      <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-card shadow-sm">{item.icon}</span>
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
                        <p className="text-sm font-semibold">{item.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="grid gap-6 sm:grid-cols-3">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-2xl border border-border bg-card p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-cardHover"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  {feature.icon}
                </span>
                <h3 className="mt-4 font-display text-lg font-bold">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Roles */}
        <section className="border-y border-border bg-card/60">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="mx-auto max-w-xl text-center">
              <h2 className="font-display text-3xl font-bold tracking-tight">Built for the whole delivery loop</h2>
              <p className="mt-3 text-muted-foreground">
                Three role-aware consoles, one live source of truth — from the moment an order is
                placed to the knock on the door.
              </p>
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-3">
              {ROLES.map((roleCard) => (
                <div key={roleCard.title} className="rounded-2xl border border-border bg-card p-6 shadow-card">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      {roleCard.icon}
                    </span>
                    <h3 className="font-display text-lg font-bold">{roleCard.title}</h3>
                  </div>
                  <ul className="mt-4 space-y-2.5">
                    {roleCard.points.map((point) => (
                      <li key={point} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Ready to go live?</h2>
          <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
            Connect Tomato Live to your delivery operation and watch every order move in real time.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button size="lg" className="h-12 px-8 text-base" asChild>
              <Link to="/auth/register">Get Started</Link>
            </Button>
            <Button size="lg" variant="outline" className="h-12 px-8 text-base" asChild>
              <Link to="/auth/login">Login</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Pizza className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">Tomato Live</span>
          </div>
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" /> Real-time dispatch
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" /> JWT secured
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
