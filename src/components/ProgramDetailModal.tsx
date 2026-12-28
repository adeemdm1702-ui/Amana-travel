import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Bus,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Star,
  Users,
  X,
} from 'lucide-react';
import { formatDzd, OFFER_CATEGORY_META, OFFER_STATUS_META } from '../data/seedData';
import { formatWhatsAppUrl } from '../lib/imageUtils';
import type { AgencySettings, Language, Review, TravelProgram } from '../types';

interface ProgramDetailModalProps {
  program: TravelProgram;
  settings: AgencySettings;
  language: Language;
  reviews: Review[];
  onClose: () => void;
  onBookProgram: (program: TravelProgram, roomType?: string, halfBoard?: boolean) => void;
}

export const ProgramDetailModal: React.FC<ProgramDetailModalProps> = ({
  program,
  settings,
  language,
  reviews,
  onClose,
  onBookProgram,
}) => {
  const gallery =
    program.gallery && program.gallery.length > 0
      ? program.gallery
      : [{ url: program.coverImage, captionAr: program.titleAr }];

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedRoomIdx, setSelectedRoomIdx] = useState(0);
  const [halfBoard, setHalfBoard] = useState(false);

  const title =
    language === 'fr'
      ? program.titleFr || program.titleAr
      : language === 'en'
      ? program.titleEn || program.titleAr
      : program.titleAr;

  const subtitle =
    language === 'fr'
      ? program.subtitleFr || program.subtitleAr
      : language === 'en'
      ? program.subtitleEn || program.subtitleAr
      : program.subtitleAr;

  const selectedRoom = program.roomPrices?.[selectedRoomIdx];
  const hasOptionalMeal = program.optionalExtras && program.optionalExtras.length > 0;
  const mealPrice = hasOptionalMeal ? program.optionalExtras[0].priceDzd : 0;
  const estimatedPrice =
    (selectedRoom?.priceDzd ?? program.priceAmount ?? 0) + (halfBoard ? mealPrice : 0);

  const programReviews = reviews.filter((r) => r.programId === program.id && r.approved);
  const waUrl = formatWhatsAppUrl(
    settings.whatsappNumber,
    `السلام عليكم وكالة أمانة تيارت، أود الاستفسار عن: ${program.titleAr}`
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#041913]/85 backdrop-blur-sm overflow-y-auto">
      <div className="min-h-screen bg-[#FAF8F2] text-[#12211B]">
        {/* Sticky Sub-Header */}
        <div className="sticky top-0 z-20 bg-[#06241B] text-[#FAF8F2] border-b border-[#C8A24D]/30">
          <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
            <button
              onClick={onClose}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#E5C97B] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
              العودة إلى البرامج
            </button>
            <div className="flex items-center gap-2">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#C8A24D]/40 text-[#E5C97B] text-xs font-semibold hover:bg-[#C8A24D]/15 whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                واتساب للاستفسار
              </a>
              <button
                onClick={() =>
                  onBookProgram(program, selectedRoom?.typeAr || '', halfBoard)
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8A24D] text-[#06241B] text-xs sm:text-sm font-bold hover:bg-[#E5C97B] whitespace-nowrap cursor-pointer"
              >
                احجز الآن / طلب تسجيل
              </button>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 md:px-6 py-8 md:py-12 space-y-10">
          {/* Top Title & Gallery Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Clean Unobstructed Gallery Column */}
            <div className="lg:col-span-7 space-y-3">
              <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#06241B] border border-[#E2DAC8]">
                <img
                  src={gallery[activeImageIdx]?.url}
                  alt={gallery[activeImageIdx]?.captionAr || title}
                  className="w-full h-full object-cover object-center"
                  referrerPolicy="no-referrer"
                />
                {gallery.length > 1 && (
                  <>
                    <button
                      onClick={() =>
                        setActiveImageIdx((i) => (i - 1 + gallery.length) % gallery.length)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-[#06241B]/85 text-[#E5C97B] hover:bg-[#06241B] cursor-pointer"
                      aria-label="الصورة السابقة"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setActiveImageIdx((i) => (i + 1) % gallery.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-[#06241B]/85 text-[#E5C97B] hover:bg-[#06241B] cursor-pointer"
                      aria-label="الصورة التالية"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {gallery[activeImageIdx]?.captionAr && (
                <p className="text-xs md:text-sm text-[#4B6158] font-medium px-1">
                  {gallery[activeImageIdx].captionAr}
                </p>
              )}

              {gallery.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {gallery.map((item, idx) => (
                    <button
                      key={`${item.url}-${idx}`}
                      onClick={() => setActiveImageIdx(idx)}
                      className={`w-24 aspect-[4/3] rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                        activeImageIdx === idx
                          ? 'border-[#C8A24D] opacity-100'
                          : 'border-transparent opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={item.url}
                        alt={item.captionAr}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Summary & Pricing Card */}
            <div className="lg:col-span-5 bg-white border border-[#E2DAC8] rounded-2xl p-6 md:p-7 space-y-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2 text-xs">
                  <span className="font-bold text-[#0B4232]">
                    {program.category === 'custom' && program.customCategoryLabelAr
                      ? program.customCategoryLabelAr
                      : OFFER_CATEGORY_META[program.category]?.ar || program.category}
                  </span>
                  <span className="text-[#C8A24D]">·</span>
                  <span className={`px-2 py-0.5 rounded font-bold ${OFFER_STATUS_META[program.status]?.className || 'bg-[#F5EFE0] text-[#7D5E18]'}`}>
                    {OFFER_STATUS_META[program.status]?.ar || program.status}
                  </span>
                </div>
                <h1 className="text-2xl md:text-3xl font-extrabold text-[#06241B] leading-snug">
                  {title}
                </h1>
                {program.destinationAr && (
                  <p className="text-xs font-bold text-[#7D5E18] mt-1.5">
                    الوجهة: {program.destinationAr}
                  </p>
                )}
                {subtitle && (
                  <p className="text-sm text-[#556B62] mt-2 leading-relaxed">{subtitle}</p>
                )}
              </div>

              <div className="space-y-3 text-sm border-y border-[#F1ECE0] py-4">
                {program.departureDate && (
                  <div className="flex items-start gap-2.5">
                    <Calendar className="w-4 h-4 text-[#C8A24D] mt-0.5 shrink-0" />
                    <div>
                      <span className="text-[#556B62]">الانطلاق: </span>
                      <span className="font-semibold">{program.departureDate}</span>
                      {program.returnDate && (
                        <span className="block text-xs text-[#556B62] mt-0.5">
                          العودة: {program.returnDate}
                        </span>
                      )}
                    </div>
                  </div>
                )}
                {program.bookingDeadline && (
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-[#8A6208] mt-0.5 shrink-0" />
                    <div>
                      <span className="text-[#556B62]">آخر أجل للحجز: </span>
                      <span className="font-bold text-[#8A6208]">{program.bookingDeadline}</span>
                    </div>
                  </div>
                )}
                {program.durationAr && (
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-[#C8A24D] mt-0.5 shrink-0" />
                    <div>
                      <span className="text-[#556B62]">المدة: </span>
                      <span className="font-semibold">{program.durationAr}</span>
                    </div>
                  </div>
                )}
                {program.departurePlaceAr && (
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#C8A24D] mt-0.5 shrink-0" />
                    <div>
                      <span className="text-[#556B62]">مكان الانطلاق: </span>
                      <span className="font-semibold">{program.departurePlaceAr}</span>
                    </div>
                  </div>
                )}
                {program.transportAr && (
                  <div className="flex items-start gap-2.5">
                    <Bus className="w-4 h-4 text-[#C8A24D] mt-0.5 shrink-0" />
                    <div>
                      <span className="text-[#556B62]">النقل: </span>
                      <span className="font-semibold">{program.transportAr}</span>
                    </div>
                  </div>
                )}
                {program.hotelName && (
                  <div className="flex items-start gap-2.5">
                    <Building2 className="w-4 h-4 text-[#C8A24D] mt-0.5 shrink-0" />
                    <div>
                      <span className="text-[#556B62]">الإقامة: </span>
                      <span className="font-semibold">{program.hotelName}</span>
                      {program.hotelDistance && program.hotelDistance !== '—' && (
                        <span className="text-xs text-[#556B62] block mt-0.5">
                          المسافة: {program.hotelDistance}
                        </span>
                      )}
                    </div>
                  </div>
                )}
                {program.availableSeats > 0 && (
                  <div className="flex items-start gap-2.5">
                    <Users className="w-4 h-4 text-[#0B4232] mt-0.5 shrink-0" />
                    <span className="font-semibold text-[#0B4232]">
                      المقاعد / الأماكن المتاحة: {program.availableSeats}
                    </span>
                  </div>
                )}
                {program.audienceNote && (
                  <div className="flex items-start gap-2.5">
                    <Users className="w-4 h-4 text-[#C8A24D] mt-0.5 shrink-0" />
                    <span className="font-semibold text-[#0B4232]">{program.audienceNote}</span>
                  </div>
                )}
              </div>

              {/* Room Prices Selector */}
              {program.roomPrices && program.roomPrices.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-sm font-bold text-[#06241B]">
                    اختر نوع الغرفة / الفئة (السعر للشخص الواحد):
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {program.roomPrices.map((room, idx) => (
                      <button
                        key={room.typeAr}
                        type="button"
                        onClick={() => setSelectedRoomIdx(idx)}
                        className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${
                          selectedRoomIdx === idx
                            ? 'bg-[#06241B] text-[#FAF8F2] border-[#C8A24D]'
                            : 'bg-[#FAF8F2] text-[#12211B] border-[#E2DAC8] hover:border-[#C8A24D]'
                        }`}
                      >
                        <span className="font-semibold">{room.typeAr}</span>
                        <span
                          className={`font-mono-num font-bold ${
                            selectedRoomIdx === idx ? 'text-[#E5C97B]' : 'text-[#0B4232]'
                          }`}
                        >
                          {room.label || formatDzd(room.priceDzd)}
                        </span>
                      </button>
                    ))}
                  </div>

                  {hasOptionalMeal && (
                    <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FAF8F2] border border-[#E2DAC8] cursor-pointer">
                      <div className="flex items-center gap-2.5 text-sm">
                        <input
                          type="checkbox"
                          checked={halfBoard}
                          onChange={(e) => setHalfBoard(e.target.checked)}
                          className="accent-[#0B4232] w-4 h-4"
                        />
                        <span>{program.optionalExtras[0].titleAr}</span>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-[#7D5E18] shrink-0">
                        +{formatDzd(mealPrice)}
                      </span>
                    </label>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-sm text-[#556B62]">التقدير للشخص الواحد</span>
                    <span className="text-2xl font-mono-num font-extrabold text-[#0B4232]">
                      {formatDzd(estimatedPrice)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="bg-[#FAF8F2] border border-[#E2DAC8] rounded-xl p-4 space-y-2">
                  <div>
                    <p className="text-xs text-[#556B62]">سعر الفرد / العرض</p>
                    <p className="text-lg font-bold text-[#0B4232] mt-0.5">
                      {program.priceLabel || (program.priceAmount > 0 ? formatDzd(program.priceAmount) : 'السعر عند التأكيد')}
                    </p>
                  </div>
                  {program.totalPriceAmount && program.totalPriceAmount > 0 ? (
                    <div className="pt-2 border-t border-[#E2DAC8]">
                      <p className="text-xs text-[#556B62]">السعر الإجمالي للباقة</p>
                      <p className="text-base font-mono-num font-bold text-[#7D5E18]">
                        {formatDzd(program.totalPriceAmount)}
                      </p>
                    </div>
                  ) : null}
                </div>
              )}

              <div className="space-y-2.5 pt-2">
                <button
                  onClick={() =>
                    onBookProgram(program, selectedRoom?.typeAr || '', halfBoard)
                  }
                  className="w-full py-3.5 rounded-xl bg-[#0B4232] text-[#FAF8F2] font-bold text-sm hover:bg-[#125B45] transition-colors cursor-pointer"
                >
                  احجز الآن / أرسل طلب تسجيل
                </button>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 rounded-xl border border-[#0B4232]/25 text-[#0B4232] font-semibold text-sm hover:bg-[#0B4232]/5 transition-colors inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  استفسر عبر واتساب الوكالة
                </a>
              </div>

              {program.contactPhones && program.contactPhones.length > 0 && (
                <div className="pt-2 border-t border-[#F1ECE0]">
                  <p className="text-xs text-[#556B62] mb-2">أرقام الاتصال المذكورة في الإعلان:</p>
                  <div className="flex flex-wrap gap-2">
                    {program.contactPhones.map((ph) => (
                      <a
                        key={ph}
                        href={`tel:${ph.replace(/\s+/g, '')}`}
                        dir="ltr"
                        className="inline-flex items-center gap-1.5 text-xs font-mono-num font-semibold text-[#0B4232] hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#C8A24D]" />
                        {ph}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Description & Itinerary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-8">
              <section className="space-y-3">
                <h2 className="text-2xl font-bold text-[#06241B]">الوصف الشامل للبرنامج</h2>
                <p className="text-[15px] text-[#334A41] leading-8">{program.descriptionAr}</p>
              </section>

              {program.itinerary && program.itinerary.length > 0 && (
                <section className="space-y-4">
                  <h2 className="text-2xl font-bold text-[#06241B]">البرنامج والمسار التفصيلي</h2>
                  <div className="divide-y divide-[#E2DAC8] border-y border-[#E2DAC8]">
                    {program.itinerary.map((step, i) => (
                      <div key={i} className="py-5 flex gap-4">
                        <div className="w-16 shrink-0 text-sm font-mono-num font-bold text-[#7D5E18]">
                          {step.phase}
                        </div>
                        <div>
                          <h3 className="font-bold text-base text-[#06241B]">{step.titleAr}</h3>
                          <p className="text-sm text-[#334A41] mt-1 leading-relaxed">
                            {step.detailsAr}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {program.videoUrl && (
                <section className="space-y-3">
                  <h2 className="text-2xl font-bold text-[#06241B]">فيديو توضيحي</h2>
                  <a
                    href={program.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B4232] text-white rounded-lg text-sm font-semibold"
                  >
                    مشاهدة الفيديو
                  </a>
                </section>
              )}
            </div>

            <div className="lg:col-span-5 space-y-6">
              {program.included && program.included.length > 0 && (
                <div className="bg-white border border-[#E2DAC8] rounded-2xl p-6 space-y-3">
                  <h3 className="text-lg font-bold text-[#0B4232]">الخدمات المشمولة</h3>
                  <ul className="space-y-2.5">
                    {program.included.map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-[#334A41]">
                        <Check className="w-4 h-4 text-[#0B4232] mt-0.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {program.excluded && program.excluded.length > 0 && (
                <div className="bg-white border border-[#E2DAC8] rounded-2xl p-6 space-y-3">
                  <h3 className="text-lg font-bold text-[#644848]">غير مشمول / اختياري</h3>
                  <ul className="space-y-2 text-sm text-[#556B62]">
                    {program.excluded.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {program.requiredDocumentsAr && (
                <div className="bg-white border border-[#E2DAC8] rounded-2xl p-6 space-y-2">
                  <h3 className="text-sm font-bold text-[#06241B]">الوثائق المطلوبة</h3>
                  <p className="text-xs text-[#334A41] leading-7">{program.requiredDocumentsAr}</p>
                </div>
              )}

              {program.paymentTermsAr && (
                <div className="bg-white border border-[#E2DAC8] rounded-2xl p-6 space-y-2">
                  <h3 className="text-sm font-bold text-[#0B4232]">شروط الدفع</h3>
                  <p className="text-xs text-[#334A41] leading-7">{program.paymentTermsAr}</p>
                </div>
              )}

              {program.termsAr && (
                <div className="bg-[#F5EFE0]/60 border border-[#C8A24D]/35 rounded-2xl p-6 space-y-2">
                  <h3 className="text-sm font-bold text-[#7D5E18]">شروط الحجز وملاحظة مهمة</h3>
                  <p className="text-xs text-[#334A41] leading-7">{program.termsAr}</p>
                </div>
              )}
            </div>
          </div>

          {/* Approved Reviews for this program */}
          <section className="pt-6 border-t border-[#E2DAC8] space-y-4">
            <h2 className="text-2xl font-bold text-[#06241B]">تقييمات الزبائن المعتمدة</h2>
            {programReviews.length === 0 ? (
              <p className="text-sm text-[#556B62]">
                لا توجد تقييمات منشورة لهذا البرنامج بعد. تظهر التقييمات فقط بعد مراجعة الإدارة واعتمادها.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {programReviews.map((r) => (
                  <div key={r.id} className="bg-white border border-[#E2DAC8] rounded-xl p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-[#06241B]">{r.authorName}</span>
                      <div className="flex items-center gap-0.5 text-[#C8A24D]">
                        {Array.from({ length: r.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-[#334A41] leading-relaxed">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
