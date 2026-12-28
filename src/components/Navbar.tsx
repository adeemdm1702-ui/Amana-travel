import React, { useState } from 'react';
import { Menu, ShieldCheck, User, X } from 'lucide-react';
import type { Language } from '../types';
import type { Dictionary } from '../lib/i18n';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  t: Dictionary;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onOpenBooking: () => void;
  onOpenPortal: () => void;
  onOpenAdmin: () => void;
  isStaff: boolean;
  isSignedIn: boolean;
  unreadCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  t,
  language,
  onChangeLanguage,
  onOpenBooking,
  onOpenPortal,
  onOpenAdmin,
  isStaff,
  isSignedIn,
  unreadCount,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#06241B]/95 backdrop-blur-md border-b border-[#C8A24D]/25 no-print">
      {/* Strict 3-zone top bar contract */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 md:h-[72px] flex items-center justify-between gap-8">
        {/* Zone 1: Single clean brand wordmark */}
        <a
          href="#home"
          className="inline-flex items-center whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C97B] rounded-lg"
        >
          <BrandMark variant="dark" size="sm" showText label={t.brandShort} />
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#FAF8F2]/85">
          <a href="#home" className="hover:text-[#E5C97B] transition-colors whitespace-nowrap shrink-0">
            {t.navHome}
          </a>
          <a href="#programs" className="hover:text-[#E5C97B] transition-colors whitespace-nowrap shrink-0">
            {t.navPrograms}
          </a>
          <a href="#umrah-hajj" className="hover:text-[#E5C97B] transition-colors whitespace-nowrap shrink-0">
            {t.navUmrahHajj}
          </a>
          <a href="#services" className="hover:text-[#E5C97B] transition-colors whitespace-nowrap shrink-0">
            {t.navServices}
          </a>
          <a href="#contact" className="hover:text-[#E5C97B] transition-colors whitespace-nowrap shrink-0">
            {t.navContact}
          </a>
        </nav>

        {/* Zone 3: Primary action + mobile toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onOpenBooking}
            className="hidden sm:inline-flex items-center px-5 py-2.5 rounded-lg bg-[#C8A24D] text-[#06241B] text-sm font-bold hover:bg-[#E5C97B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.ctaBook}
          </button>
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg text-[#FAF8F2] hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="القائمة"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#041913] border-t border-[#C8A24D]/20 px-5 py-5 space-y-4">
          <nav className="flex flex-col gap-3 text-base font-medium text-[#FAF8F2]">
            {[
              { href: '#home', label: t.navHome },
              { href: '#programs', label: t.navPrograms },
              { href: '#umrah-hajj', label: t.navUmrahHajj },
              { href: '#services', label: t.navServices },
              { href: '#gallery', label: t.galleryHeading },
              { href: '#contact', label: t.navContact },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-1.5 border-b border-white/10 hover:text-[#E5C97B]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            {(['ar', 'fr', 'en'] as Language[]).map((lng) => (
              <button
                key={lng}
                onClick={() => {
                  onChangeLanguage(lng);
                  setMobileOpen(false);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  language === lng
                    ? 'bg-[#C8A24D] text-[#06241B]'
                    : 'bg-white/10 text-[#FAF8F2]'
                }`}
              >
                {lng === 'ar' ? 'العربية' : lng === 'fr' ? 'Français' : 'English'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5 pt-2">
            <button
              onClick={() => {
                setMobileOpen(false);
                onOpenBooking();
              }}
              className="w-full py-3 rounded-lg bg-[#C8A24D] text-[#06241B] text-sm font-bold cursor-pointer"
            >
              {t.ctaBook}
            </button>
            <button
              onClick={() => {
                setMobileOpen(false);
                onOpenPortal();
              }}
              className="w-full py-2.5 rounded-lg border border-[#C8A24D]/40 text-[#FAF8F2] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <User className="w-4 h-4" />
              {isSignedIn ? t.myBookings : t.signIn}
              {unreadCount > 0 && ` (${unreadCount})`}
            </button>
            <button
              onClick={() => {
                setMobileOpen(false);
                onOpenAdmin();
              }}
              className="w-full py-2.5 rounded-lg border border-white/20 text-[#E5C97B] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              {isStaff ? t.adminPortal : `${t.adminPortal} (خاص بالموظفين)`}
            </button>
            <div className="flex justify-center pt-1">
              <PWAInstallButton label={t.installApp} compact />
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
