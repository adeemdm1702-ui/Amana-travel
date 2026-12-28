import React, { useEffect, useState } from 'react';
import { Bell, LogOut, Printer, Star, Upload, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { BOOKING_TYPE_LABELS, formatDzd, STATUS_META } from '../data/seedData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { compressReceiptImage } from '../lib/imageUtils';
import type {
  AgencySettings,
  Booking,
  NotificationItem,
  TravelProgram,
} from '../types';
import { BrandMark } from './BrandMark';

interface CustomerPortalProps {
  user: User | null;
  authReady: boolean;
  settings: AgencySettings;
  programs: TravelProgram[];
  onSignIn: () => Promise<User | null>;
  onSignOut: () => Promise<void>;
  onPrintVoucher: (booking: Booking) => void;
  onClose: () => void;
}

export const CustomerPortal: React.FC<CustomerPortalProps> = ({
  user,
  authReady,
  settings,
  programs,
  onSignIn,
  onSignOut,
  onPrintVoucher,
  onClose,
}) => {
  const [tab, setTab] = useState<'bookings' | 'notifications' | 'review'>('bookings');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [uploadBookingId, setUploadBookingId] = useState<string | null>(null);
  const [payMethod, setPayMethod] = useState<'ccp' | 'baridimob' | 'cash'>('ccp');
  const [payRef, setPayRef] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [receiptImg, setReceiptImg] = useState('');
  const [busyMsg, setBusyMsg] = useState('');

  // Review state
  const [revProgramId, setRevProgramId] = useState(programs[0]?.id || 'agency');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revMsg, setRevMsg] = useState('');

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) {
      setBookings([]);
      setNotifications([]);
      return;
    }

    const qBookings = query(
      collection(db, 'bookings'),
      where('userId', '==', uid),
      limit(40)
    );
    const unsubB = onSnapshot(
      qBookings,
      (snap) => {
        const list: Booking[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }));
        list.sort((a, b) => (b.bookingNumber > a.bookingNumber ? 1 : -1));
        setBookings(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'bookings')
    );

    const qNotif = query(
      collection(db, 'notifications'),
      where('userId', '==', uid),
      limit(30)
    );
    const unsubN = onSnapshot(
      qNotif,
      (snap) => {
        const list: NotificationItem[] = [];
        snap.forEach((d) =>
          list.push({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) })
        );
        setNotifications(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    return () => {
      unsubB();
      unsubN();
    };
  }, [authReady, uid]);

  const handleUploadReceipt = async (booking: Booking) => {
    if (!user) return;
    if (!payRef.trim()) {
      setBusyMsg('يرجى إدخال رقم مرجع الدفع.');
      return;
    }
    setBusyMsg('جارٍ إرسال إثبات الدفع للمراجعة...');
    try {
      const receiptId = `rcp-${Date.now()}`;
      await setDoc(doc(db, 'bookings', booking.id, 'receipts', receiptId), {
        bookingId: booking.id,
        userId: user.uid,
        paymentMethod: payMethod,
        reference: payRef.trim().slice(0, 100),
        paymentDate: payDate.slice(0, 40),
        amountClaimed: booking.totalAmount || 0,
        imageDataUrl: receiptImg,
        reviewStatus: 'UNDER_REVIEW',
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'bookings', booking.id), {
        paymentMethod: payMethod,
        paymentReference: payRef.trim().slice(0, 100),
        paymentDate: payDate.slice(0, 40),
        hasReceipt: true,
        status: 'UNDER_REVIEW',
        updatedAt: serverTimestamp(),
      });
      setUploadBookingId(null);
      setPayRef('');
      setReceiptImg('');
      setBusyMsg('تم إرسال الوصل وهو الآن قيد المراجعة الإدارية.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `bookings/${booking.id}/receipts`);
    }
  };

  const handleSubmitReview = async () => {
    if (!user) return;
    if (revComment.trim().length < 5) {
      setRevMsg('يرجى كتابة تعليق لا يقل عن 5 أحرف.');
      return;
    }
    const prog = programs.find((p) => p.id === revProgramId);
    const revId = `rev-${Date.now()}`;
    try {
      await setDoc(doc(db, 'reviews', revId), {
        userId: user.uid,
        authorName: (user.displayName || user.email?.split('@')[0] || 'عميل').slice(0, 100),
        programId: revProgramId,
        programTitle: (prog?.titleAr || 'وكالة أمانة تيارت').slice(0, 160),
        rating: revRating,
        comment: revComment.trim().slice(0, 800),
        approved: false,
        createdAt: serverTimestamp(),
      });
      setRevComment('');
      setRevMsg('شكراً لك! تم إرسال تقييمك وسيظهر في الموقع بعد مراجعة الإدارة واعتماده.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reviews/${revId}`);
    }
  };

  const markRead = async (item: NotificationItem) => {
    if (item.read) return;
    try {
      await updateDoc(doc(db, 'notifications', item.id), { read: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${item.id}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#FAF8F2] text-[#12211B] rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-[#C8A24D]/40">
        {/* Header */}
        <div className="bg-[#06241B] text-[#FAF8F2] px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandMark variant="dark" size="sm" />
            <div>
              <h2 className="font-bold text-base">بوابة العميل وحجوزاتي</h2>
              <p className="text-xs text-[#E5C97B]">
                {user ? user.email : 'سجل الدخول لمتابعة طلباتك وإشعاراتك'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <button
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 text-xs hover:bg-white/10 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                خروج
              </button>
            )}
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 cursor-pointer" aria-label="إغلاق">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {!user ? (
            <div className="bg-white border border-[#E2DAC8] rounded-2xl p-10 text-center space-y-4">
              <h3 className="text-xl font-bold text-[#06241B]">تسجيل الدخول إلى حسابك</h3>
              <p className="text-sm text-[#556B62] max-w-md mx-auto">
                سجّل الدخول بحساب Google لمتابعة جميع حجوزاتك، رفع وصولات الدفع (CCP / BaridiMob)، طباعة وصل الحجز، وإضافة تقييمك.
              </p>
              <button
                onClick={() => void onSignIn()}
                className="px-6 py-3 rounded-xl bg-[#0B4232] text-[#FAF8F2] text-sm font-bold hover:bg-[#125B45] cursor-pointer"
              >
                تسجيل الدخول بواسطة Google
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-2 p-1 bg-white border border-[#E2DAC8] rounded-xl">
                <button
                  onClick={() => setTab('bookings')}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
                    tab === 'bookings' ? 'bg-[#0B4232] text-[#FAF8F2]' : 'text-[#334A41] hover:bg-[#FAF8F2]'
                  }`}
                >
                  حجوزاتي ({bookings.length})
                </button>
                <button
                  onClick={() => setTab('notifications')}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
                    tab === 'notifications' ? 'bg-[#0B4232] text-[#FAF8F2]' : 'text-[#334A41] hover:bg-[#FAF8F2]'
                  }`}
                >
                  <Bell className="w-4 h-4" />
                  الإشعارات ({notifications.filter((n) => !n.read).length})
                </button>
                <button
                  onClick={() => setTab('review')}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
                    tab === 'review' ? 'bg-[#0B4232] text-[#FAF8F2]' : 'text-[#334A41] hover:bg-[#FAF8F2]'
                  }`}
                >
                  <Star className="w-4 h-4" />
                  أضف تقييمك
                </button>
              </div>

              {busyMsg && (
                <div className="p-3 rounded-lg bg-[#E8F1EE] text-[#0B4232] text-sm font-medium">
                  {busyMsg}
                </div>
              )}

              {tab === 'bookings' && (
                <div className="space-y-4">
                  {bookings.length === 0 ? (
                    <div className="bg-white border border-[#E2DAC8] rounded-xl p-8 text-center text-sm text-[#556B62]">
                      لا توجد حجوزات مسجلة في حسابك حتى الآن.
                    </div>
                  ) : (
                    bookings.map((bk) => {
                      const st = STATUS_META[bk.status] ?? {
                        ar: bk.status,
                        className: 'bg-[#FAF8F2] text-[#334A41]',
                      };
                      const canAttachReceipt =
                        ['NEW', 'PENDING', 'PAYMENT_PENDING'].includes(bk.status);
                      return (
                        <div
                          key={bk.id}
                          className="bg-white border border-[#E2DAC8] rounded-2xl p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="text-xs font-mono-num text-[#7D5E18] font-bold">
                                {bk.bookingNumber} · {BOOKING_TYPE_LABELS[bk.bookingType]?.ar}
                              </p>
                              <h4 className="font-bold text-base text-[#06241B] mt-0.5">
                                {bk.programTitle}
                              </h4>
                            </div>
                            <span className={`px-3 py-1 rounded-md text-xs font-bold ${st.className}`}>
                              {st.ar}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2 border-t border-[#F1ECE0]">
                            <div>
                              <span className="text-[#556B62] block">المسافرون</span>
                              <span className="font-mono-num font-bold">{bk.travelersCount}</span>
                            </div>
                            <div>
                              <span className="text-[#556B62] block">الإجمالي المقدر</span>
                              <span className="font-mono-num font-bold">
                                {bk.totalAmount > 0 ? formatDzd(bk.totalAmount) : 'قيد التسعير'}
                              </span>
                            </div>
                            <div>
                              <span className="text-[#556B62] block">المؤكد / المقبوض</span>
                              <span className="font-mono-num font-bold text-[#0A5A37]">
                                {formatDzd(bk.paidAmount || 0)}
                              </span>
                            </div>
                            <div>
                              <span className="text-[#556B62] block">طريقة الدفع</span>
                              <span className="font-bold">{bk.paymentMethod.toUpperCase()}</span>
                            </div>
                          </div>

                          {bk.adminNotes && (
                            <p className="text-xs bg-[#FAF8F2] p-3 rounded-lg text-[#334A41]">
                              <strong>رد الإدارة: </strong>{bk.adminNotes}
                            </p>
                          )}

                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              onClick={() => onPrintVoucher(bk)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#0B4232]/25 text-xs font-semibold text-[#0B4232] hover:bg-[#0B4232]/5 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              طباعة وصل الحجز
                            </button>
                            {canAttachReceipt && (
                              <button
                                onClick={() =>
                                  setUploadBookingId(uploadBookingId === bk.id ? null : bk.id)
                                }
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C8A24D] text-[#06241B] text-xs font-bold hover:bg-[#E5C97B] cursor-pointer"
                              >
                                <Upload className="w-3.5 h-3.5" />
                                رفع إثبات الدفع (CCP / BaridiMob)
                              </button>
                            )}
                          </div>

                          {uploadBookingId === bk.id && (
                            <div className="mt-3 p-4 rounded-xl bg-[#FAF8F2] border border-[#C8A24D]/40 space-y-3">
                              <p className="text-xs text-[#334A41]">
                                CCP: <span className="font-mono-num font-bold">{settings.ccpAccount || 'يُحدد من الإدارة'}</span>
                                {' · '}
                                BaridiMob: <span className="font-mono-num font-bold">{settings.baridiMobRip || 'يُحدد من الإدارة'}</span>
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <select
                                  value={payMethod}
                                  onChange={(e) => setPayMethod(e.target.value as 'ccp' | 'baridimob' | 'cash')}
                                  className="px-3 py-2 rounded-lg border border-[#D8D0BE] bg-white text-xs"
                                >
                                  <option value="ccp">CCP</option>
                                  <option value="baridimob">BaridiMob</option>
                                  <option value="cash">نقداً في الوكالة</option>
                                </select>
                                <input
                                  placeholder="رقم المرجع *"
                                  value={payRef}
                                  onChange={(e) => setPayRef(e.target.value)}
                                  className="px-3 py-2 rounded-lg border border-[#D8D0BE] bg-white text-xs font-mono-num"
                                />
                                <input
                                  type="date"
                                  value={payDate}
                                  onChange={(e) => setPayDate(e.target.value)}
                                  className="px-3 py-2 rounded-lg border border-[#D8D0BE] bg-white text-xs font-mono-num"
                                />
                              </div>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={async (e) => {
                                  const f = e.target.files?.[0];
                                  if (!f) return;
                                  try {
                                    setReceiptImg(await compressReceiptImage(f));
                                  } catch (err) {
                                    setBusyMsg(err instanceof Error ? err.message : 'خطأ في الصورة');
                                  }
                                }}
                                className="text-xs"
                              />
                              <button
                                onClick={() => void handleUploadReceipt(bk)}
                                className="px-4 py-2 rounded-lg bg-[#0B4232] text-white text-xs font-bold cursor-pointer"
                              >
                                إرسال للمراجعة المالية
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {tab === 'notifications' && (
                <div className="space-y-3">
                  {notifications.length === 0 ? (
                    <div className="bg-white border border-[#E2DAC8] rounded-xl p-8 text-center text-sm text-[#556B62]">
                      لا توجد إشعارات حالياً.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => void markRead(n)}
                        className={`p-4 rounded-xl border cursor-pointer transition-colors ${
                          n.read
                            ? 'bg-white border-[#E2DAC8]'
                            : 'bg-[#E8F1EE] border-[#0B4232]/30'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-sm text-[#06241B]">{n.title}</h4>
                          {!n.read && (
                            <span className="text-[11px] font-bold text-[#0B4232]">جديد</span>
                          )}
                        </div>
                        <p className="text-xs text-[#334A41] mt-1">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'review' && (
                <div className="bg-white border border-[#E2DAC8] rounded-2xl p-6 space-y-4">
                  <h3 className="font-bold text-base text-[#06241B]">شارك تجربتك مع وكالة أمانة</h3>
                  <p className="text-xs text-[#556B62]">
                    لا تظهر أي تقييمات في الصفحة الرئيسية إلا بعد مراجعتها واعتمادها من الإدارة لضمان المصداقية.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">الرحلة / الخدمة</label>
                      <select
                        value={revProgramId}
                        onChange={(e) => setRevProgramId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm"
                      >
                        <option value="agency">الخدمة العامة للوكالة</option>
                        {programs.map((p) => (
                          <option key={p.id} value={p.id}>{p.titleAr}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">التقييم</label>
                      <div className="flex items-center gap-1 pt-1.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setRevRating(s)}
                            className="p-1 cursor-pointer"
                            aria-label={`تقييم ${s} من 5`}
                          >
                            <Star
                              className={`w-6 h-6 ${
                                s <= revRating ? 'fill-[#C8A24D] text-[#C8A24D]' : 'text-[#D8D0BE]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <textarea
                    rows={4}
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder="اكتب رأيك وتجربتك الحقيقية مع وكالة أمانة للسياحة والأسفار..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm"
                  />
                  {revMsg && <p className="text-xs font-semibold text-[#0B4232]">{revMsg}</p>}
                  <button
                    onClick={() => void handleSubmitReview()}
                    className="px-6 py-2.5 rounded-xl bg-[#0B4232] text-[#FAF8F2] text-sm font-bold hover:bg-[#125B45] cursor-pointer"
                  >
                    إرسال التقييم للمراجعة
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
