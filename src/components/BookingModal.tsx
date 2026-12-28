import React, { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { formatDzd } from '../data/seedData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { compressReceiptImage, generateBookingNumber } from '../lib/imageUtils';
import type {
  AgencySettings,
  Booking,
  BookingType,
  PaymentMethod,
  TravelProgram,
} from '../types';
import { BrandMark } from './BrandMark';

interface BookingModalProps {
  user: User | null;
  onSignIn: () => Promise<User | null>;
  settings: AgencySettings;
  program?: TravelProgram | null;
  initialBookingType?: BookingType;
  initialRoomType?: string;
  initialHalfBoard?: boolean;
  initialServiceDetails?: Record<string, string | number | boolean>;
  initialTitle?: string;
  onClose: () => void;
  onBookingCreated: (booking: Booking) => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  user,
  onSignIn,
  settings,
  program,
  initialBookingType = 'program',
  initialRoomType = '',
  initialHalfBoard = false,
  initialServiceDetails,
  initialTitle,
  onClose,
  onBookingCreated,
}) => {
  const [step, setStep] = useState<'details' | 'payment' | 'done'>('details');
  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [documentNumber, setDocumentNumber] = useState('');
  const [travelersCount, setTravelersCount] = useState(1);
  const [roomType, setRoomType] = useState(
    initialRoomType || program?.roomPrices?.[0]?.typeAr || ''
  );
  const [halfBoard, setHalfBoard] = useState(initialHalfBoard);
  const [notes, setNotes] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [receiptDataUrl, setReceiptDataUrl] = useState('');
  const [receiptUploading, setReceiptUploading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);

  const selectedRoom = program?.roomPrices?.find((r) => r.typeAr === roomType);
  const mealUnit =
    halfBoard && program?.optionalExtras?.[0] ? program.optionalExtras[0].priceDzd : 0;
  const unitPrice = selectedRoom?.priceDzd ?? program?.priceAmount ?? 0;
  const totalAmount = unitPrice > 0 ? (unitPrice + mealUnit) * travelersCount : 0;

  const bookingTitle =
    initialTitle || program?.titleAr || 'طلب حجز سياحي لدى وكالة أمانة';
  const effectiveType: BookingType = program
    ? program.category === 'umrah'
      ? 'umrah'
      : program.category === 'hajj'
      ? 'hajj'
      : 'program'
    : initialBookingType;

  const handleReceiptChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setReceiptUploading(true);
    try {
      const compressed = await compressReceiptImage(file);
      setReceiptDataUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل وصل الدفع.');
    } finally {
      setReceiptUploading(false);
    }
  };

  const handleSubmit = async () => {
    setError('');
    let activeUser = user;
    if (!activeUser) {
      activeUser = await onSignIn();
      if (!activeUser) {
        setError('يرجى تسجيل الدخول بحساب Google لإرسال طلب الحجز وحفظه في حسابك.');
        return;
      }
      if (!customerEmail && activeUser.email) setCustomerEmail(activeUser.email);
      if (!customerName && activeUser.displayName) setCustomerName(activeUser.displayName);
    }

    if (customerName.trim().length < 2) {
      setError('يرجى إدخال الاسم الكامل.');
      setStep('details');
      return;
    }
    if (customerPhone.trim().length < 6) {
      setError('يرجى إدخال رقم هاتف صحيح للتواصل.');
      setStep('details');
      return;
    }

    setSubmitting(true);
    const bookingId = `bk-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const bookingNumber = generateBookingNumber();
    const hasReceipt = Boolean(receiptDataUrl && paymentMethod !== 'cash');
    const status = hasReceipt
      ? 'UNDER_REVIEW'
      : paymentMethod === 'cash'
      ? 'PAYMENT_PENDING'
      : 'NEW';

    const payload: Record<string, unknown> = {
      bookingNumber,
      userId: activeUser.uid,
      programId: program?.id || 'custom-service',
      programTitle: bookingTitle.slice(0, 200),
      bookingType: effectiveType,
      customerName: customerName.trim().slice(0, 140),
      customerEmail: (customerEmail || activeUser.email || '').trim().slice(0, 160),
      customerPhone: customerPhone.trim().slice(0, 40),
      documentNumber: documentNumber.trim().slice(0, 60),
      travelersCount: Math.max(1, Math.min(60, Number(travelersCount) || 1)),
      roomType: roomType.slice(0, 80),
      halfBoard,
      totalAmount,
      paidAmount: 0, // Strictly zero until finance officer verifies manually
      paymentMethod,
      paymentReference: paymentReference.trim().slice(0, 100),
      paymentDate: paymentDate.slice(0, 40),
      hasReceipt,
      status,
      serviceDetails: initialServiceDetails || {},
      notes: notes.trim().slice(0, 1000),
      adminNotes: '',
      isDemoData: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'bookings', bookingId), payload);
    } catch (err) {
      setSubmitting(false);
      handleFirestoreError(err, OperationType.CREATE, `bookings/${bookingId}`);
    }

    // Store compressed receipt proof in dedicated subcollection (never auto-confirms)
    if (hasReceipt) {
      const receiptId = `rcp-${Date.now()}`;
      try {
        await setDoc(doc(db, 'bookings', bookingId, 'receipts', receiptId), {
          bookingId,
          userId: activeUser.uid,
          paymentMethod: paymentMethod === 'pending' ? 'ccp' : paymentMethod,
          reference: (paymentReference.trim() || `REF-${bookingNumber}`).slice(0, 100),
          paymentDate: paymentDate.slice(0, 40),
          amountClaimed: totalAmount,
          imageDataUrl: receiptDataUrl,
          reviewStatus: 'UNDER_REVIEW',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        setSubmitting(false);
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `bookings/${bookingId}/receipts/${receiptId}`
        );
      }
    }

    // Notification for customer
    const notifId = `ntf-${Date.now()}`;
    try {
      await setDoc(doc(db, 'notifications', notifId), {
        userId: activeUser.uid,
        title: `تم استلام طلب الحجز ${bookingNumber}`,
        message: hasReceipt
          ? 'تم إرفاق وصل الدفع ويبقى الطلب قيد المراجعة حتى تتحقق الإدارة المالية منه.'
          : 'سيتم التواصل معك من فريق وكالة أمانة لتأكيد التفاصيل والدفع.',
        bookingNumber,
        read: false,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.error('Notification write failed:', err);
    }

    const doneBooking: Booking = {
      id: bookingId,
      bookingNumber,
      userId: activeUser.uid,
      programId: program?.id || 'custom-service',
      programTitle: bookingTitle,
      bookingType: effectiveType,
      customerName: customerName.trim(),
      customerEmail: (customerEmail || activeUser.email || '').trim(),
      customerPhone: customerPhone.trim(),
      documentNumber: documentNumber.trim(),
      travelersCount,
      roomType,
      halfBoard,
      totalAmount,
      paidAmount: 0,
      paymentMethod,
      paymentReference: paymentReference.trim(),
      paymentDate,
      hasReceipt,
      status,
      serviceDetails: initialServiceDetails,
      notes: notes.trim(),
      adminNotes: '',
      isDemoData: false,
    };

    setCreatedBooking(doneBooking);
    onBookingCreated(doneBooking);
    setSubmitting(false);
    setStep('done');
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white text-[#12211B] rounded-2xl max-w-2xl w-full overflow-hidden border border-[#C8A24D]/40 my-auto">
        {/* Header */}
        <div className="bg-[#06241B] text-[#FAF8F2] px-6 py-4 flex items-center justify-between gap-4 border-b border-[#C8A24D]/30">
          <div className="flex items-center gap-3">
            <BrandMark variant="dark" size="sm" />
            <div>
              <h2 className="font-bold text-base">
                {step === 'done' ? 'تم إرسال طلب الحجز بنجاح' : 'نموذج الحجز الإلكتروني'}
              </h2>
              <p className="text-xs text-[#E5C97B] truncate max-w-[260px] sm:max-w-md">
                {bookingTitle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-xl bg-[#FAE6E6] text-[#8F1D1D] text-sm font-medium">
              {error}
            </div>
          )}

          {!user && step !== 'done' && (
            <div className="p-4 rounded-xl bg-[#FAF8F2] border border-[#C8A24D]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-[#334A41] leading-relaxed">
                لربط الحجز بحسابك ومتابعة حالته وإشعاراته بشكل آمن، يرجى تسجيل الدخول بحساب Google.
              </div>
              <button
                onClick={() => void onSignIn()}
                className="px-4 py-2 rounded-lg bg-[#0B4232] text-[#FAF8F2] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#125B45]"
              >
                تسجيل الدخول بـ Google
              </button>
            </div>
          )}

          {step === 'details' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1.5">
                    الاسم الكامل *
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="الاسم واللقب"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm focus:outline-none focus:border-[#0B4232]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1.5">
                    رقم الهاتف *
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0779 14 15 45"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm text-right focus:outline-none focus:border-[#0B4232]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1.5">
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm text-right focus:outline-none focus:border-[#0B4232]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1.5">
                    عدد المسافرين *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={travelersCount}
                    onChange={(e) => setTravelersCount(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num focus:outline-none focus:border-[#0B4232]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#334A41] mb-1.5">
                  رقم جواز السفر / بطاقة التعريف (اختياري)
                </label>
                <input
                  type="text"
                  value={documentNumber}
                  onChange={(e) => setDocumentNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num focus:outline-none focus:border-[#0B4232]"
                />
              </div>

              {program?.roomPrices && program.roomPrices.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#334A41] mb-1.5">
                      نوع الغرفة
                    </label>
                    <select
                      value={roomType}
                      onChange={(e) => setRoomType(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm focus:outline-none focus:border-[#0B4232]"
                    >
                      {program.roomPrices.map((r) => (
                        <option key={r.typeAr} value={r.typeAr}>
                          {r.typeAr} — {r.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  {program.optionalExtras && program.optionalExtras.length > 0 && (
                    <label className="flex items-center gap-2.5 mt-6 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={halfBoard}
                        onChange={(e) => setHalfBoard(e.target.checked)}
                        className="accent-[#0B4232] w-4 h-4"
                      />
                      <span>
                        {program.optionalExtras[0].titleAr} (+{formatDzd(program.optionalExtras[0].priceDzd)})
                      </span>
                    </label>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#334A41] mb-1.5">
                  ملاحظات أو استفسارات إضافية
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="أضف أي متطلبات عائلية أو استفسار عن الموعد..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm focus:outline-none focus:border-[#0B4232]"
                />
              </div>

              <div className="flex items-center justify-between bg-[#FAF8F2] rounded-xl p-4 border border-[#E2DAC8]">
                <span className="text-sm font-medium text-[#334A41]">المبلغ الإجمالي المقدر</span>
                <span className="text-xl font-mono-num font-extrabold text-[#0B4232]">
                  {totalAmount > 0 ? formatDzd(totalAmount) : 'يُحدد من الإدارة'}
                </span>
              </div>

              <button
                onClick={() => {
                  if (customerName.trim().length < 2 || customerPhone.trim().length < 6) {
                    setError('يرجى إدخال الاسم الكامل ورقم هاتف صالح قبل المتابعة.');
                    return;
                  }
                  setError('');
                  setStep('payment');
                }}
                className="w-full py-3 rounded-xl bg-[#0B4232] text-[#FAF8F2] font-bold text-sm hover:bg-[#125B45] transition-colors cursor-pointer"
              >
                متابعة إلى اختيار طريقة الدفع
              </button>
            </div>
          )}

          {step === 'payment' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'cash', label: 'الدفع نقداً في الوكالة' },
                  { id: 'ccp', label: 'تحويل CCP' },
                  { id: 'baridimob', label: 'تحويل BaridiMob' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id as PaymentMethod)}
                    className={`p-3.5 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      paymentMethod === m.id
                        ? 'bg-[#06241B] text-[#E5C97B] border-[#C8A24D]'
                        : 'bg-[#FAF8F2] text-[#12211B] border-[#E2DAC8] hover:border-[#C8A24D]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 shrink-0" />
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>

              {/* Official Agency Payment Accounts */}
              <div className="bg-[#FAF8F2] border border-[#C8A24D]/40 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex items-center gap-2 font-bold text-[#06241B]">
                  <ShieldCheck className="w-4 h-4 text-[#0B4232]" />
                  <span>بيانات الدفع الرسمية للوكالة</span>
                </div>
                <p className="text-xs text-[#334A41] leading-relaxed">{settings.paymentNotesAr}</p>
                {paymentMethod === 'ccp' && (
                  <div className="pt-2 border-t border-[#E2DAC8] text-xs space-y-1">
                    <p>
                      <span className="font-semibold">اسم الحساب:</span> {settings.ccpName}
                    </p>
                    <p>
                      <span className="font-semibold">رقم حساب CCP:</span>{' '}
                      <span className="font-mono-num font-bold text-[#0B4232]">
                        {settings.ccpAccount || 'لم يُدخل بعد من المدير — يُرجى الاتصال بالوكالة قبل التحويل'}
                      </span>
                    </p>
                  </div>
                )}
                {paymentMethod === 'baridimob' && (
                  <div className="pt-2 border-t border-[#E2DAC8] text-xs space-y-1">
                    <p>
                      <span className="font-semibold">رقم RIP / BaridiMob:</span>{' '}
                      <span className="font-mono-num font-bold text-[#0B4232]">
                        {settings.baridiMobRip || 'لم يُدخل بعد من المدير — يُرجى الاتصال بالوكالة قبل التحويل'}
                      </span>
                    </p>
                  </div>
                )}
              </div>

              {paymentMethod !== 'cash' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1.5">
                        مرجع عملية الدفع (إن تم الدفع)
                      </label>
                      <input
                        type="text"
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        placeholder="رقم الوصل أو العملية"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num focus:outline-none focus:border-[#0B4232]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1.5">
                        تاريخ الدفع
                      </label>
                      <input
                        type="date"
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num focus:outline-none focus:border-[#0B4232]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#334A41] mb-1.5">
                      رفع صورة وصل الدفع (اختياري الآن — يبقى قيد المراجعة الإدارية)
                    </label>
                    <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#C8A24D]/60 rounded-xl p-5 bg-[#FAF8F2] cursor-pointer hover:bg-[#F1ECE0]/60 transition-colors">
                      <Upload className="w-6 h-6 text-[#0B4232] mb-2" />
                      <span className="text-xs font-semibold text-[#0B4232]">
                        {receiptUploading ? 'جارٍ ضغط وتجهيز الصورة...' : 'اضغط لاختيار صورة الوصل'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleReceiptChange(e)}
                        className="hidden"
                      />
                    </label>
                    {receiptDataUrl && (
                      <div className="mt-3 relative rounded-xl overflow-hidden border border-[#E2DAC8] max-h-48">
                        <img
                          src={receiptDataUrl}
                          alt="معاينة وصل الدفع"
                          className="w-full h-48 object-contain bg-[#FAF8F2]"
                        />
                        <button
                          type="button"
                          onClick={() => setReceiptDataUrl('')}
                          className="absolute top-2 left-2 p-1 rounded-full bg-black/70 text-white cursor-pointer"
                          aria-label="حذف الوصل"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="p-3 rounded-lg bg-[#F5EFE0] text-[#7D5E18] text-xs leading-relaxed">
                تنبيه شفافية: رفع صورة الوصل لا يُعد تأكيداً تلقائياً للدفع. يبقى طلبك في حالة
                <strong> قيد المراجعة (UNDER_REVIEW) </strong>
                حتى تتحقق الإدارة المالية من العملية وتوافق عليها.
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep('details')}
                  className="px-5 py-3 rounded-xl border border-[#D8D0BE] text-sm font-semibold hover:bg-[#FAF8F2] cursor-pointer"
                >
                  رجوع
                </button>
                <button
                  type="button"
                  disabled={submitting || receiptUploading}
                  onClick={() => void handleSubmit()}
                  className="flex-1 py-3 rounded-xl bg-[#0B4232] text-[#FAF8F2] font-bold text-sm hover:bg-[#125B45] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? 'جارٍ حفظ الحجز...' : 'تأكيد وإرسال طلب الحجز'}
                </button>
              </div>
            </div>
          )}

          {step === 'done' && createdBooking && (
            <div className="text-center py-4 space-y-5">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#DCF2E8] text-[#0A5A37] flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-[#06241B]">
                  تم تسجيل طلبك في قاعدة بيانات الوكالة
                </h3>
                <p className="text-sm text-[#556B62] mt-1">
                  احتفظ برقم الحجز التالي لمتابعة حالة طلبك في أي وقت:
                </p>
              </div>
              <div className="inline-block px-6 py-3 rounded-xl bg-[#06241B] text-[#E5C97B] font-mono-num text-xl font-bold tracking-wider">
                {createdBooking.bookingNumber}
              </div>
              <p className="text-xs text-[#334A41] max-w-md mx-auto leading-relaxed">
                {createdBooking.hasReceipt
                  ? 'تم استلام وصل الدفع وهو الآن في حالة «قيد المراجعة» بانتظار تحقق المسؤول المالي.'
                  : 'سيتم التواصل معك من طرف موظف الحجوزات لتأكيد التوفر وطريقة الدفع.'}
              </p>
              <button
                onClick={onClose}
                className="px-8 py-3 rounded-xl bg-[#0B4232] text-[#FAF8F2] text-sm font-bold hover:bg-[#125B45] cursor-pointer"
              >
                العودة إلى الموقع
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
