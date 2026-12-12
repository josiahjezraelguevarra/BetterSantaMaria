'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';

function isMobileNav(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 1024px)').matches;
}

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<number | null>(null);
  const pathname = usePathname();
  const { t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const navRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const scrollYRef = useRef(0);
  const isAnimatingRef = useRef(false);

  const lockBodyScroll = useCallback(() => {
    scrollYRef.current = window.scrollY;
    document.body.classList.add('mobile-menu-open');
    document.body.style.top = `-${scrollYRef.current}px`;
  }, []);

  const unlockBodyScroll = useCallback(() => {
    document.body.classList.remove('mobile-menu-open');
    document.body.style.top = '';
    window.scrollTo(0, scrollYRef.current);
  }, []);

  const closeMenu = useCallback(() => {
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    setMobileMenuOpen(false);
    setOpenDropdown(null);
    unlockBodyScroll();
    setTimeout(() => {
      isAnimatingRef.current = false;
    }, 320);
  }, [unlockBodyScroll]);

  const toggleDropdown = useCallback((index: number, e: React.MouseEvent) => {
    e.preventDefault();
    setOpenDropdown((prev) => (prev === index ? null : index));
  }, []);

  // Close menu on route change
  useEffect(() => {
    isAnimatingRef.current = false;
    closeMenu();
  }, [pathname, closeMenu]);

  // Cleanup body scroll lock on unmount
  useEffect(() => {
    return () => {
      document.body.classList.remove('mobile-menu-open');
      document.body.style.top = '';
    };
  }, []);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        navRef.current &&
        !navRef.current.contains(target) &&
        (!toggleRef.current || !toggleRef.current.contains(target))
      ) {
        if (mobileMenuOpen) {
          closeMenu();
        } else {
          setOpenDropdown(null);
        }
      }
    }

    if (mobileMenuOpen || openDropdown !== null) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [mobileMenuOpen, openDropdown, closeMenu]);

  // Escape key to close
  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (openDropdown !== null) {
          setOpenDropdown(null);
        } else if (mobileMenuOpen) {
          closeMenu();
          toggleRef.current?.focus();
        }
      }
    }

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [mobileMenuOpen, openDropdown, closeMenu]);

  // Close mobile menu on resize to desktop (debounced)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function handleResize() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!isMobileNav() && mobileMenuOpen) {
          isAnimatingRef.current = false;
          closeMenu();
        }
      }, 150);
    }

    window.addEventListener('resize', handleResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileMenuOpen, closeMenu]);

  return (
    <header className="sticky top-0 z-50 bg-white dark:bg-slate-950/95 dark:border-b dark:border-slate-800 shadow-sm dark:shadow-none py-1.5 transition-all">
      <div className="container-site flex items-center justify-between min-h-[50px] sm:min-h-[58px] md:min-h-[68px] lg:min-h-[84px] gap-2 lg:gap-6">
        <div className="flex items-center flex-shrink-0">
          <Link href="/" className="focus:outline-none focus:ring-2 focus:ring-primary rounded p-0.5">
            <img
              src="/assets/images/logo/better-santamaria-logo.svg"
              alt="BetterSantaMaria.org Logo"
              className="h-[50px] sm:h-[58px] md:h-[68px] lg:h-[84px] w-auto transition-transform hover:opacity-95 dark:hidden"
            />
            <img
              src="/assets/images/logo/better-santamaria-logo-white.svg"
              alt="BetterSantaMaria.org Logo"
              className="hidden dark:block h-[50px] sm:h-[58px] md:h-[68px] lg:h-[84px] w-auto transition-transform hover:opacity-95"
            />
          </Link>
        </div>

        {/* Desktop Navigation (Right-Aligned) */}
        <nav
          ref={navRef}
          className={`${
            mobileMenuOpen
              ? 'absolute top-full inset-x-0 h-[calc(100dvh-100%)] bg-white dark:bg-slate-950 overflow-y-auto p-6 z-40 border-t border-gray-100 dark:border-slate-800 flex flex-col gap-4 shadow-xl lg:static lg:h-auto lg:p-0 lg:border-none lg:shadow-none lg:flex-row lg:bg-transparent lg:dark:bg-transparent lg:inset-auto'
              : 'hidden lg:flex'
          } lg:ml-auto items-center justify-end`}
          aria-label="Main Navigation"
        >
          <ul className="flex flex-col lg:flex-row items-start lg:items-center gap-2 lg:gap-6 w-full lg:w-auto list-none m-0 p-0 lg:justify-end">
            {/* 1. Home */}
            <li className="w-full lg:w-auto">
              <Link
                href="/"
                className={`block py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                  pathname === '/'
                    ? 'text-primary dark:text-blue-400 font-semibold bg-primary/5 dark:bg-blue-500/10 lg:bg-transparent lg:dark:bg-transparent'
                    : 'text-site-text dark:text-slate-200 hover:text-primary dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-slate-800/70 lg:hover:bg-transparent lg:dark:hover:bg-transparent'
                }`}
              >
                {t('nav-home')}
              </Link>
            </li>

            {/* 2. Services */}
            <li className="relative w-full lg:w-auto group">
              <button
                type="button"
                className={`w-full lg:w-auto flex items-center justify-between gap-1.5 py-2 px-3 rounded-md text-sm font-medium transition-colors focus:outline-none ${
                  pathname.startsWith('/services')
                    ? 'text-primary dark:text-blue-400 font-semibold bg-primary/5 dark:bg-blue-500/10 lg:bg-transparent lg:dark:bg-transparent'
                    : 'text-site-text dark:text-slate-200 hover:text-primary dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-slate-800/70 lg:hover:bg-transparent lg:dark:hover:bg-transparent'
                }`}
                aria-haspopup="true"
                aria-expanded={openDropdown === 0 ? 'true' : 'false'}
                onClick={(e) => toggleDropdown(0, e)}
              >
                <span>{t('nav-services')}</span>
                <i
                  className={`bi bi-chevron-down text-xs transition-transform duration-150 lg:group-hover:rotate-180 ${
                    openDropdown === 0 ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <ul
                className={`${
                  openDropdown === 0 ? 'block' : 'hidden lg:group-hover:block'
                } lg:absolute lg:top-full lg:right-0 bg-white/[0.98] dark:bg-slate-900/[0.98] lg:backdrop-blur-md lg:shadow-xl lg:border lg:border-gray-200/80 dark:lg:border-slate-700/80 rounded-2xl p-2 min-w-[260px] z-50 mt-1 lg:mt-1 space-y-0.5 before:hidden lg:before:block before:content-[''] before:absolute before:-top-2 before:inset-x-0 before:h-2`}
              >
                {[
                  { href: '/services/certificates', key: 'dropdown-certificates', icon: 'bi-file-earmark-text' },
                  { href: '/services/business', key: 'dropdown-business', icon: 'bi-shop' },
                  { href: '/services/tax-payments', key: 'dropdown-tax-payments', icon: 'bi-cash-coin' },
                  { href: '/services/social-services', key: 'dropdown-social-services', icon: 'bi-people' },
                  { href: '/services/health', key: 'dropdown-health', icon: 'bi-heart-pulse' },
                  { href: '/services/agriculture', key: 'dropdown-agriculture', icon: 'bi-tree' },
                  { href: '/services/infrastructure', key: 'dropdown-infrastructure', icon: 'bi-building-gear' },
                  { href: '/services/education', key: 'dropdown-education', icon: 'bi-mortarboard' },
                  { href: '/services/public-safety', key: 'dropdown-public-safety', icon: 'bi-shield-check' },
                  { href: '/services/environment', key: 'dropdown-environment', icon: 'bi-globe-asia-australia' },
                ].map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setOpenDropdown(null)}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors ${
                          isActive
                            ? 'bg-primary/10 dark:bg-blue-500/20 text-primary dark:text-blue-300 font-semibold'
                            : 'text-site-text dark:text-slate-200 hover:bg-primary/5 dark:hover:bg-slate-800 hover:text-primary dark:hover:text-blue-300 font-medium'
                        }`}
                      >
                        <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-primary dark:text-blue-400 flex items-center justify-center text-xs shrink-0">
                          <i className={`bi ${item.icon}`} />
                        </span>
                        <span>{t(item.key)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>

            {/* 3. Statistics */}
            <li className="w-full lg:w-auto">
              <Link
                href="/statistics"
                className={`block py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                  pathname === '/statistics'
                    ? 'text-primary dark:text-blue-400 font-semibold bg-primary/5 dark:bg-blue-500/10 lg:bg-transparent lg:dark:bg-transparent'
                    : 'text-site-text dark:text-slate-200 hover:text-primary dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-slate-800/70 lg:hover:bg-transparent lg:dark:hover:bg-transparent'
                }`}
              >
                {t('nav-statistics')}
              </Link>
            </li>

            {/* 4. Transparency */}
            <li className="w-full lg:w-auto">
              <Link
                href="/budget"
                className={`block py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                  pathname === '/budget'
                    ? 'text-primary dark:text-blue-400 font-semibold bg-primary/5 dark:bg-blue-500/10 lg:bg-transparent lg:dark:bg-transparent'
                    : 'text-site-text dark:text-slate-200 hover:text-primary dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-slate-800/70 lg:hover:bg-transparent lg:dark:hover:bg-transparent'
                }`}
              >
                {t('nav-transparency')}
              </Link>
            </li>

            {/* 5. Contact */}
            <li className="w-full lg:w-auto">
              <Link
                href="/contact"
                className={`block py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                  pathname === '/contact'
                    ? 'text-primary dark:text-blue-400 font-semibold bg-primary/5 dark:bg-blue-500/10 lg:bg-transparent lg:dark:bg-transparent'
                    : 'text-site-text dark:text-slate-200 hover:text-primary dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-slate-800/70 lg:hover:bg-transparent lg:dark:hover:bg-transparent'
                }`}
              >
                {t('nav-contact')}
              </Link>
            </li>

            {/* 6. Survey */}
            <li className="w-full lg:w-auto">
              <Link
                href="/survey"
                className={`block py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                  pathname === '/survey'
                    ? 'text-primary dark:text-blue-400 font-semibold bg-primary/5 dark:bg-blue-500/10 lg:bg-transparent lg:dark:bg-transparent'
                    : 'text-site-text dark:text-slate-200 hover:text-primary dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-slate-800/70 lg:hover:bg-transparent lg:dark:hover:bg-transparent'
                }`}
              >
                {t('nav-survey') || 'Survey'}
              </Link>
            </li>
          </ul>
        </nav>

        {/* Right Actions: Dark Mode Toggle + Mobile Hamburger */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={theme === 'dark'}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-site-text dark:text-slate-200 hover:border-primary/40 dark:hover:border-blue-400/50 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            <i
              className={`bi ${
                theme === 'dark' ? 'bi-sun-fill text-amber-400' : 'bi-moon-stars-fill text-primary'
              } text-sm`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>

          <button
            ref={toggleRef}
            type="button"
            className="lg:hidden inline-flex items-center justify-center p-2 rounded-lg text-site-text dark:text-slate-200 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
            onClick={() => {
              if (isAnimatingRef.current) return;
              if (mobileMenuOpen) {
                closeMenu();
              } else {
                isAnimatingRef.current = true;
                setMobileMenuOpen(true);
                lockBodyScroll();
                setTimeout(() => {
                  isAnimatingRef.current = false;
                }, 320);
              }
            }}
            aria-label="Toggle Navigation"
            aria-expanded={mobileMenuOpen ? 'true' : 'false'}
          >
            <i className={`bi ${mobileMenuOpen ? 'bi-x-lg' : 'bi-list'} text-xl`} aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </header>
  );
}
