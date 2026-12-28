import { DEFAULT_AGENCY_SETTINGS, INITIAL_PROGRAMS } from './seedData';
import type {
  AgencySettings,
  AuditLog,
  Booking,
  FinancialTransaction,
  PaymentReceipt,
  Review,
  StaffMember,
  TravelProgram,
} from '../types';

export const DEMO_ADMIN_EMAIL = 'demo@amanatravel.com';
export const DEMO_ADMIN_PASS = 'Demo123456';
export const DEMO_STORAGE_KEY = 'amana_demo_sandbox_v1';

// Clean inline SVG receipt preview for demo payment verification testing
const DEMO_RECEIPT_SVG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="320" viewBox="0 0 520 320">
    <rect width="520" height="320" fill="#FAF8F2" rx="16"/>
    <rect x="18" y="18" width="484" height="284" fill="#FFFFFF" stroke="#C8A24D" stroke-width="2" rx="12"/>
    <rect x="18" y="18" width="484" height="58" fill="#06241B" rx="12"/>
    <text x="260" y="54" text-anchor="middle" fill="#E5C97B" font-family="Arial, sans-serif" font-size="18" font-weight="bold">DEMO RECEIPT — CCP / BARIDIMOB</text>
    <text x="480" y="114" text-anchor="end" fill="#06241B" font-family="Arial, sans-serif" font-size="15" font-weight="bold">وصل دفع تجريبي للمعاينة فقط</text>
    <text x="480" y="148" text-anchor="end" fill="#334A41" font-family="Arial, sans-serif" font-size="14">رقم المرجع: DEMO-CCP-784512</text>
    <text x="480" y="178" text-anchor="end" fill="#334A41" font-family="Arial, sans-serif" font-size="14">المبلغ المصرّح به: 229,000 دج</text>
    <text x="480" y="208" text-anchor="end" fill="#334A41" font-family="Arial, sans-serif" font-size="14">التاريخ: 2026-12-26</text>
    <text x="260" y="264" text-anchor="middle" fill="#8A6208" font-family="Arial, sans-serif" font-size="13" font-weight="bold">بيانات وهمية تجريبية — معزولة تماماً عن حساب الوكالة الحقيقي</text>
  </svg>`
)}`;

export interface DemoSandboxState {
  bookings: Booking[];
  programs: TravelProgram[];
  transactions: FinancialTransaction[];
  reviews: Review[];
  staff: StaffMember[];
  auditLogs: AuditLog[];
  receipts: Record<string, PaymentReceipt[]>;
  settings: AgencySettings;
}

export function createInitialDemoSandbox(): DemoSandboxState {
  const today = new Date();
  const fmt = (daysAgo: number) => {
    const d = new Date(today.getTime() - daysAgo * 86400000);
    return d.toISOString().slice(0, 10);
  };

  const demoPrograms: TravelProgram[] = INITIAL_PROGRAMS.map((p, idx) => ({
    ...p,
    id: `demo-${p.id}`,
    slug: `demo-${p.slug}`,
    availableSeats: idx === 0 ? 35 : idx === 1 ? 48 : idx === 2 ? 40 : idx === 3 ? 30 : 20,
    isDemoData: true,
    createdAt: fmt(30 - idx * 3),
    updatedAt: fmt(5),
  }));

  demoPrograms.push({
    id: 'demo-istanbul-family-spring',
    slug: 'demo-istanbul-family-spring',
    category: 'international',
    destinationAr: 'إسطنبول – تركيا (تجريبي)',
    status: 'available',
    titleAr: 'رحلة سياحية إلى إسطنبول — 7 أيام / 6 ليالي (تجريبي)',
    titleFr: 'Séjour Istanbul — 7 jours (Démo)',
    titleEn: 'Istanbul Holiday — 7 Days (Demo)',
    subtitleAr: 'فندق 4 نجوم مع فطور الصباح وزيارات منظمة (عرض تجريبي)',
    subtitleFr: 'Hôtel 4* avec petit-déjeuner (Démo)',
    subtitleEn: '4-star hotel with breakfast (Demo)',
    descriptionAr:
      'عرض تجريبي وهمي لمعاينة إدارة الرحلات الخارجية داخل لوحة التحكم. يمكن تعديل السعر والصور والمقاعد أو حذفه بحرية تامة دون التأثير على الموقع الحقيقي.',
    departureDate: '15 مارس 2027',
    returnDate: '22 مارس 2027',
    bookingDeadline: '01 مارس 2027',
    durationAr: '7 أيام / 6 ليالي',
    departurePlaceAr: 'مطار الجزائر العاصمة',
    transportAr: 'رحلة جوية مباشرة + نقل سياحي خاص',
    hotelName: 'فندق تجريبي 4 نجوم – السلطان أحمد',
    hotelDistance: 'قريب من المعالم التاريخية',
    priceLabel: '148.000 دج للشخص',
    priceAmount: 148000,
    totalPriceAmount: 0,
    availableSeats: 25,
    audienceNote: 'عرض تجريبي للعائلات والأفراد',
    termsAr: 'هذا عرض تجريبي معزول للمعاينة فقط داخل لوحة الإدارة.',
    paymentTermsAr: 'تسبيق 30% تجريبي لتأكيد الحجز.',
    requiredDocumentsAr: 'جواز سفر ساري المفعول لمدة 6 أشهر على الأقل.',
    coverImage: '/assets/destinations/algiers-casbah.jpg',
    videoUrl: '',
    roomPrices: [
      { typeAr: 'غرفة ثلاثية', typeFr: 'Triple', typeEn: 'Triple', beds: 3, priceDzd: 148000, label: '148.000 دج' },
      { typeAr: 'غرفة ثنائية', typeFr: 'Double', typeEn: 'Double', beds: 2, priceDzd: 162000, label: '162.000 دج' },
    ],
    optionalExtras: [],
    included: ['تذكرة الطيران ذهاباً وإياباً', 'الإقامة مع فطور الصباح', 'جولات سياحية مع مرشد'],
    excluded: ['مصاريف شخصية وتذاكر الدخول الاختيارية'],
    itinerary: [
      { phase: 'اليوم 1', titleAr: 'الوصول والاستقبال', detailsAr: 'الانتقال إلى الفندق واستلام الغرف.' },
      { phase: 'اليوم 2', titleAr: 'جولة المعالم التاريخية', detailsAr: 'زيارة الساحات والمعالم التراثية.' },
    ],
    highlights: ['فندق 4 نجوم', 'جولات يومية منظمة'],
    contactPhones: ['040 76 77 64'],
    gallery: [{ url: '/assets/destinations/algiers-casbah.jpg', captionAr: 'صورة تجريبية للمعرض' }],
    isPublished: true,
    isFeatured: true,
    sortOrder: 6,
    isDemoData: true,
    createdAt: fmt(4),
    updatedAt: fmt(1),
  });

  const bookings: Booking[] = [
    {
      id: 'demo-bk-1',
      bookingNumber: 'DMN-2026-10421',
      userId: 'demo-user-1',
      programId: demoPrograms[0].id,
      programTitle: demoPrograms[0].titleAr,
      bookingType: 'umrah',
      customerName: 'محمد أمين بن علي',
      customerEmail: 'm.benali@example.com',
      customerPhone: '0550 11 22 33',
      documentNumber: 'P1029384',
      travelersCount: 2,
      roomType: 'غرفة رباعية',
      halfBoard: true,
      totalAmount: 508000,
      paidAmount: 250000,
      paymentMethod: 'ccp',
      paymentReference: 'DEMO-CCP-442190',
      paymentDate: fmt(2),
      hasReceipt: true,
      status: 'UNDER_REVIEW',
      notes: 'طلب غرفة هادئة قريبة من المصعد (حجز تجريبي).',
      adminNotes: '',
      isDemoData: true,
      createdAt: fmt(2),
      updatedAt: fmt(1),
    },
    {
      id: 'demo-bk-2',
      bookingNumber: 'DMN-2026-10422',
      userId: 'demo-user-2',
      programId: demoPrograms[0].id,
      programTitle: demoPrograms[0].titleAr,
      bookingType: 'umrah',
      customerName: 'فاطمة الزهراء قادري',
      customerEmail: 'f.kadri@example.com',
      customerPhone: '0661 44 55 66',
      documentNumber: 'P4491023',
      travelersCount: 1,
      roomType: 'غرفة خماسية',
      halfBoard: false,
      totalAmount: 219000,
      paidAmount: 219000,
      paymentMethod: 'cash',
      paymentReference: 'DEMO-CASH-09',
      paymentDate: fmt(6),
      hasReceipt: false,
      status: 'CONFIRMED',
      notes: 'تم الدفع نقداً في المكتب (تجريبي).',
      adminNotes: 'ملف مكتمل ومؤكد.',
      isDemoData: true,
      createdAt: fmt(7),
      updatedAt: fmt(5),
    },
    {
      id: 'demo-bk-3',
      bookingNumber: 'DMN-2026-10423',
      userId: 'demo-user-3',
      programId: demoPrograms[1].id,
      programTitle: demoPrograms[1].titleAr,
      bookingType: 'program',
      customerName: 'يوسف بوزيد',
      customerEmail: 'y.bouzid@example.com',
      customerPhone: '0770 33 44 55',
      documentNumber: 'CN882104',
      travelersCount: 4,
      roomType: '',
      halfBoard: false,
      totalAmount: 16000,
      paidAmount: 16000,
      paymentMethod: 'baridimob',
      paymentReference: 'DEMO-BM-9901',
      paymentDate: fmt(4),
      hasReceipt: false,
      status: 'CONFIRMED',
      notes: 'عائلة مكونة من أب وأم وطفلين (تجريبي).',
      adminNotes: 'تم تثبيت المقاعد الأربعة.',
      isDemoData: true,
      createdAt: fmt(5),
      updatedAt: fmt(4),
    },
    {
      id: 'demo-bk-4',
      bookingNumber: 'DMN-2026-10424',
      userId: 'demo-user-4',
      programId: demoPrograms[2].id,
      programTitle: demoPrograms[2].titleAr,
      bookingType: 'program',
      customerName: 'خديجة منصوري',
      customerEmail: 'k.mansouri@example.com',
      customerPhone: '0552 77 88 99',
      documentNumber: 'CN551290',
      travelersCount: 3,
      roomType: 'تذكرة شخص واحد (ذهاب وإياب)',
      halfBoard: false,
      totalAmount: 3000,
      paidAmount: 0,
      paymentMethod: 'pending',
      paymentReference: '',
      paymentDate: fmt(1),
      hasReceipt: false,
      status: 'NEW',
      notes: 'نقطة الصعود من حي الرحمة (تجريبي).',
      adminNotes: '',
      isDemoData: true,
      createdAt: fmt(1),
      updatedAt: fmt(1),
    },
    {
      id: 'demo-bk-5',
      bookingNumber: 'DMN-2026-10425',
      userId: 'demo-user-5',
      programId: demoPrograms[5].id,
      programTitle: demoPrograms[5].titleAr,
      bookingType: 'program',
      customerName: 'عبد الرحمن سعيدي',
      customerEmail: 'a.saidi@example.com',
      customerPhone: '0662 12 34 56',
      documentNumber: 'P9982341',
      travelersCount: 2,
      roomType: 'غرفة ثنائية',
      halfBoard: false,
      totalAmount: 324000,
      paidAmount: 100000,
      paymentMethod: 'ccp',
      paymentReference: 'DEMO-CCP-33812',
      paymentDate: fmt(3),
      hasReceipt: false,
      status: 'PAYMENT_PENDING',
      notes: 'تم دفع التسبيق الأولي (تجريبي).',
      adminNotes: 'بانتظار استكمال الباقي قبل المغادرة.',
      isDemoData: true,
      createdAt: fmt(3),
      updatedAt: fmt(2),
    },
    {
      id: 'demo-bk-6',
      bookingNumber: 'DMN-2026-10426',
      userId: 'demo-user-6',
      programId: 'flight-service',
      programTitle: 'تذكرة طيران الجزائر — باريس',
      bookingType: 'flight',
      customerName: 'سارة بلقاسم',
      customerEmail: 's.belkacem@example.com',
      customerPhone: '0771 98 76 54',
      documentNumber: 'P7761230',
      travelersCount: 1,
      roomType: 'الدرجة الاقتصادية',
      halfBoard: false,
      totalAmount: 58000,
      paidAmount: 58000,
      paymentMethod: 'cash',
      paymentReference: 'DEMO-FLT-12',
      paymentDate: fmt(12),
      hasReceipt: false,
      status: 'COMPLETED',
      notes: 'رحلة ذهاب وإياب (تجريبي).',
      adminNotes: 'تم إصدار التذكرة.',
      isDemoData: true,
      createdAt: fmt(14),
      updatedAt: fmt(10),
    },
    {
      id: 'demo-bk-7',
      bookingNumber: 'DMN-2026-10427',
      userId: 'demo-user-7',
      programId: demoPrograms[3].id,
      programTitle: demoPrograms[3].titleAr,
      bookingType: 'program',
      customerName: 'كريم درويش',
      customerEmail: 'k.derouiche@example.com',
      customerPhone: '0554 22 33 44',
      documentNumber: 'CN331199',
      travelersCount: 2,
      roomType: '',
      halfBoard: false,
      totalAmount: 0,
      paidAmount: 0,
      paymentMethod: 'pending',
      paymentReference: '',
      paymentDate: fmt(1),
      hasReceipt: false,
      status: 'PENDING',
      notes: 'استفسار عن موعد رحلة ندرومة القادمة (تجريبي).',
      adminNotes: '',
      isDemoData: true,
      createdAt: fmt(1),
      updatedAt: fmt(1),
    },
    {
      id: 'demo-bk-8',
      bookingNumber: 'DMN-2026-10428',
      userId: 'demo-user-8',
      programId: 'hotel-service',
      programTitle: 'حجز فندق — وهران 3 ليالي',
      bookingType: 'hotel',
      customerName: 'نادية حمزاوي',
      customerEmail: 'n.hamzaoui@example.com',
      customerPhone: '0665 77 11 22',
      documentNumber: 'CN901122',
      travelersCount: 2,
      roomType: 'غرفة مزدوجة',
      halfBoard: true,
      totalAmount: 42000,
      paidAmount: 42000,
      paymentMethod: 'baridimob',
      paymentReference: 'DEMO-HTL-88',
      paymentDate: fmt(8),
      hasReceipt: false,
      status: 'CONFIRMED',
      notes: 'إطلالة بحرية إن أمكن (تجريبي).',
      adminNotes: 'تم تأكيد الحجز لدى الفندق.',
      isDemoData: true,
      createdAt: fmt(9),
      updatedAt: fmt(8),
    },
  ];

  const receipts: Record<string, PaymentReceipt[]> = {
    'demo-bk-1': [
      {
        id: 'demo-rcp-1',
        bookingId: 'demo-bk-1',
        userId: 'demo-user-1',
        paymentMethod: 'ccp',
        reference: 'DEMO-CCP-784512',
        paymentDate: fmt(2),
        amountClaimed: 229000,
        imageDataUrl: DEMO_RECEIPT_SVG,
        reviewStatus: 'UNDER_REVIEW',
        createdAt: fmt(2),
      },
    ],
  };

  const transactions: FinancialTransaction[] = [
    {
      id: 'demo-tx-1',
      type: 'payment',
      amount: 219000,
      category: 'عمرة',
      description: 'دفع كامل لحجز العمرة DMN-2026-10422 — فاطمة الزهراء قادري',
      bookingId: 'demo-bk-2',
      bookingNumber: 'DMN-2026-10422',
      customerName: 'فاطمة الزهراء قادري',
      paymentMethod: 'cash',
      reference: 'DEMO-CASH-09',
      date: fmt(6),
      recordedByUid: 'demo-admin',
      recordedByName: 'حساب تجريبي',
      isDemoData: true,
    },
    {
      id: 'demo-tx-2',
      type: 'payment',
      amount: 250000,
      category: 'عمرة',
      description: 'تسبيق حجز العمرة DMN-2026-10421 — محمد أمين بن علي',
      bookingId: 'demo-bk-1',
      bookingNumber: 'DMN-2026-10421',
      customerName: 'محمد أمين بن علي',
      paymentMethod: 'ccp',
      reference: 'DEMO-CCP-442190',
      date: fmt(2),
      recordedByUid: 'demo-admin',
      recordedByName: 'حساب تجريبي',
      isDemoData: true,
    },
    {
      id: 'demo-tx-3',
      type: 'payment',
      amount: 100000,
      category: 'رحلات خارجية',
      description: 'تسبيق رحلة إسطنبول DMN-2026-10425',
      bookingId: 'demo-bk-5',
      bookingNumber: 'DMN-2026-10425',
      customerName: 'عبد الرحمن سعيدي',
      paymentMethod: 'ccp',
      reference: 'DEMO-CCP-33812',
      date: fmt(3),
      recordedByUid: 'demo-admin',
      recordedByName: 'حساب تجريبي',
      isDemoData: true,
    },
    {
      id: 'demo-tx-4',
      type: 'income',
      amount: 58000,
      category: 'تذاكر طيران',
      description: 'إصدار تذكرة الجزائر – باريس DMN-2026-10426',
      bookingId: 'demo-bk-6',
      bookingNumber: 'DMN-2026-10426',
      customerName: 'سارة بلقاسم',
      paymentMethod: 'cash',
      reference: 'DEMO-FLT-12',
      date: fmt(12),
      recordedByUid: 'demo-admin',
      recordedByName: 'حساب تجريبي',
      isDemoData: true,
    },
    {
      id: 'demo-tx-5',
      type: 'payment',
      amount: 42000,
      category: 'حجز فنادق',
      description: 'دفع حجز فندق وهران DMN-2026-10428',
      bookingId: 'demo-bk-8',
      bookingNumber: 'DMN-2026-10428',
      customerName: 'نادية حمزاوي',
      paymentMethod: 'baridimob',
      reference: 'DEMO-HTL-88',
      date: fmt(8),
      recordedByUid: 'demo-admin',
      recordedByName: 'حساب تجريبي',
      isDemoData: true,
    },
    {
      id: 'demo-tx-6',
      type: 'expense',
      amount: 85000,
      category: 'حافلات ونقل',
      description: 'كراء حافلة سياحية مكيفة للرحلات الداخلية (مصروف تجريبي)',
      bookingId: '',
      bookingNumber: '',
      customerName: '',
      paymentMethod: 'cash',
      reference: 'DEMO-EXP-01',
      date: fmt(5),
      recordedByUid: 'demo-admin',
      recordedByName: 'حساب تجريبي',
      isDemoData: true,
    },
    {
      id: 'demo-tx-7',
      type: 'expense',
      amount: 32000,
      category: 'تسيير ومصاريف عامة',
      description: 'مصاريف إعلانات ومطبوعات ترويجية (تجريبي)',
      bookingId: '',
      bookingNumber: '',
      customerName: '',
      paymentMethod: 'bank',
      reference: 'DEMO-EXP-02',
      date: fmt(10),
      recordedByUid: 'demo-admin',
      recordedByName: 'حساب تجريبي',
      isDemoData: true,
    },
  ];

  const reviews: Review[] = [
    {
      id: 'demo-rev-1',
      userId: 'demo-user-2',
      authorName: 'فاطمة الزهراء قادري (تجريبي)',
      programId: demoPrograms[0].id,
      programTitle: demoPrograms[0].titleAr,
      rating: 5,
      comment: 'تنظيم ممتاز ومرافقة طيبة طيلة أيام العمرة. مثال تجريبي لمعاينة قسم التقييمات.',
      approved: true,
      createdAt: fmt(4),
    },
    {
      id: 'demo-rev-2',
      userId: 'demo-user-3',
      authorName: 'يوسف بوزيد (تجريبي)',
      programId: demoPrograms[1].id,
      programTitle: demoPrograms[1].titleAr,
      rating: 5,
      comment: 'رحلة عائلية جميلة ومريحة إلى الجزائر العاصمة. (تقييم تجريبي)',
      approved: true,
      createdAt: fmt(3),
    },
    {
      id: 'demo-rev-3',
      userId: 'demo-user-4',
      authorName: 'خديجة منصوري (تجريبي)',
      programId: demoPrograms[2].id,
      programTitle: demoPrograms[2].titleAr,
      rating: 4,
      comment: 'أجواء رائعة في الغابة، بانتظار موافقة الإدارة للنشر. (تقييم تجريبي معلق)',
      approved: false,
      createdAt: fmt(1),
    },
  ];

  const staff: StaffMember[] = [
    {
      email: 'finance.demo@amanatravel.com',
      name: 'ياسين بن عمر (تجريبي)',
      role: 'finance',
      active: true,
      createdAt: fmt(20),
    },
    {
      email: 'bookings.demo@amanatravel.com',
      name: 'أمين مرابط (تجريبي)',
      role: 'bookings',
      active: true,
      createdAt: fmt(18),
    },
    {
      email: 'reception.demo@amanatravel.com',
      name: 'سلمى عابد (تجريبي)',
      role: 'reception',
      active: true,
      createdAt: fmt(15),
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'demo-log-1',
      action: 'اعتماد دفع',
      entityType: 'booking',
      entityId: 'demo-bk-2',
      actorUid: 'demo-admin',
      actorName: 'حساب تجريبي',
      actorRole: 'director',
      details: 'DMN-2026-10422 — تأكيد دفع 219.000 دج (تجريبي)',
      createdAt: fmt(6),
    },
    {
      id: 'demo-log-2',
      action: 'إضافة عرض جديد',
      entityType: 'program',
      entityId: 'demo-istanbul-family-spring',
      actorUid: 'demo-admin',
      actorName: 'حساب تجريبي',
      actorRole: 'bookings',
      details: 'نشر رحلة إسطنبول التجريبية',
      createdAt: fmt(4),
    },
    {
      id: 'demo-log-3',
      action: 'تسجيل مصروف',
      entityType: 'transaction',
      entityId: 'demo-tx-6',
      actorUid: 'demo-admin',
      actorName: 'حساب تجريبي',
      actorRole: 'finance',
      details: 'كراء حافلة سياحية — 85.000 دج (تجريبي)',
      createdAt: fmt(5),
    },
  ];

  return {
    bookings,
    programs: demoPrograms,
    transactions,
    reviews,
    staff,
    auditLogs,
    receipts,
    settings: {
      ...DEFAULT_AGENCY_SETTINGS,
      ccpAccount: 'DEMO-00000000-00',
      baridiMobRip: '00799999000000000000',
      paymentNotesAr: 'بيانات دفع وهمية خاصة بوضع المعاينة التجريبي فقط.',
    },
  };
}

export function loadDemoSandbox(): DemoSandboxState {
  try {
    const raw = sessionStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoSandboxState;
      if (parsed && Array.isArray(parsed.bookings) && Array.isArray(parsed.programs)) {
        return parsed;
      }
    }
  } catch {
    // Ignore corrupted session storage
  }
  const fresh = createInitialDemoSandbox();
  saveDemoSandbox(fresh);
  return fresh;
}

export function saveDemoSandbox(state: DemoSandboxState): void {
  try {
    sessionStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in sandbox
  }
}

export function clearDemoSandbox(): void {
  try {
    sessionStorage.removeItem(DEMO_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
