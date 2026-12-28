import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpLeft,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Star,
  User,
  X,
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  AGENCY_FACADE_PATH,
  DEFAULT_AGENCY_SETTINGS,
  formatDzd,
  INITIAL_PROGRAMS,
  OFFER_CATEGORY_META,
  OFFER_STATUS_META,
  OFFICIAL_LOGO_PATH,
} from './data/seedData';
import { db } from './lib/firebase';
import { TRANSLATIONS } from './lib/i18n';
import { formatWhatsAppUrl } from './lib/imageUtils';
import { useAuth } from './hooks/useAuth';
import type {
  AgencySettings,
  Booking,
  BookingType,
  Language,
  ProgramCategory,
  Review,
  TravelProgram,
} from './types';
import { AgencyMap } from './components/AgencyMap';
import { AdminDashboard } from './components/AdminDashboard';
import { BookingModal } from './components/BookingModal';
import { BrandMark } from './components/BrandMark';
import { CustomerPortal } from './components/CustomerPortal';
import { Logo3D } from './components/Logo3D';
import { Navbar } from './components/Navbar';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { PrintableVoucher } from './components/PrintableVoucher';
import { ProgramDetailModal } from './components/ProgramDetailModal';
import { ServicesSection } from './components/ServicesSection';

interface GalleryEntry {
  url: string;
  titleAr: string;
  titleFr: string;
  titleEn: string;
  categoryAr: string;
}

const AGENCY_GALLERY: GalleryEntry[] = [
  {
    url: AGENCY_FACADE_PATH,
    titleAr: 'واجهة وكالة أمانة للسياحة والأسفار – فرع تيارت',
    titleFr: 'Façade de l’agence AMANA TRAVEL – Tiaret',
    titleEn: 'AMANA TRAVEL Tiaret Storefront',
    categoryAr: 'مقر الوكالة',
  },
  {
    url: OFFICIAL_LOGO_PATH,
    titleAr: 'الشعار الرسمي لوكالة أمانة للسياحة والأسفار',
    titleFr: 'Logo officiel AMANA TRAVEL',
    titleEn: 'Official AMANA TRAVEL Logo',
    categoryAr: 'الهوية الرسمية',
  },
  {
    url: '/assets/destinations/umrah-kaaba.jpg',
    titleAr: 'الكعبة المشرفة ورحاب المسجد الحرام – مكة المكرمة',
    titleFr: 'La Grande Mosquée de La Mecque',
    titleEn: 'Al-Masjid Al-Haram in Makkah',
    categoryAr: 'العمرة',
  },
  {
    url: '/assets/destinations/madinah-haram.jpg',
    titleAr: 'المسجد النبوي الشريف – المدينة المنورة',
    titleFr: 'La Mosquée du Prophète – Médine',
    titleEn: 'Al-Masjid An-Nabawi in Madinah',
    categoryAr: 'المدينة المنورة',
  },
  {
    url: '/assets/destinations/algiers-maqam.jpg',
    titleAr: 'مقام الشهيد – الجزائر العاصمة',
    titleFr: 'Maqam Echahid – Alger',
    titleEn: 'Maqam Echahid – Algiers',
    categoryAr: 'الجزائر العاصمة',
  },
  {
    url: '/assets/destinations/algiers-hamma.jpg',
    titleAr: 'حديقة التجارب بالحامة – الجزائر العاصمة',
    titleFr: 'Jardin d’Essai du Hamma – Alger',
    titleEn: 'Jardin d’Essai du Hamma – Algiers',
    categoryAr: 'الجزائر العاصمة',
  },
  {
    url: '/assets/destinations/boukaid-forest.jpg',
    titleAr: 'غابة عنتر بوقايد – ولاية تيسمسيلت',
    titleFr: 'Forêt Antar Boukaïd – Tissemsilt',
    titleEn: 'Antar Boukaid Forest – Tissemsilt',
    categoryAr: 'السياحة الطبيعية',
  },
  {
    url: '/assets/destinations/nedroma-minaret.jpg',
    titleAr: 'المئذنة التاريخية لمدينة ندرومة – تلمسان',
    titleFr: 'Minaret historique de Nedroma – Tlemcen',
    titleEn: 'Historic Minaret of Nedroma – Tlemcen',
    categoryAr: 'التراث الوطني',
  },
];

const WHY_PILLARS = [
  { num: '01', title: 'الخبرة في تنظيم الرحلات', desc: 'إعداد مدروس للبرامج الدينية والسياحية والعائلية من الانطلاق حتى العودة.' },
  { num: '02', title: 'المرافقة والإرشاد', desc: 'فريق مرافق ومرشدون متخصصون للعمرة والحج والرحلات الجماعية لضمان السكينة.' },
  { num: '03', title: 'تنظيم حجوزات متكاملة', desc: 'طيران، بواخر، فنادق، نقل، وتأشيرات ضمن منصة واحدة ومنسّق واحد.' },
  { num: '04', title: 'خدمات الحج والعمرة', desc: 'فنادق مختارة بعناية وبرامج شفافة لضيوف الرحمن دون وعود غير مؤكدة.' },
  { num: '05', title: 'متابعة الزبائن', desc: 'حساب شخصي لكل عميل، إشعارات فورية لحالة الملف، ووصولات حجز قابلة للطباعة.' },
  { num: '06', title: 'الشفافية في الأسعار', desc: 'فصل واضح بين الأسعار المؤكدة والسجلات المرجعية مع مراجعة مالية موثقة لكل دفعة.' },
  { num: '07', title: 'الراحة والثقة والأمان', desc: 'التزام تام بأمانة الكلمة، ودقة المواعيد، وحماية بيانات المسافرين.' },
];

type ProgramFilter = string;

export default function App() {
  const {
    user,
    authReady,
    staffRole,
    staffName,
    isStaff,
    signInWithGoogle,
    signOutUser,
  } = useAuth();

  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('amana_lang');
    if (saved === 'fr' || saved === 'en' || saved === 'ar') return saved;
    return 'ar';
  });

  const t = TRANSLATIONS[language];

  const [settings, setSettings] = useState<AgencySettings>(DEFAULT_AGENCY_SETTINGS);
  const [programs, setPrograms] = useState<TravelProgram[]>(INITIAL_PROGRAMS);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [quotaBanner, setQuotaBanner] = useState(false);

  const [filter, setFilter] = useState<ProgramFilter>('all');
  const [activeProgram, setActiveProgram] = useState<TravelProgram | null>(null);
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);

  const [bookingModal, setBookingModal] = useState<{
    open: boolean;
    program: TravelProgram | null;
    bookingType: BookingType;
    roomType?: string;
    halfBoard?: boolean;
    serviceDetails?: Record<string, string | number | boolean>;
    title?: string;
  }>({
    open: false,
    program: null,
    bookingType: 'program',
  });

  const [portalOpen, setPortalOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [voucherBooking, setVoucherBooking] = useState<Booking | null>(null);

  // Sync HTML language & direction
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('amana_lang', language);
  }, [language]);

  // Listen for Google Maps Platform demo-key quota exceeded event
  useEffect(() => {
    const onQuotaExceeded = () => setQuotaBanner(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Load public settings & approved reviews from Firestore
  const loadPublicData = useCallback(async () => {
    try {
      const [settingsSnap, reviewsSnap] = await Promise.all([
        getDoc(doc(db, 'settings', 'agency')).catch(() => null),
        getDocs(
          query(collection(db, 'reviews'), where('approved', '==', true), limit(20))
        ).catch(() => null),
      ]);

      if (settingsSnap && settingsSnap.exists()) {
        const data = settingsSnap.data() as Partial<AgencySettings>;
        setSettings((prev) => ({
          ...prev,
          ...data,
          phones:
            Array.isArray(data.phones) && data.phones.length > 0
              ? data.phones
              : prev.phones,
        }));
      }

      if (reviewsSnap) {
        const approvedList = reviewsSnap.docs.map((d) => ({
          ...(d.data() as Review),
          id: d.id,
        }));
        setReviews(approvedList);
      }
    } catch {
      // Keep clean default content if Firestore is temporarily unreachable
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  // Real-time Firestore listener so newly published/edited offers appear immediately without code changes
  useEffect(() => {
    const q = query(
      collection(db, 'programs'),
      where('isPublished', '==', true),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) {
          setPrograms(INITIAL_PROGRAMS);
          return;
        }
        const list = snap.docs
          .map((d) => ({ ...(d.data() as TravelProgram), id: d.id }))
          .filter((p) => p.status !== 'draft' && p.status !== 'archived')
          .sort((a, b) => {
            if (Boolean(b.isFeatured) !== Boolean(a.isFeatured)) {
              return b.isFeatured ? 1 : -1;
            }
            return (a.sortOrder ?? 99) - (b.sortOrder ?? 99);
          });
        setPrograms(list.length > 0 ? list : INITIAL_PROGRAMS);
      },
      () => {
        setPrograms(INITIAL_PROGRAMS);
      }
    );
    return unsub;
  }, []);

  // Fetch unread notifications badge for signed-in user (no composite index needed)
  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    let active = true;
    const loadUnread = async () => {
      try {
        const snap = await getDocs(
          query(collection(db, 'notifications'), where('userId', '==', user.uid), limit(20))
        );
        if (active) {
          const unread = snap.docs.filter((d) => d.data().read === false).length;
          setUnreadCount(unread);
        }
      } catch {
        if (active) setUnreadCount(0);
      }
    };
    void loadUnread();
    return () => {
      active = false;
    };
  }, [user, portalOpen]);

  const dynamicFilterTabs = useMemo(() => {
    const base: { id: string; label: string }[] = [
      { id: 'all', label: t.all },
      { id: 'featured', label: language === 'ar' ? 'العروض المميزة' : language === 'fr' ? 'Sélection' : 'Featured' },
      { id: 'umrah_hajj', label: t.umrahHajj },
      { id: 'family', label: t.family },
      { id: 'domestic', label: t.domestic },
      { id: 'international', label: t.international },
    ];
    const known = new Set(['umrah', 'hajj', 'family', 'domestic', 'international']);
    const extras = new Set<string>();
    for (const p of programs) {
      if (!known.has(p.category)) {
        extras.add(p.category);
      }
    }
    for (const cat of extras) {
      const meta = OFFER_CATEGORY_META[cat];
      base.push({
        id: cat,
        label: language === 'fr' ? meta?.fr || cat : language === 'en' ? meta?.en || cat : meta?.ar || cat,
      });
    }
    return base;
  }, [programs, t, language]);

  const filteredPrograms = useMemo(() => {
    if (filter === 'all') return programs;
    if (filter === 'featured') return programs.filter((p) => Boolean(p.isFeatured));
    if (filter === 'umrah_hajj') {
      return programs.filter((p) => p.category === 'umrah' || p.category === 'hajj');
    }
    return programs.filter((p) => p.category === filter);
  }, [filter, programs]);

  const umrahProgram = useMemo(
    () => programs.find((p) => p.category === 'umrah') ?? INITIAL_PROGRAMS[0],
    [programs]
  );

  const hajjProgram = useMemo(
    () => programs.find((p) => p.category === 'hajj') ?? INITIAL_PROGRAMS[4],
    [programs]
  );

  const localizedTitle = (p: TravelProgram) =>
    language === 'fr' ? p.titleFr || p.titleAr : language === 'en' ? p.titleEn || p.titleAr : p.titleAr;

  const localizedSubtitle = (p: TravelProgram) =>
    language === 'fr'
      ? p.subtitleFr || p.subtitleAr
      : language === 'en'
      ? p.subtitleEn || p.subtitleAr
      : p.subtitleAr;

  const categoryLabel = (p: TravelProgram | ProgramCategory) => {
    const cat = typeof p === 'string' ? p : p.category;
    if (typeof p !== 'string' && cat === 'custom' && p.customCategoryLabelAr) {
      return p.customCategoryLabelAr;
    }
    const meta = OFFER_CATEGORY_META[cat];
    if (!meta) return cat;
    return language === 'fr' ? meta.fr : language === 'en' ? meta.en : meta.ar;
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openGeneralBooking = () => {
    setBookingModal({
      open: true,
      program: null,
      bookingType: 'program',
      title: 'طلب حجز أو استشارة سياحية',
    });
  };

  const openProgramBooking = (
    program: TravelProgram,
    roomType?: string,
    halfBoard?: boolean
  ) => {
    setActiveProgram(null);
    const type: BookingType =
      program.category === 'umrah'
        ? 'umrah'
        : program.category === 'hajj'
        ? 'hajj'
        : 'program';
    setBookingModal({
      open: true,
      program,
      bookingType: type,
      roomType,
      halfBoard,
    });
  };

  const openServiceBooking = (
    bookingType: BookingType,
    title: string,
    serviceDetails: Record<string, string | number | boolean>
  ) => {
    setBookingModal({
      open: true,
      program: null,
      bookingType,
      title,
      serviceDetails,
    });
  };

  const primaryWhatsAppUrl = settings.whatsappNumber
    ? formatWhatsAppUrl(
        settings.whatsappNumber,
        'السلام عليكم، أود الاستفسار عن برامج وخدمات وكالة أمانة للسياحة والأسفار – فرع تيارت.'
      )
    : '';

  const agencyDisplayName =
    language === 'fr'
      ? settings.agencyNameFr
      : language === 'en'
      ? settings.agencyNameEn
      : settings.agencyNameAr;

  const agencyDisplayAddress =
    language === 'ar' ? settings.addressAr : settings.addressFr;

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#FAF8F2] text-[#12211B] overflow-x-hidden"
    >
      {/* Google Maps Platform Case A Quota Exceeded Banner */}
      {quotaBanner && (
        <div
          role="alert"
          className="sticky top-0 z-[80] bg-amber-100 border-b border-amber-400 text-amber-950 px-4 py-2.5 text-center text-xs md:text-sm font-medium no-print"
        >
          <span>
            This map has reached its temporary Google Maps Platform quota limit. Please try again later or{' '}
          </span>
          <a
            href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-bold"
          >
            configure your own Google Maps API key
          </a>
          .
        </div>
      )}

      {/* Slim desktop utility strip — keeps sticky navbar strictly 3 zones */}
      <div className="hidden lg:block bg-[#041913] border-b border-[#C8A24D]/15 text-[#FAF8F2]/80 text-xs no-print">
        <div className="max-w-7xl mx-auto px-6 h-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#C8A24D]" />
              {agencyDisplayAddress}
            </span>
            <a
              href={`mailto:${settings.email}`}
              className="inline-flex items-center gap-1.5 hover:text-[#E5C97B] transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-[#C8A24D]" />
              <span dir="ltr">{settings.email}</span>
            </a>
          </div>

          <div className="flex items-center gap-4">
            <PWAInstallButton label={t.installApp} compact />

            <button
              onClick={() => setPortalOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-[#E5C97B] transition-colors cursor-pointer"
            >
              <User className="w-3.5 h-3.5 text-[#C8A24D]" />
              <span>{user ? t.myBookings : t.signIn}</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#C8A24D] text-[#06241B] text-[10px] font-bold">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setAdminOpen(true)}
              className="inline-flex items-center gap-1.5 text-[#E5C97B] hover:text-white transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isStaff ? t.adminPortal : t.adminPortal}</span>
            </button>

            <div className="flex items-center border-s border-white/15 ps-3 gap-1">
              {(['ar', 'fr', 'en'] as Language[]).map((lng) => (
                <button
                  key={lng}
                  onClick={() => setLanguage(lng)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                    language === lng
                      ? 'bg-[#C8A24D] text-[#06241B]'
                      : 'text-[#FAF8F2]/70 hover:text-white'
                  }`}
                >
                  {lng === 'ar' ? 'عربي' : lng.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Sticky 3-Zone Navigation */}
      <Navbar
        t={t}
        language={language}
        onChangeLanguage={setLanguage}
        onOpenBooking={openGeneralBooking}
        onOpenPortal={() => setPortalOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
        isStaff={isStaff}
        isSignedIn={Boolean(user)}
        unreadCount={unreadCount}
      />

      {/* HERO SECTION — Real Agency Storefront + Interactive 3D Logo */}
      <section
        id="home"
        className="relative min-h-[600px] lg:min-h-[680px] flex items-center bg-[#041913] text-[#FAF8F2] overflow-hidden"
      >
        {/* Real attached storefront background */}
        <img
          src={AGENCY_FACADE_PATH}
          alt="واجهة وكالة أمانة للسياحة والأسفار – فرع تيارت"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
        />
        {/* Luxury emerald cinematic scrim ensuring crisp contrast */}
        <div
          className={`absolute inset-0 ${
            language === 'ar'
              ? 'bg-gradient-to-l from-[#041913]/95 via-[#06241B]/85 to-[#041913]/65'
              : 'bg-gradient-to-r from-[#041913]/95 via-[#06241B]/85 to-[#041913]/65'
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#041913] via-transparent to-[#041913]/40" />
        {/* Subtle Islamic geometric hairline backdrop */}
        <div className="absolute inset-0 islamic-lattice opacity-25 pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-5 md:px-6 py-16 md:py-20 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Editorial Copy Column */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="lg:col-span-7 space-y-6"
            >
              <p className="text-xs md:text-sm font-semibold tracking-wider text-[#E5C97B]">
                {t.heroEyebrow}
              </p>

              <div className="space-y-2">
                <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold leading-[1.2] text-[#FAF8F2]">
                  {t.brandFull}
                </h1>
                <p
                  dir="ltr"
                  className="text-sm md:text-base tracking-[0.26em] text-[#C8A24D] font-semibold uppercase text-start"
                >
                  AMANA TRAVEL · TIARET, ALGERIA
                </p>
              </div>

              <h2 className="text-xl sm:text-2xl font-display font-bold text-[#E5C97B]">
                {t.heroTitle}
              </h2>

              <p className="text-sm md:text-base text-[#FAF8F2]/85 leading-relaxed max-w-2xl">
                {t.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={openGeneralBooking}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#C8A24D] text-[#06241B] text-sm md:text-base font-extrabold hover:bg-[#E5C97B] transition-colors cursor-pointer"
                >
                  {t.ctaBook}
                  <ArrowUpLeft className="w-4 h-4" />
                </button>
                <a
                  href="#programs"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-[#C8A24D]/55 bg-[#06241B]/60 text-[#FAF8F2] text-sm md:text-base font-bold hover:border-[#E5C97B] hover:text-[#E5C97B] transition-colors"
                >
                  {t.ctaExplore}
                </a>
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-white/20 text-[#FAF8F2]/90 text-sm md:text-base font-semibold hover:bg-white/10 transition-colors"
                >
                  {t.ctaContact}
                </a>
              </div>

              {/* Clean typographic trust strip (no bordered pill soup) */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 border-t border-[#C8A24D]/20 text-xs md:text-sm text-[#FAF8F2]/80">
                <span className="font-mono-num" dir="ltr">
                  {settings.primaryPhone}
                </span>
                <span className="text-[#C8A24D]">·</span>
                <span>{agencyDisplayAddress}</span>
              </div>
            </motion.div>

            {/* Interactive Three.js 3D Official Logo Medallion */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.9, delay: 0.15, ease: 'easeOut' }}
              className="lg:col-span-5 flex flex-col items-center justify-center"
            >
              <div className="relative w-full max-w-[360px] md:max-w-[400px] aspect-square mx-auto">
                <div className="absolute inset-6 rounded-full bg-[#C8A24D]/12 blur-3xl pointer-events-none" />
                <Logo3D className="w-full h-full" />
              </div>
              <p className="text-xs text-[#E5C97B]/80 text-center mt-2">
                {language === 'ar'
                  ? 'الشعار الرسمي لوكالة أمانة بتجسيم ثلاثي الأبعاد — مرّر المؤشر للتفاعل'
                  : language === 'fr'
                  ? 'Logo officiel AMANA TRAVEL en 3D — déplacez le curseur'
                  : 'Official AMANA TRAVEL 3D emblem — move cursor to inspect'}
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Promo Notice Strip */}
      {settings.promoNoticeActive && settings.promoNoticeAr && (
        <div className="bg-[#0B4232] border-y border-[#C8A24D]/35 text-[#FAF8F2]">
          <div className="max-w-7xl mx-auto px-5 md:px-6 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <p className="text-xs md:text-sm leading-relaxed text-[#FAF8F2]/95">
              {settings.promoNoticeAr}
            </p>
            <button
              onClick={() => scrollToSection('programs')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E5C97B] hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
            >
              تصفح العروض الحالية
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* TRAVEL PROGRAMS SECTION — Rich Editorial Cards opening Full Independent Pages */}
      <section id="programs" className="py-20 md:py-24 bg-[#FAF8F2]">
        <div className="max-w-7xl mx-auto px-5 md:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-bold tracking-wider text-[#9A7A2C] mb-2">
                {language === 'ar' ? 'أولوية الوكالة' : 'PROGRAMMES'}
              </p>
              <h2 className="text-3xl md:text-4xl font-extrabold text-[#06241B] leading-tight">
                {t.programsHeading}
              </h2>
              <p className="text-sm md:text-base text-[#4B6158] mt-3 leading-relaxed">
                {t.programsSub}
              </p>
            </div>

            {/* Dynamic filter bar */}
            <div className="flex flex-wrap items-center gap-2 border-b border-[#DED6C3] pb-2">
              {dynamicFilterTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    filter === tab.id
                      ? 'bg-[#0B4232] text-[#FAF8F2]'
                      : 'text-[#4B6158] hover:text-[#0B4232] hover:bg-[#EFEADE]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredPrograms.length === 0 ? (
            <div className="bg-white border border-[#E2DAC8] rounded-2xl p-10 text-center">
              <p className="text-base font-bold text-[#06241B] mb-2">
                لا توجد عروض منشورة حالياً ضمن هذه الفئة
              </p>
              <p className="text-sm text-[#4B6158] mb-5">
                يمكن للإدارة إضافة العروض السياحية الجديدة في أي وقت عبر لوحة التحكم وتظهر هنا فوراً.
              </p>
              <button
                onClick={() =>
                  openServiceBooking('program', 'استفسار عن عروض سياحية جديدة', {
                    الفئة: filter,
                  })
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B4232] text-[#FAF8F2] text-sm font-bold hover:bg-[#125B45] cursor-pointer"
              >
                إرسال طلب استفسار
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {filteredPrograms.map((program) => {
                const statusMeta = OFFER_STATUS_META[program.status];
                return (
                  <article
                    key={program.id}
                    className="group bg-white border border-[#E2DAC8] rounded-2xl overflow-hidden flex flex-col hover:border-[#C8A24D] transition-colors"
                  >
                    {/* Pure Clean Destination Photograph — Zero Text Overlay */}
                    <div
                      onClick={() => setActiveProgram(program)}
                      className="aspect-[4/3] w-full overflow-hidden bg-[#06241B] cursor-pointer"
                    >
                      <img
                        src={program.coverImage}
                        alt={localizedTitle(program)}
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    {/* Separate Structured Metadata Below Photograph */}
                    <div className="p-6 flex flex-col flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                        <span className="font-bold text-[#9A7A2C]">
                          {categoryLabel(program)}
                          {program.isFeatured ? ' · مميز' : ''}
                        </span>
                        {statusMeta && (
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${statusMeta.className}`}>
                            {language === 'fr' ? statusMeta.fr : language === 'en' ? statusMeta.en : statusMeta.ar}
                          </span>
                        )}
                      </div>

                      <h3
                        onClick={() => setActiveProgram(program)}
                        className="text-lg font-extrabold text-[#06241B] leading-snug group-hover:text-[#0B4232] cursor-pointer"
                      >
                        {localizedTitle(program)}
                      </h3>
                      {program.destinationAr && (
                        <p className="text-xs font-semibold text-[#7D5E18] mt-1">
                          {program.destinationAr}
                        </p>
                      )}
                      <p className="text-sm text-[#4B6158] mt-1.5 leading-relaxed">
                        {localizedSubtitle(program)}
                      </p>

                      <div className="mt-4 pt-4 border-t border-[#EFEADE] space-y-2 text-xs text-[#3F554C]">
                        {program.departureDate && (
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-[#9A7A2C] shrink-0" />
                            <span>{program.departureDate}</span>
                          </div>
                        )}
                        {program.durationAr && (
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-[#9A7A2C] shrink-0" />
                            <span>{program.durationAr}</span>
                          </div>
                        )}
                        {program.audienceNote && (
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-[#9A7A2C] shrink-0" />
                            <span>{program.audienceNote}</span>
                          </div>
                        )}
                        {program.availableSeats > 0 && (
                          <div className="flex items-center gap-2 font-semibold text-[#0B4232]">
                            <span>المقاعد المتاحة: {program.availableSeats}</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-5 pt-4 border-t border-[#EFEADE] flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[11px] text-[#6B7E76]">التسعيرة</p>
                          <p className="text-sm font-extrabold text-[#0B4232]">
                            {program.priceAmount > 0
                              ? formatDzd(program.priceAmount)
                              : program.priceLabel || 'عند التأكيد'}
                          </p>
                        </div>
                        <button
                          onClick={() => setActiveProgram(program)}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0B4232] text-[#FAF8F2] text-xs font-bold hover:bg-[#125B45] transition-colors cursor-pointer"
                        >
                          {t.viewDetails}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* DEDICATED LUXURY UMRAH & HAJJ SPOTLIGHT */}
      <section
        id="umrah-hajj"
        className="py-20 md:py-24 bg-[#06241B] text-[#FAF8F2] relative overflow-hidden"
      >
        <div className="absolute inset-0 islamic-lattice opacity-20 pointer-events-none" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 md:px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold tracking-wider text-[#E5C97B] mb-2">
              قسم ضيوف الرحمن
            </p>
            <h2 className="text-3xl md:text-4xl font-extrabold leading-tight">
              برامج العمرة وخدمات الحج
            </h2>
            <p className="text-sm md:text-base text-[#FAF8F2]/75 mt-3 leading-relaxed">
              بيانات موثقة من إعلان وكالة أمانة لخدمات الحج والعمرة (فرع تيارت)، مع فصل كامل بين تفاصيل العمرة المنشورة ومكتب التسجيل الرسمي للحج.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Umrah Reference Program Card */}
            <div className="lg:col-span-7 bg-[#0B3327] border border-[#C8A24D]/35 rounded-2xl overflow-hidden flex flex-col">
              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="md:col-span-5 relative min-h-[240px]">
                  <img
                    src={umrahProgram.coverImage}
                    alt={umrahProgram.titleAr}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                </div>
                <div className="md:col-span-7 p-6 md:p-7 space-y-4">
                  <p className="text-xs font-semibold text-[#E5C97B]">
                    عمرة · 16 يوماً / 15 ليلة · سجل مرجعي
                  </p>
                  <h3 className="text-2xl font-extrabold text-[#FAF8F2]">
                    {umrahProgram.hotelName}
                  </h3>
                  <p className="text-sm text-[#FAF8F2]/80 leading-relaxed">
                    {umrahProgram.hotelDistance} · {umrahProgram.departurePlaceAr}. رحلة مباشرة مع الخطوط الجوية الجزائرية مع التأمين الصحي والمزارات والإرشاد الديني.
                  </p>

                  {umrahProgram.roomPrices.length > 0 && (
                    <div className="grid grid-cols-2 gap-2.5 pt-2">
                      {umrahProgram.roomPrices.map((room) => (
                        <div
                          key={room.typeAr}
                          className="bg-[#06241B]/70 border border-[#C8A24D]/25 rounded-lg p-3"
                        >
                          <p className="text-xs text-[#FAF8F2]/75">{room.typeAr}</p>
                          <p className="text-sm font-bold text-[#E5C97B] font-mono-num mt-0.5">
                            {formatDzd(room.priceDzd)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="text-xs text-[#FAF8F2]/75 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-[#C8A24D] shrink-0" />
                    إمكانية إضافة وجبتي الفطور والعشاء بمكة مقابل 25.000 دج.
                  </p>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      onClick={() => setActiveProgram(umrahProgram)}
                      className="px-5 py-2.5 rounded-lg bg-[#C8A24D] text-[#06241B] text-sm font-extrabold hover:bg-[#E5C97B] transition-colors cursor-pointer"
                    >
                      عرض تفاصيل العمرة
                    </button>
                    <button
                      onClick={() => openProgramBooking(umrahProgram)}
                      className="px-5 py-2.5 rounded-lg border border-[#C8A24D]/50 text-[#FAF8F2] text-sm font-semibold hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      تسجيل مبدئي
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Hajj Independent Registration Desk */}
            <div className="lg:col-span-5 bg-[#092C21] border border-[#C8A24D]/30 rounded-2xl p-6 md:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <p className="text-xs font-semibold text-[#E5C97B]">
                  قسم الحج الرسمي · شفافية تامة
                </p>
                <h3 className="text-2xl font-extrabold text-[#FAF8F2]">
                  {hajjProgram.titleAr}
                </h3>
                <p className="text-sm text-[#FAF8F2]/80 leading-relaxed">
                  {hajjProgram.descriptionAr}
                </p>
                <ul className="space-y-2.5 text-sm text-[#FAF8F2]/85 pt-2">
                  {hajjProgram.included.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="text-[#C8A24D] font-bold mt-0.5">—</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-white/10 flex flex-wrap gap-3">
                <button
                  onClick={() => openProgramBooking(hajjProgram)}
                  className="px-5 py-2.5 rounded-lg bg-[#C8A24D] text-[#06241B] text-sm font-extrabold hover:bg-[#E5C97B] transition-colors cursor-pointer"
                >
                  فتح ملف استفسار الحج
                </button>
                <button
                  onClick={() => setActiveProgram(hajjProgram)}
                  className="px-5 py-2.5 rounded-lg border border-white/25 text-[#FAF8F2] text-sm font-semibold hover:bg-white/10 transition-colors cursor-pointer"
                >
                  التفاصيل والشروط
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10 SERVICES + INTERACTIVE FLIGHT/FERRY/HOTEL/CAR/VISA/INTL DESK */}
      <ServicesSection
        heading={t.servicesHeading}
        subtitle={t.servicesSub}
        onStartServiceBooking={openServiceBooking}
        onScrollToSection={scrollToSection}
      />

      {/* WHY CHOOSE AMANA TRAVEL — 7 Trust Pillars */}
      <section className="py-20 md:py-24 bg-[#F3EFE4] border-y border-[#E2DAC8]">
        <div className="max-w-7xl mx-auto px-5 md:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-28">
              <p className="text-xs font-bold tracking-wider text-[#9A7A2C]">
                قيم الوكالة
              </p>
              <h2 className="text-3xl md:text-4xl font-extrabold text-[#06241B] leading-tight">
                {t.whyHeading}
              </h2>
              <p className="text-sm md:text-base text-[#4B6158] leading-relaxed">
                لأن السفر يبدأ بالثقة، تعتمد وكالة أمانة فرع تيارت معايير واضحة في تنظيم الرحلات ومتابعة الحجوزات وتدقيق المدفوعات.
              </p>
              <div className="pt-2">
                <BrandMark variant="light" size="md" showText label="AMANA TRAVEL" />
              </div>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {WHY_PILLARS.map((pillar) => (
                <div
                  key={pillar.num}
                  className="border-t-2 border-[#C8A24D]/60 pt-4 pb-2"
                >
                  <span className="text-xs font-mono-num font-bold text-[#9A7A2C]">
                    {pillar.num}
                  </span>
                  <h3 className="text-lg font-extrabold text-[#06241B] mt-1">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#4B6158] mt-1.5 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* VERIFIED CUSTOMER REVIEWS — Strictly Approved Only */}
      <section className="py-20 md:py-24 bg-[#FAF8F2]">
        <div className="max-w-7xl mx-auto px-5 md:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold tracking-wider text-[#9A7A2C] mb-2">
                مصداقية حقيقية
              </p>
              <h2 className="text-3xl md:text-4xl font-extrabold text-[#06241B]">
                {t.reviewsHeading}
              </h2>
            </div>
            <button
              onClick={() => setPortalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#0B4232] text-[#0B4232] text-sm font-bold hover:bg-[#0B4232] hover:text-[#FAF8F2] transition-colors cursor-pointer self-start sm:self-auto"
            >
              <Star className="w-4 h-4" />
              {t.submitReview}
            </button>
          </div>

          {reviews.length === 0 ? (
            <div className="bg-white border border-[#E2DAC8] rounded-2xl p-8 md:p-10 text-center max-w-3xl mx-auto">
              <Star className="w-8 h-8 text-[#C8A24D] mx-auto mb-3" />
              <p className="text-sm md:text-base text-[#3F554C] leading-relaxed">
                {t.noReviewsYet}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-white border border-[#E2DAC8] rounded-2xl p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-1 text-[#C8A24D] mb-3">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < rev.rating ? 'fill-[#C8A24D]' : 'text-[#DED6C3]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-sm text-[#2A3E36] leading-relaxed">
                      “{rev.comment}”
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#EFEADE] text-xs">
                    <p className="font-bold text-[#06241B]">{rev.authorName}</p>
                    <p className="text-[#6B7E76] mt-0.5">{rev.programTitle}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* AGENCY & DESTINATIONS AUTHENTIC GALLERY */}
      <section id="gallery" className="py-20 md:py-24 bg-white border-t border-[#E2DAC8]">
        <div className="max-w-7xl mx-auto px-5 md:px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold tracking-wider text-[#9A7A2C] mb-2">
              صور أصلية موثقة
            </p>
            <h2 className="text-3xl md:text-4xl font-extrabold text-[#06241B]">
              {t.galleryHeading}
            </h2>
            <p className="text-sm md:text-base text-[#4B6158] mt-3">
              مقر وكالة أمانة بفرع تيارت، الشعار الرسمي، ومشاهد حقيقية من إعلانات الوجهات وبرامج العمرة.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
            {AGENCY_GALLERY.map((item, idx) => (
              <button
                key={item.url}
                onClick={() => setGalleryIndex(idx)}
                className="group rounded-xl overflow-hidden bg-[#FAF8F2] text-start border border-[#E2DAC8] hover:border-[#C8A24D] transition-colors cursor-pointer flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#06241B]">
                  <img
                    src={item.url}
                    alt={item.titleAr}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-3.5">
                  <p className="text-[11px] font-bold text-[#9A7A2C]">
                    {item.categoryAr}
                  </p>
                  <p className="text-xs font-bold text-[#06241B] line-clamp-1 mt-0.5">
                    {language === 'fr'
                      ? item.titleFr
                      : language === 'en'
                      ? item.titleEn
                      : item.titleAr}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT & INTERACTIVE GOOGLE MAP */}
      <section id="contact" className="py-20 md:py-24 bg-[#FAF8F2] border-t border-[#E2DAC8]">
        <div className="max-w-7xl mx-auto px-5 md:px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold tracking-wider text-[#9A7A2C] mb-2">
              فرع تيارت – الجزائر
            </p>
            <h2 className="text-3xl md:text-4xl font-extrabold text-[#06241B]">
              {t.contactHeading}
            </h2>
            <p className="text-sm md:text-base text-[#4B6158] mt-2">
              {agencyDisplayAddress}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Centralized Contacts Directory */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white border border-[#E2DAC8] rounded-2xl p-6 space-y-4">
                <div className="flex items-start gap-3 pb-4 border-b border-[#EFEADE]">
                  <MapPin className="w-5 h-5 text-[#9A7A2C] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-[#6B7E76]">العنوان الرسمي</p>
                    <p className="text-sm font-bold text-[#06241B] mt-0.5">
                      {agencyDisplayAddress}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 pb-4 border-b border-[#EFEADE]">
                  <Mail className="w-5 h-5 text-[#9A7A2C] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-[#6B7E76]">البريد الإلكتروني الرسمي</p>
                    <a
                      href={`mailto:${settings.email}`}
                      dir="ltr"
                      className="text-sm font-bold text-[#0B4232] hover:underline mt-0.5 block"
                    >
                      {settings.email}
                    </a>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-[#6B7E76]">أرقام التواصل الرسمية</p>
                  {settings.phones.map((ph) => (
                    <div
                      key={ph.number}
                      className="flex items-center justify-between gap-3 py-2 border-b border-[#F4F0E6] last:border-b-0"
                    >
                      <div className="min-w-0">
                        <p className="text-xs text-[#556B62] truncate">
                          {language === 'fr'
                            ? ph.labelFr
                            : language === 'en'
                            ? ph.labelEn
                            : ph.labelAr}
                        </p>
                        <a
                          href={`tel:${ph.number.replace(/\s+/g, '')}`}
                          dir="ltr"
                          className="text-sm font-bold text-[#06241B] font-mono-num hover:text-[#0B4232]"
                        >
                          {ph.number}
                        </a>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={`tel:${ph.number.replace(/\s+/g, '')}`}
                          className="p-2 rounded-lg bg-[#F3EFE4] text-[#0B4232] hover:bg-[#0B4232] hover:text-white transition-colors"
                          aria-label={`اتصال بـ ${ph.number}`}
                        >
                          <Phone className="w-4 h-4" />
                        </a>
                        {ph.isWhatsApp && (
                          <a
                            href={formatWhatsAppUrl(
                              ph.number,
                              'السلام عليكم، أود الاستفسار من وكالة أمانة فرع تيارت.'
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-lg bg-[#1F7A4D] text-white hover:bg-[#175F3C] transition-colors"
                            aria-label={`واتساب ${ph.number}`}
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${settings.mapLat},${settings.mapLng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0B4232] text-[#FAF8F2] text-sm font-bold hover:bg-[#125B45] transition-colors"
                >
                  <MapPin className="w-4 h-4" />
                  {t.openDirections}
                </a>
                {primaryWhatsAppUrl && (
                  <a
                    href={primaryWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1F7A4D] text-white text-sm font-bold hover:bg-[#175F3C] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {t.whatsappInquiry}
                  </a>
                )}
              </div>
            </div>

            {/* Interactive Google Map */}
            <div className="lg:col-span-7">
              <AgencyMap
                lat={settings.mapLat}
                lng={settings.mapLng}
                agencyName={agencyDisplayName}
                address={agencyDisplayAddress}
                language={language}
                heightClass="h-[440px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* QUIET LUXURY FOOTER */}
      <footer className="bg-[#041913] text-[#FAF8F2] border-t border-[#C8A24D]/30 no-print">
        <div className="max-w-7xl mx-auto px-5 md:px-6 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/10">
            <div className="md:col-span-5 space-y-4">
              <BrandMark variant="dark" size="lg" showText label={t.brandFull} />
              <p className="text-sm text-[#FAF8F2]/70 leading-relaxed max-w-sm">
                وكالة أمانة للسياحة والأسفار وخدمات الحج والعمرة – فرع تيارت. ثقة، مصداقية، وتنظيم متكامل لرحلاتكم داخل وخارج الوطن.
              </p>
              <PWAInstallButton label={t.installApp} compact />
            </div>

            <div className="md:col-span-3 space-y-3 text-sm">
              <h4 className="font-bold text-[#E5C97B] mb-3">روابط سريعة</h4>
              <div className="flex flex-col gap-2 text-[#FAF8F2]/75">
                <a href="#home" className="hover:text-[#E5C97B]">{t.navHome}</a>
                <a href="#programs" className="hover:text-[#E5C97B]">{t.navPrograms}</a>
                <a href="#umrah-hajj" className="hover:text-[#E5C97B]">{t.navUmrahHajj}</a>
                <a href="#services" className="hover:text-[#E5C97B]">{t.navServices}</a>
                <a href="#gallery" className="hover:text-[#E5C97B]">{t.galleryHeading}</a>
                <a href="#contact" className="hover:text-[#E5C97B]">{t.navContact}</a>
              </div>
            </div>

            <div className="md:col-span-4 space-y-3 text-sm">
              <h4 className="font-bold text-[#E5C97B] mb-3">بوابات الحساب</h4>
              <div className="flex flex-col gap-2.5 items-start">
                <button
                  onClick={() => setPortalOpen(true)}
                  className="text-[#FAF8F2]/80 hover:text-[#E5C97B] inline-flex items-center gap-2 cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#C8A24D]" />
                  {user ? t.myBookings : 'دخول الزبائن ومتابعة الحجوزات'}
                </button>
                <button
                  onClick={() => setAdminOpen(true)}
                  className="text-[#E5C97B] hover:text-white inline-flex items-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  لوحة الإدارة (خاص بالموظفين)
                </button>
                <p className="text-xs text-[#FAF8F2]/60 pt-2">
                  {agencyDisplayAddress}
                </p>
                <p dir="ltr" className="text-xs font-mono-num text-[#FAF8F2]/75">
                  {settings.primaryPhone} · {settings.email}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#FAF8F2]/55">
            <p>© {new Date().getFullYear()} {t.footerRights}</p>
            <p dir="ltr">AMANA TRAVEL · Tiaret, Algeria</p>
          </div>
        </div>
      </footer>

      {/* Floating Official WhatsApp Action Button */}
      {primaryWhatsAppUrl && (
        <a
          href={primaryWhatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="تواصل عبر واتساب"
          className="fixed bottom-5 start-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#1B7A4A] text-white shadow-lg border border-[#E5C97B]/40 hover:bg-[#14603A] transition-colors no-print"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="hidden sm:inline text-sm font-bold">واتساب</span>
        </a>
      )}

      {/* Offline Indicator */}
      <OfflineIndicator />

      {/* Gallery Lightbox Modal */}
      {galleryIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setGalleryIndex(null)}
        >
          <div
            className="relative max-w-4xl w-full flex flex-col items-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setGalleryIndex(null)}
              className="self-end p-2 rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={AGENCY_GALLERY[galleryIndex].url}
              alt={AGENCY_GALLERY[galleryIndex].titleAr}
              className="max-h-[75vh] w-auto rounded-xl object-contain border border-[#C8A24D]/35"
            />
            <div className="flex items-center justify-between w-full text-white px-2">
              <button
                onClick={() =>
                  setGalleryIndex(
                    (galleryIndex - 1 + AGENCY_GALLERY.length) % AGENCY_GALLERY.length
                  )
                }
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                aria-label="السابق"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="text-center px-3">
                <p className="text-xs text-[#E5C97B]">
                  {AGENCY_GALLERY[galleryIndex].categoryAr}
                </p>
                <p className="text-sm font-bold mt-0.5">
                  {AGENCY_GALLERY[galleryIndex].titleAr}
                </p>
              </div>
              <button
                onClick={() =>
                  setGalleryIndex((galleryIndex + 1) % AGENCY_GALLERY.length)
                }
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                aria-label="التالي"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Independent Program Detail Modal */}
      {activeProgram && (
        <ProgramDetailModal
          program={activeProgram}
          settings={settings}
          language={language}
          reviews={reviews}
          onClose={() => setActiveProgram(null)}
          onBookProgram={openProgramBooking}
        />
      )}

      {/* 3-Step Booking & Payment Proof Modal */}
      {bookingModal.open && (
        <BookingModal
          user={user}
          onSignIn={signInWithGoogle}
          settings={settings}
          program={bookingModal.program}
          initialBookingType={bookingModal.bookingType}
          initialRoomType={bookingModal.roomType}
          initialHalfBoard={bookingModal.halfBoard}
          initialServiceDetails={bookingModal.serviceDetails}
          initialTitle={bookingModal.title}
          onClose={() =>
            setBookingModal({ open: false, program: null, bookingType: 'program' })
          }
          onBookingCreated={() => {
            // Customer can track booking inside Customer Portal
          }}
        />
      )}

      {/* Customer Portal Modal */}
      {portalOpen && (
        <CustomerPortal
          user={user}
          authReady={authReady}
          settings={settings}
          programs={programs}
          onSignIn={signInWithGoogle}
          onSignOut={signOutUser}
          onPrintVoucher={(bk) => setVoucherBooking(bk)}
          onClose={() => setPortalOpen(false)}
        />
      )}

      {/* Role-Protected Admin Dashboard */}
      {adminOpen && (
        <AdminDashboard
          user={user}
          authReady={authReady}
          staffRole={staffRole}
          staffName={staffName}
          settings={settings}
          programs={programs}
          onSignIn={signInWithGoogle}
          onSignOut={signOutUser}
          onPrintVoucher={(bk) => setVoucherBooking(bk)}
          onRefreshPublic={() => void loadPublicData()}
          onClose={() => setAdminOpen(false)}
        />
      )}

      {/* Printable RTL Official Voucher / Receipt */}
      {voucherBooking && (
        <PrintableVoucher
          booking={voucherBooking}
          settings={settings}
          onClose={() => setVoucherBooking(null)}
        />
      )}
    </div>
  );
}
