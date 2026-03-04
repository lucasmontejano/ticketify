'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useRef, useEffect, useCallback } from 'react';
import Button from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { api, type Event } from '@/lib/api-client';

function SearchBar() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Event[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const search = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setResults([]);
      setIsOpen(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api.events.list({ search: q });
      setResults(data.events?.slice(0, 5) ?? []);
      setIsOpen(true);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleChange = (value: string) => {
    setQuery(value);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => search(value), 350);
  };

  const handleSelect = (eventId: string) => {
    setQuery('');
    setResults([]);
    setIsOpen(false);
    router.push(`/events/${eventId}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setIsOpen(false);
      router.push(`/events?search=${encodeURIComponent(query.trim())}`);
      setQuery('');
    }
  };

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div ref={wrapperRef} className="relative">
      <form onSubmit={handleSubmit}>
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={e => handleChange(e.target.value)}
            onFocus={() => results.length > 0 && setIsOpen(true)}
            placeholder="Buscar eventos..."
            className="w-48 lg:w-64 pl-9 pr-3 py-1.5 text-sm bg-gray-800/60 border border-gray-700/50 rounded-full text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-transparent transition-all duration-200"
          />
          {loading && (
            <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          )}
        </div>
      </form>

      {/* Dropdown */}
      {isOpen && results.length > 0 && (
        <div className="absolute top-full mt-2 w-80 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50">
          {results.map((event) => (
            <button
              key={event.id}
              onClick={() => handleSelect(event.id)}
              className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors flex items-center gap-3 border-b border-gray-100 dark:border-gray-700/50 last:border-b-0"
            >
              {event.image_url ? (
                <img src={event.image_url} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
              ) : (
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{event.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {event.city} &middot; {new Date(event.event_date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                </p>
              </div>
              <span className="text-xs font-semibold text-violet-600 dark:text-violet-400 shrink-0">
                {event.price > 0 ? event.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'Grátis'}
              </span>
            </button>
          ))}
          <button
            onClick={() => { setIsOpen(false); router.push(`/events?search=${encodeURIComponent(query)}`); setQuery(''); }}
            className="w-full text-center text-sm text-violet-600 dark:text-violet-400 hover:bg-gray-50 dark:hover:bg-gray-700/50 py-2.5 font-medium transition-colors"
          >
            Ver todos os resultados
          </button>
        </div>
      )}

      {isOpen && query.trim().length >= 2 && results.length === 0 && !loading && (
        <div className="absolute top-full mt-2 w-80 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 p-4 z-50 text-center">
          <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum evento encontrado</p>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const router = useRouter();
  const { user, logout, isLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  const navLinkClass = "text-sm font-medium text-gray-300 hover:text-white hover:bg-gray-800/60 rounded-full px-3 py-1.5 transition-all duration-200";

  return (
    <nav className="bg-gray-900/95 backdrop-blur-md shadow-sm border-b border-gray-800/50 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2 shrink-0">
            <span className="text-2xl font-bold text-violet-600">🎫</span>
            <span className="text-2xl font-bold text-white">Ticketify</span>
          </Link>

          {/* Desktop: Navigation */}
          <div className="hidden md:flex items-center space-x-6 flex-1 justify-center">
            <Link href="/events" className={navLinkClass}>Eventos</Link>

            {(user?.role === 'ORGANIZER' || user?.role === 'ADMIN') && (
              <>
                <Link href="/dashboard" className={navLinkClass}>Meus Eventos</Link>
                <Link href="/events?create=true" className={navLinkClass}>Criar Evento</Link>
              </>
            )}

            {user?.role === 'ADMIN' && (
              <Link href="/admin" className={navLinkClass}>Admin</Link>
            )}

            {user?.role === 'BUYER' && (
              <Link href="/become-organizer" className={navLinkClass}>Ser Organizador</Link>
            )}

            {user && (
              <Link href="/orders" className={navLinkClass}>Meus Ingressos</Link>
            )}
          </div>

          {/* Search + Theme Toggle + Auth Buttons */}
          <div className="hidden md:flex items-center space-x-3 shrink-0">
            <SearchBar />

            <button
              onClick={toggleTheme}
              className="p-2 rounded-full text-gray-300 hover:bg-gray-800/60 transition-all duration-200"
              aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
            >
              {theme === 'dark' ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>

            {isLoading ? (
              <div className="h-8 w-20 bg-gray-700 rounded animate-pulse" />
            ) : user ? (
              <div className="flex items-center space-x-3">
                <Link href="/profile" className="text-right hover:opacity-80 transition-opacity">
                  <p className="text-sm font-medium text-white">{user.name.split(' ')[0]}</p>
                  <p className="text-xs text-gray-400">
                    {user.role === 'ORGANIZER' ? 'Organizador' : user.role === 'ADMIN' ? 'Admin' : 'Comprador'}
                  </p>
                </Link>
                <Button onClick={handleLogout} variant="secondary" className="text-sm">Sair</Button>
              </div>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="secondary" className="text-sm">Entrar</Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" className="text-sm">Criar Conta</Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile: Search + Theme Toggle + Menu */}
          <div className="md:hidden flex items-center space-x-2">
            <button
              onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
              className="p-2 rounded-full text-gray-300 hover:bg-gray-800/60 transition-all duration-200"
              aria-label="Buscar"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-full text-gray-300 hover:bg-gray-800/60 transition-all duration-200"
              aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
            >
              {theme === 'dark' ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 rounded-full text-gray-300 hover:bg-gray-800/60 transition-all duration-200"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {isMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        {mobileSearchOpen && (
          <div className="md:hidden pb-3">
            <SearchBar />
          </div>
        )}

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-700">
            <div className="flex flex-col space-y-3">
              <Link href="/events" className="text-gray-300 hover:text-violet-400 px-2 py-2 rounded-md hover:bg-gray-800" onClick={() => setIsMenuOpen(false)}>
                Eventos
              </Link>

              {(user?.role === 'ORGANIZER' || user?.role === 'ADMIN') && (
                <>
                  <Link href="/dashboard" className="text-gray-300 hover:text-violet-400 px-2 py-2 rounded-md hover:bg-gray-800" onClick={() => setIsMenuOpen(false)}>
                    Meus Eventos
                  </Link>
                  <Link href="/events?create=true" className="text-gray-300 hover:text-violet-400 px-2 py-2 rounded-md hover:bg-gray-800" onClick={() => setIsMenuOpen(false)}>
                    Criar Evento
                  </Link>
                </>
              )}

              {user?.role === 'ADMIN' && (
                <Link href="/admin" className="text-gray-300 hover:text-violet-400 px-2 py-2 rounded-md hover:bg-gray-800" onClick={() => setIsMenuOpen(false)}>
                  Admin
                </Link>
              )}

              {user?.role === 'BUYER' && (
                <Link href="/become-organizer" className="text-gray-300 hover:text-violet-400 px-2 py-2 rounded-md hover:bg-gray-800" onClick={() => setIsMenuOpen(false)}>
                  Ser Organizador
                </Link>
              )}

              {user && (
                <Link href="/orders" className="text-gray-300 hover:text-violet-400 px-2 py-2 rounded-md hover:bg-gray-800" onClick={() => setIsMenuOpen(false)}>
                  Meus Ingressos
                </Link>
              )}

              <div className="pt-3 border-t border-gray-700">
                {user ? (
                  <div className="space-y-3">
                    <Link href="/profile" onClick={() => setIsMenuOpen(false)} className="block px-2">
                      <p className="text-sm font-medium text-white">{user.name}</p>
                      <p className="text-xs text-gray-400">{user.email}</p>
                    </Link>
                    <Button
                      onClick={() => { handleLogout(); setIsMenuOpen(false); }}
                      variant="secondary"
                      className="w-full"
                    >
                      Sair
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Link href="/login" onClick={() => setIsMenuOpen(false)}>
                      <Button variant="secondary" className="w-full">Entrar</Button>
                    </Link>
                    <Link href="/register" onClick={() => setIsMenuOpen(false)}>
                      <Button variant="primary" className="w-full">Criar Conta</Button>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
