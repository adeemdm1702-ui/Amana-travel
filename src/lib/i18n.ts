import type { Language } from '../types';

export interface Dictionary {
  brandShort: string;
  brandFull: string;
  brandBranch: string;
  navHome: string;
  navPrograms: string;
  navUmrahHajj: string;
  navServices: string;
  navContact: string;
  ctaBook: string;
  ctaExplore: string;
  ctaContact: string;
  myBookings: string;
  adminPortal: string;
  signIn: string;
  signOut: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  servicesHeading: string;
  servicesSub: string;
  programsHeading: string;
  programsSub: string;
  whyHeading: string;
  reviewsHeading: string;
  galleryHeading: string;
  contactHeading: string;
  referenceNote: string;
  whatsappInquiry: string;
  viewDetails: string;
  openDirections: string;
  all: string;
  umrahHajj: string;
  domestic: string;
  family: string;
  international: string;
  footerRights: string;
  installApp: string;
  noReviewsYet: string;
  submitReview: string;
}

export const TRANSLATIONS: Record<Language, Dictionary> = {
  ar: {
    brandShort: 'أمانة',
    brandFull: 'أمانة للسياحة والأسفار',
    brandBranch: 'فرع تيارت – الجزائر',
    navHome: 'الرئيسية',
    navPrograms: 'البرامج',
    navUmrahHajj: 'العمرة والحج',
    navServices: 'الخدمات',
    navContact: 'تواصل معنا',
    ctaBook: 'احجز رحلتك',
    ctaExplore: 'اكتشف برامجنا',
    ctaContact: 'تواصل معنا',
    myBookings: 'حجوزاتي',
    adminPortal: 'لوحة الإدارة',
    signIn: 'تسجيل الدخول',
    signOut: 'تسجيل الخروج',
    heroEyebrow: 'وكالة أمانة للسياحة والأسفار · فرع تيارت',
    heroTitle: 'معنا.. رحلتك أكثر راحة وأمان',
    heroSubtitle:
      'أمانة.. ثقة.. وراحة سفر. نرافقكم في رحلات الحج والعمرة، السياحة الداخلية والخارجية، تذاكر الطيران والبواخر، حجوزات الفنادق والتأشيرات من قلب مدينة تيارت.',
    servicesHeading: 'خدماتنا السياحية المتكاملة',
    servicesSub: 'عشرة مسارات متخصصة تغطي كافة احتياجات المسافر والعائلة بأعلى معايير الدقة والمتابعة.',
    programsHeading: 'البرامج السياحية وبرامج الحج والعمرة',
    programsSub:
      'كل برنامج يمتلك صفحة متكاملة بتفاصيله وصوره الأصلية وأسعاره وشروطه. التواريخ المنشورة سابقاً تُعرض كسجلات مرجعية حتى تؤكد الإدارة مواعيدها القادمة.',
    whyHeading: 'لماذا تختار وكالة أمانة؟',
    reviewsHeading: 'آراء وتجارب الزبائن',
    galleryHeading: 'معرض الوكالة والوجهات',
    contactHeading: 'موقع الوكالة ومعلومات الاتصال',
    referenceNote: 'سجل مرجعي قابل للتحديث — التوفر يؤكد من الإدارة',
    whatsappInquiry: 'استفسار عبر واتساب',
    viewDetails: 'عرض التفاصيل الكاملة',
    openDirections: 'فتح الاتجاهات في خرائط Google',
    all: 'الكل',
    umrahHajj: 'العمرة والحج',
    domestic: 'داخلية وتراث',
    family: 'عائلية',
    international: 'خارجية',
    footerRights: 'جميع الحقوق محفوظة لوكالة أمانة للسياحة والأسفار – فرع تيارت.',
    installApp: 'تثبيت التطبيق',
    noReviewsYet: 'لا توجد تقييمات معتمدة للعرض بعد. تُراجع جميع التقييمات من طرف الإدارة قبل نشرها لضمان المصداقية.',
    submitReview: 'أضف تقييمك',
  },
  fr: {
    brandShort: 'AMANA',
    brandFull: 'AMANA TRAVEL',
    brandBranch: 'Agence de Tiaret – Algérie',
    navHome: 'Accueil',
    navPrograms: 'Programmes',
    navUmrahHajj: 'Omra & Hajj',
    navServices: 'Services',
    navContact: 'Contact',
    ctaBook: 'Réserver',
    ctaExplore: 'Découvrir',
    ctaContact: 'Nous contacter',
    myBookings: 'Mes réservations',
    adminPortal: 'Administration',
    signIn: 'Connexion',
    signOut: 'Déconnexion',
    heroEyebrow: 'AMANA TRAVEL · Agence de Tiaret',
    heroTitle: 'Votre voyage en toute confiance et sérénité',
    heroSubtitle:
      'Omra & Hajj, excursions nationales et voyages internationaux, billetterie aérienne et maritime, hôtels et visas depuis notre agence de Tiaret.',
    servicesHeading: 'Nos services de voyage complets',
    servicesSub: 'Dix pôles spécialisés pour accompagner les voyageurs et les familles à chaque étape.',
    programsHeading: 'Programmes touristiques, Omra & Hajj',
    programsSub:
      'Chaque programme dispose d’une page détaillée avec ses visuels officiels, son itinéraire et ses tarifs. Les dates passées restent archivées comme références.',
    whyHeading: 'Pourquoi choisir AMANA TRAVEL ?',
    reviewsHeading: 'Avis vérifiés de nos clients',
    galleryHeading: 'Galerie de l’agence et destinations',
    contactHeading: 'Localisation & contact',
    referenceNote: 'Archive de référence — disponibilité confirmée par la direction',
    whatsappInquiry: 'WhatsApp',
    viewDetails: 'Voir le programme complet',
    openDirections: 'Itinéraire Google Maps',
    all: 'Tous',
    umrahHajj: 'Omra & Hajj',
    domestic: 'National & Patrimoine',
    family: 'Familles',
    international: 'International',
    footerRights: 'Tous droits réservés — AMANA TRAVEL, agence de Tiaret.',
    installApp: 'Installer l’app',
    noReviewsYet: 'Aucun avis approuvé pour le moment. Chaque avis est vérifié par l’agence avant publication.',
    submitReview: 'Laisser un avis',
  },
  en: {
    brandShort: 'AMANA',
    brandFull: 'AMANA TRAVEL',
    brandBranch: 'Tiaret Branch – Algeria',
    navHome: 'Home',
    navPrograms: 'Programs',
    navUmrahHajj: 'Umrah & Hajj',
    navServices: 'Services',
    navContact: 'Contact',
    ctaBook: 'Book Trip',
    ctaExplore: 'Explore Programs',
    ctaContact: 'Contact Us',
    myBookings: 'My Bookings',
    adminPortal: 'Admin Portal',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    heroEyebrow: 'AMANA TRAVEL · Tiaret Branch',
    heroTitle: 'Travel with Trust, Comfort, and Peace of Mind',
    heroSubtitle:
      'Umrah & Hajj, domestic & international tours, flights, ferry tickets, hotel reservations, car rentals, and visas from Tiaret, Algeria.',
    servicesHeading: 'Comprehensive Travel Services',
    servicesSub: 'Ten dedicated travel divisions supporting individuals and families from booking to return.',
    programsHeading: 'Travel, Umrah & Hajj Programs',
    programsSub:
      'Each program includes a full detail view with authentic imagery, itineraries, pricing, and booking terms. Published past dates are kept as reference records.',
    whyHeading: 'Why Choose AMANA TRAVEL?',
    reviewsHeading: 'Verified Customer Reviews',
    galleryHeading: 'Agency & Destinations Gallery',
    contactHeading: 'Location & Contact Information',
    referenceNote: 'Reference record — live availability confirmed by management',
    whatsappInquiry: 'WhatsApp Inquiry',
    viewDetails: 'View Full Program',
    openDirections: 'Open in Google Maps',
    all: 'All',
    umrahHajj: 'Umrah & Hajj',
    domestic: 'Domestic & Heritage',
    family: 'Family Trips',
    international: 'International',
    footerRights: 'All rights reserved — AMANA TRAVEL Tiaret.',
    installApp: 'Install App',
    noReviewsYet: 'No approved reviews yet. Every review is verified by management before publication.',
    submitReview: 'Submit Review',
  },
};
