export type Language = 'ar' | 'fr' | 'en';

export type StaffRole = 'director' | 'finance' | 'reception' | 'bookings';

export type ProgramCategory =
  | 'umrah'
  | 'hajj'
  | 'domestic'
  | 'international'
  | 'family'
  | 'group'
  | 'individual'
  | 'hotel'
  | 'flight'
  | 'ferry'
  | 'visa'
  | 'transport'
  | 'custom';

export type ProgramStatus =
  | 'reference'
  | 'available'
  | 'draft'
  | 'paused'
  | 'completed'
  | 'soon'
  | 'archived';

export type BookingType =
  | 'program'
  | 'umrah'
  | 'hajj'
  | 'flight'
  | 'ferry'
  | 'hotel'
  | 'car'
  | 'visa';

export type BookingStatus =
  | 'NEW'
  | 'PENDING'
  | 'PAYMENT_PENDING'
  | 'UNDER_REVIEW'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'COMPLETED'
  | 'CANCELLED';

export type PaymentMethod = 'cash' | 'ccp' | 'baridimob' | 'pending';

export interface AgencyPhone {
  number: string;
  labelAr: string;
  labelFr: string;
  labelEn: string;
  isWhatsApp: boolean;
}

export interface AgencySettings {
  agencyNameAr: string;
  agencyNameFr: string;
  agencyNameEn: string;
  addressAr: string;
  addressFr: string;
  email: string;
  primaryPhone: string;
  whatsappNumber: string;
  phones: AgencyPhone[];
  mapLat: number;
  mapLng: number;
  ccpAccount: string;
  ccpName: string;
  baridiMobRip: string;
  paymentNotesAr: string;
  promoNoticeAr: string;
  promoNoticeActive: boolean;
  updatedAt?: string;
}

export interface RoomPrice {
  typeAr: string;
  typeFr: string;
  typeEn: string;
  beds: number;
  priceDzd: number;
  label: string;
}

export interface OptionalExtra {
  titleAr: string;
  titleFr: string;
  titleEn: string;
  priceDzd: number;
}

export interface ItineraryStep {
  phase: string;
  titleAr: string;
  titleFr?: string;
  titleEn?: string;
  detailsAr: string;
}

export interface GalleryItem {
  url: string;
  captionAr: string;
  captionFr?: string;
  captionEn?: string;
}

export interface TravelProgram {
  id: string;
  slug: string;
  category: ProgramCategory;
  customCategoryLabelAr?: string;
  destinationAr?: string;
  status: ProgramStatus;
  titleAr: string;
  titleFr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleFr: string;
  subtitleEn: string;
  descriptionAr: string;
  departureDate: string;
  returnDate: string;
  bookingDeadline?: string;
  durationAr: string;
  departurePlaceAr: string;
  transportAr: string;
  hotelName: string;
  hotelDistance: string;
  priceLabel: string;
  priceAmount: number;
  totalPriceAmount?: number;
  availableSeats: number;
  audienceNote: string;
  termsAr: string;
  paymentTermsAr?: string;
  requiredDocumentsAr?: string;
  coverImage: string;
  videoUrl: string;
  roomPrices: RoomPrice[];
  optionalExtras: OptionalExtra[];
  included: string[];
  excluded: string[];
  itinerary: ItineraryStep[];
  highlights: string[];
  contactPhones: string[];
  gallery: GalleryItem[];
  isPublished: boolean;
  isFeatured?: boolean;
  sortOrder: number;
  isDemoData: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Booking {
  id: string;
  bookingNumber: string;
  userId: string;
  programId: string;
  programTitle: string;
  bookingType: BookingType;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  documentNumber: string;
  travelersCount: number;
  roomType: string;
  halfBoard: boolean;
  totalAmount: number;
  paidAmount: number;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  paymentDate: string;
  hasReceipt: boolean;
  status: BookingStatus;
  serviceDetails?: Record<string, string | number | boolean>;
  notes: string;
  adminNotes: string;
  isDemoData: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaymentReceipt {
  id: string;
  bookingId: string;
  userId: string;
  paymentMethod: 'cash' | 'ccp' | 'baridimob';
  reference: string;
  paymentDate: string;
  amountClaimed: number;
  imageDataUrl: string;
  reviewStatus: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  createdAt?: string;
}

export interface FinancialTransaction {
  id: string;
  type: 'income' | 'expense' | 'payment';
  amount: number;
  category: string;
  description: string;
  bookingId: string;
  bookingNumber: string;
  customerName: string;
  paymentMethod: 'cash' | 'ccp' | 'baridimob' | 'bank' | 'other';
  reference: string;
  date: string;
  recordedByUid: string;
  recordedByName: string;
  isDemoData: boolean;
  createdAt?: string;
}

export interface Review {
  id: string;
  userId: string;
  authorName: string;
  programId: string;
  programTitle: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAt?: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  bookingNumber: string;
  read: boolean;
  createdAt?: string;
}

export interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  details: string;
  createdAt?: string;
}

export interface StaffMember {
  email: string;
  name: string;
  role: StaffRole;
  active: boolean;
  uid?: string;
  createdAt?: string;
  updatedAt?: string;
}
