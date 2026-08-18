'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Snowflake, ChevronDown, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { NAV_LINKS, type NavLink } from '@/lib/constants';
import { Container } from '@/components/ui';

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [memberName, setMemberName] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Check member session
  useEffect(() => {
    fetch('/api/member/session')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.member) setMemberName(data.member.name.split(' ')[0]);
      })
      .catch(() => {});
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        isScrolled
          ? 'border-b border-white/10 bg-navy-950/80 backdrop-blur-lg py-3'
          : 'bg-transparent py-5',
      )}
    >
      <Container>
        <nav className="flex items-center justify-between">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2 transition-opacity hover:opacity-80"
          >
            <Snowflake className="h-8 w-8 text-cyan-400" />
            <span className="font-display text-xl font-bold text-white">
              TROPAS POLARES
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((link) => {
              // Replace "Membros" with logged-in indicator or login link
              if (link.href === '/membros/login') {
                if (memberName) {
                  // Logged in: show badge linking to member area
                  return (
                    <Link
                      key="member-badge"
                      href="/membros"
                      className="ml-2 flex items-center gap-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 px-3 py-1.5 text-xs font-medium text-cyan-400 transition-all hover:bg-cyan-500/20"
                    >
                      <User className="h-3 w-3" />
                      {memberName}
                    </Link>
                  );
                }
                // Not logged in: show normal "Membros" link
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      'relative px-4 py-2 text-sm font-medium transition-colors rounded-lg',
                      pathname === link.href || pathname.startsWith('/membros')
                        ? 'text-cyan-400'
                        : 'text-polar-300 hover:text-white hover:bg-white/5',
                    )}
                  >
                    {link.label}
                  </Link>
                );
              }

              return link.children ? (
                <DropdownNavItem key={link.label} item={link} pathname={pathname} />
              ) : (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'relative px-4 py-2 text-sm font-medium transition-colors rounded-lg',
                    pathname === link.href
                      ? 'text-cyan-400'
                      : 'text-polar-300 hover:text-white hover:bg-white/5',
                  )}
                >
                  {link.label}
                  {pathname === link.href && (
                    <motion.div
                      layoutId="activeNavIndicator"
                      className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-cyan-400"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}

          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="relative z-50 rounded-lg p-2 text-white transition-colors hover:bg-white/10 md:hidden"
            aria-label={isMobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
          >
            <AnimatePresence mode="wait">
              {isMobileMenuOpen ? (
                <motion.div
                  key="close"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <X size={24} />
                </motion.div>
              ) : (
                <motion.div
                  key="menu"
                  initial={{ rotate: 90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Menu size={24} />
                </motion.div>
              )}
            </AnimatePresence>
          </button>
        </nav>
      </Container>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden border-t border-white/10 bg-navy-950/95 backdrop-blur-xl md:hidden"
          >
            <div className="flex flex-col px-4 py-4">
              {NAV_LINKS.map((link, index) =>
                link.children ? (
                  <MobileDropdownItem key={link.label} item={link} index={index} pathname={pathname} />
                ) : (
                  <motion.div
                    key={link.href}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Link
                      href={link.href}
                      className={cn(
                        'block rounded-lg px-4 py-3 text-base font-medium transition-colors',
                        pathname === link.href
                          ? 'bg-cyan-500/10 text-cyan-400'
                          : 'text-polar-300 hover:bg-white/5 hover:text-white',
                      )}
                    >
                      {link.label}
                    </Link>
                  </motion.div>
                ),
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

// Desktop dropdown nav item
function DropdownNavItem({ item, pathname }: { item: NavLink; pathname: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const isActive = item.children?.some((child) => pathname === child.href);

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => setIsOpen(false), 150);
  };

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        className={cn(
          'flex items-center gap-1 px-4 py-2 text-sm font-medium transition-colors rounded-lg',
          isActive
            ? 'text-cyan-400'
            : 'text-polar-300 hover:text-white hover:bg-white/5',
        )}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        {item.label}
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 transition-transform duration-200',
            isOpen && 'rotate-180',
          )}
        />
      </button>

      {isActive && (
        <motion.div
          layoutId="activeNavIndicator"
          className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-cyan-400"
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        />
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute left-0 top-full mt-2 w-56 rounded-xl border border-white/10 bg-navy-950/95 p-2 shadow-xl backdrop-blur-xl"
          >
            {item.children?.map((child) => (
              <Link
                key={child.href}
                href={child.href}
                className={cn(
                  'block rounded-lg px-3 py-2.5 transition-colors',
                  pathname === child.href
                    ? 'bg-cyan-500/10 text-cyan-400'
                    : 'text-polar-300 hover:bg-white/5 hover:text-white',
                )}
                onClick={() => setIsOpen(false)}
              >
                <span className="text-sm font-medium">{child.label}</span>
                {child.description && (
                  <span className="mt-0.5 block text-xs text-polar-500">
                    {child.description}
                  </span>
                )}
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Mobile accordion/dropdown item
function MobileDropdownItem({
  item,
  index,
  pathname,
}: {
  item: NavLink;
  index: number;
  pathname: string;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const isActive = item.children?.some((child) => pathname === child.href);

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={cn(
          'flex w-full items-center justify-between rounded-lg px-4 py-3 text-base font-medium transition-colors',
          isActive
            ? 'bg-cyan-500/10 text-cyan-400'
            : 'text-polar-300 hover:bg-white/5 hover:text-white',
        )}
      >
        {item.label}
        <ChevronDown
          className={cn(
            'h-4 w-4 transition-transform duration-200',
            isExpanded && 'rotate-180',
          )}
        />
      </button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="ml-4 flex flex-col gap-1 border-l border-navy-700 pl-4 py-1">
              {item.children?.map((child) => (
                <Link
                  key={child.href}
                  href={child.href}
                  className={cn(
                    'block rounded-lg px-3 py-2 text-sm transition-colors',
                    pathname === child.href
                      ? 'text-cyan-400'
                      : 'text-polar-400 hover:text-white',
                  )}
                >
                  {child.label}
                  {child.description && (
                    <span className="ml-2 text-xs text-polar-600">{child.description}</span>
                  )}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
