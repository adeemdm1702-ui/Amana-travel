import React, { useState } from 'react';
import {
  CalendarDays,
  FileText,
  Image as ImageIcon,
  Layers,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DESTINATION_IMAGE_LIBRARY,
  OFFER_CATEGORY_META,
  OFFER_STATUS_META,
} from '../data/seedData';
import { compressOfferImage, isSafeImageUrl } from '../lib/imageUtils';
import type {
  GalleryItem,
  ItineraryStep,
  OptionalExtra,
  ProgramCategory,
  ProgramStatus,
  RoomPrice,
  TravelProgram,
} from '../types';

interface OfferEditorModalProps {
  initialOffer: Partial<TravelProgram>;
  defaultPhone: string;
  onSave: (offer: Partial<TravelProgram>) => Promise<void>;
  onClose: () => void;
}

type EditorTab = 'basic' | 'pricing' | 'content' | 'media';

const linesToArray = (raw: string): string[] =>
  raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

const arrayToLines = (arr?: string[]): string => (arr && arr.length > 0 ? arr.join('\n') : '');

export const OfferEditorModal: React.FC<OfferEditorModalProps> = ({
  initialOffer,
  defaultPhone,
  onSave,
  onClose,
}) => {
  const [tab, setTab] = useState<EditorTab>('basic');
  const [saving, setSaving] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');
  const [draft, setDraft] = useState<Partial<TravelProgram>>({
    category: 'domestic',
    status: 'available',
    isPublished: true,
    isFeatured: false,
    sortOrder: 10,
    availableSeats: 0,
    priceAmount: 0,
    totalPriceAmount: 0,
    coverImage: DESTINATION_IMAGE_LIBRARY[0].url,
    roomPrices: [],
    optionalExtras: [],
    included: [],
    excluded: [],
    itinerary: [],
    highlights: [],
    contactPhones: [defaultPhone],
    gallery: [],
    ...initialOffer,
  });

  // Textarea string buffers for crisp multi-line editing
  const [includedText, setIncludedText] = useState(arrayToLines(initialOffer.included));
  const [excludedText, setExcludedText] = useState(arrayToLines(initialOffer.excluded));
  const [highlightsText, setHighlightsText] = useState(arrayToLines(initialOffer.highlights));
  const [phonesText, setPhonesText] = useState(
    arrayToLines(initialOffer.contactPhones?.length ? initialOffer.contactPhones : [defaultPhone])
  );

  // Quick add gallery URL inputs
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [newGalleryCaption, setNewGalleryCaption] = useState('');

  const handleCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadMsg('جارٍ ضغط الصورة الرئيسية...');
    try {
      const dataUrl = await compressOfferImage(file, 960, 190000);
      setDraft((prev) => ({ ...prev, coverImage: dataUrl }));
      setUploadMsg('تم رفع وضغط الصورة الرئيسية بنجاح.');
    } catch (err) {
      setUploadMsg(err instanceof Error ? err.message : 'تعذر معالجة الصورة.');
    }
    e.target.value = '';
  };

  const handleGalleryFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadMsg('جارٍ ضغط صورة المعرض...');
    try {
      // Keep gallery uploads compact so total Firestore doc stays comfortably below 1MB
      const currentDataUrls = (draft.gallery || []).filter((g) => g.url.startsWith('data:image/')).length;
      if (currentDataUrls >= 3) {
        setUploadMsg('لضمان سرعة التحميل، يمكن رفع حتى 3 صور مباشرة للمعرض، أو استخدام روابط HTTPS / صور المكتبة.');
        e.target.value = '';
        return;
      }
      const dataUrl = await compressOfferImage(file, 840, 140000);
      setDraft((prev) => ({
        ...prev,
        gallery: [
          ...(prev.gallery || []),
          { url: dataUrl, captionAr: newGalleryCaption.trim() || prev.titleAr || 'صورة الوجهة' },
        ],
      }));
      setNewGalleryCaption('');
      setUploadMsg('تمت إضافة الصورة إلى المعرض بنجاح.');
    } catch (err) {
      setUploadMsg(err instanceof Error ? err.message : 'تعذر معالجة الصورة.');
    }
    e.target.value = '';
  };

  const handleAddGalleryUrl = () => {
    if (!isSafeImageUrl(newGalleryUrl)) {
      setUploadMsg('يرجى إدخال رابط صورة آمن يبدأ بـ https:// أو /assets/.');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      gallery: [
        ...(prev.gallery || []),
        { url: newGalleryUrl.trim(), captionAr: newGalleryCaption.trim() || prev.titleAr || 'صورة الوجهة' },
      ],
    }));
    setNewGalleryUrl('');
    setNewGalleryCaption('');
    setUploadMsg('تمت إضافة الصورة إلى المعرض.');
  };

  const addRoom = () => {
    const next: RoomPrice[] = [
      ...(draft.roomPrices || []),
      { typeAr: 'غرفة جديدة', typeFr: '', typeEn: '', beds: 2, priceDzd: 0, label: '' },
    ];
    setDraft({ ...draft, roomPrices: next });
  };

  const updateRoom = (idx: number, patch: Partial<RoomPrice>) => {
    const next = [...(draft.roomPrices || [])];
    next[idx] = { ...next[idx], ...patch };
    setDraft({ ...draft, roomPrices: next });
  };

  const removeRoom = (idx: number) => {
    setDraft({ ...draft, roomPrices: (draft.roomPrices || []).filter((_, i) => i !== idx) });
  };

  const addExtra = () => {
    const next: OptionalExtra[] = [
      ...(draft.optionalExtras || []),
      { titleAr: '', titleFr: '', titleEn: '', priceDzd: 0 },
    ];
    setDraft({ ...draft, optionalExtras: next });
  };

  const updateExtra = (idx: number, patch: Partial<OptionalExtra>) => {
    const next = [...(draft.optionalExtras || [])];
    next[idx] = { ...next[idx], ...patch };
    setDraft({ ...draft, optionalExtras: next });
  };

  const removeExtra = (idx: number) => {
    setDraft({ ...draft, optionalExtras: (draft.optionalExtras || []).filter((_, i) => i !== idx) });
  };

  const addStep = () => {
    const count = (draft.itinerary || []).length + 1;
    const next: ItineraryStep[] = [
      ...(draft.itinerary || []),
      { phase: String(count).padStart(2, '0'), titleAr: '', detailsAr: '' },
    ];
    setDraft({ ...draft, itinerary: next });
  };

  const updateStep = (idx: number, patch: Partial<ItineraryStep>) => {
    const next = [...(draft.itinerary || [])];
    next[idx] = { ...next[idx], ...patch };
    setDraft({ ...draft, itinerary: next });
  };

  const removeStep = (idx: number) => {
    setDraft({ ...draft, itinerary: (draft.itinerary || []).filter((_, i) => i !== idx) });
  };

  const submit = async () => {
    if (!draft.titleAr?.trim() || !draft.descriptionAr?.trim()) {
      setTab('basic');
      setUploadMsg('يرجى إدخال عنوان العرض ووصفه المفصل أولاً.');
      return;
    }
    if (!draft.coverImage || !isSafeImageUrl(draft.coverImage)) {
      setTab('media');
      setUploadMsg('يرجى اختيار أو رفع صورة رئيسية صالحة للوجهة.');
      return;
    }
    setSaving(true);
    try {
      const cleanedGallery: GalleryItem[] = (draft.gallery || []).filter((g) => isSafeImageUrl(g.url));
      await onSave({
        ...draft,
        included: linesToArray(includedText),
        excluded: linesToArray(excludedText),
        highlights: linesToArray(highlightsText),
        contactPhones: linesToArray(phonesText),
        roomPrices: (draft.roomPrices || [])
          .filter((r) => r.typeAr.trim())
          .map((r) => ({
            ...r,
            label: r.label || (r.priceDzd > 0 ? `${new Intl.NumberFormat('fr-DZ').format(r.priceDzd)} دج` : ''),
          })),
        optionalExtras: (draft.optionalExtras || []).filter((ex) => ex.titleAr.trim()),
        itinerary: (draft.itinerary || []).filter((s) => s.titleAr.trim() || s.detailsAr.trim()),
        gallery:
          cleanedGallery.length > 0
            ? cleanedGallery
            : [{ url: draft.coverImage, captionAr: draft.destinationAr || draft.titleAr }],
      });
    } finally {
      setSaving(false);
    }
  };

  const tabs: { id: EditorTab; label: string; icon: React.ElementType }[] = [
    { id: 'basic', label: 'البيانات الأساسية', icon: Sparkles },
    { id: 'pricing', label: 'التواريخ والأسعار والغرف', icon: CalendarDays },
    { id: 'content', label: 'البرنامج والشروط', icon: FileText },
    { id: 'media', label: 'الصور والمعرض', icon: ImageIcon },
  ];

  return (
    <div dir="rtl" className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-3 md:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full flex flex-col max-h-[92vh] overflow-hidden border border-[#C8A24D]/40 my-auto">
        {/* Header */}
        <div className="bg-[#06241B] text-[#FAF8F2] px-6 py-4 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h3 className="font-extrabold text-base md:text-lg">
              {draft.id ? 'تعديل العرض السياحي' : 'إنشاء عرض سياحي جديد'}
            </h3>
            <p className="text-xs text-[#E5C97B]/85 mt-0.5">
              يظهر العرض مباشرة في الموقع العام بمجرد حفظه بحالة «منشور» دون تعديل أي كود.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-1 overflow-x-auto bg-[#FAF8F2] border-b border-[#E2DAC8] px-4 py-2 shrink-0">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs md:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#0B4232] text-[#FAF8F2]'
                    : 'text-[#4B6158] hover:bg-[#EFEADE]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {uploadMsg && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-[#F5EFE0] border border-[#C8A24D]/40 text-xs font-semibold text-[#5C440F]">
            {uploadMsg}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
          {/* TAB 1: BASIC INFO */}
          {tab === 'basic' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-[#334A41] mb-1">عنوان العرض بالعربية *</label>
                  <input
                    value={draft.titleAr || ''}
                    onChange={(e) => setDraft({ ...draft, titleAr: e.target.value })}
                    placeholder="مثال: رحلة عائلية إلى إسطنبول — 7 أيام / 6 ليالي"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">نوع العرض *</label>
                  <select
                    value={draft.category || 'domestic'}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value as ProgramCategory })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                  >
                    {Object.entries(OFFER_CATEGORY_META).map(([key, val]) => (
                      <option key={key} value={key}>{val.ar}</option>
                    ))}
                  </select>
                </div>
                {draft.category === 'custom' ? (
                  <div>
                    <label className="block text-xs font-bold text-[#334A41] mb-1">اسم النوع الجديد المخصص *</label>
                    <input
                      value={draft.customCategoryLabelAr || ''}
                      onChange={(e) => setDraft({ ...draft, customCategoryLabelAr: e.target.value })}
                      placeholder="مثال: رحلات علاجية، شهر عسل، رحلات صحراوية..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-[#334A41] mb-1">الوجهة السياحية</label>
                    <input
                      value={draft.destinationAr || ''}
                      onChange={(e) => setDraft({ ...draft, destinationAr: e.target.value })}
                      placeholder="مثال: الجزائر العاصمة / مكة والمدينة / تونس..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                    />
                  </div>
                )}

                {draft.category === 'custom' && (
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-[#334A41] mb-1">الوجهة السياحية</label>
                    <input
                      value={draft.destinationAr || ''}
                      onChange={(e) => setDraft({ ...draft, destinationAr: e.target.value })}
                      placeholder="مثال: جانت / إسطنبول / دبي..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">العنوان بالفرنسية (اختياري)</label>
                  <input
                    value={draft.titleFr || ''}
                    onChange={(e) => setDraft({ ...draft, titleFr: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">العنوان بالإنجليزية (اختياري)</label>
                  <input
                    value={draft.titleEn || ''}
                    onChange={(e) => setDraft({ ...draft, titleEn: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                    dir="ltr"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-[#334A41] mb-1">وصف مختصر يظهر تحت العنوان</label>
                  <input
                    value={draft.subtitleAr || ''}
                    onChange={(e) => setDraft({ ...draft, subtitleAr: e.target.value })}
                    placeholder="مثال: فندق 4 نجوم مع فطور الصباح والنقل السياحي"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">حالة العرض</label>
                  <select
                    value={draft.status || 'available'}
                    onChange={(e) => setDraft({ ...draft, status: e.target.value as ProgramStatus })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                  >
                    {Object.entries(OFFER_STATUS_META).map(([key, val]) => (
                      <option key={key} value={key}>{val.ar}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">الترتيب في الموقع</label>
                  <input
                    type="number"
                    min={1}
                    value={draft.sortOrder ?? 10}
                    onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) || 10 })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] font-mono-num"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#334A41] mb-1">الوصف المفصل للعرض *</label>
                <textarea
                  rows={5}
                  value={draft.descriptionAr || ''}
                  onChange={(e) => setDraft({ ...draft, descriptionAr: e.target.value })}
                  placeholder="اكتب وصفاً شاملاً وواضحاً للرحلة أو العرض السياحي..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                />
              </div>

              <div className="flex flex-wrap gap-6 pt-2 border-t border-[#EFEADE]">
                <label className="inline-flex items-center gap-2.5 text-sm font-bold text-[#06241B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.isPublished ?? true}
                    onChange={(e) => setDraft({ ...draft, isPublished: e.target.checked })}
                    className="w-4 h-4 accent-[#0B4232]"
                  />
                  نشر العرض في الموقع العام
                </label>
                <label className="inline-flex items-center gap-2.5 text-sm font-bold text-[#7D5E18] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.isFeatured ?? false}
                    onChange={(e) => setDraft({ ...draft, isFeatured: e.target.checked })}
                    className="w-4 h-4 accent-[#C8A24D]"
                  />
                  <Star className="w-4 h-4 text-[#C8A24D] fill-[#C8A24D]" />
                  تمييز العرض في الصفحة الرئيسية
                </label>
              </div>
            </div>
          )}

          {/* TAB 2: DATES, PRICING, SEATS & ROOMS */}
          {tab === 'pricing' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">تاريخ الانطلاق</label>
                  <input
                    value={draft.departureDate || ''}
                    onChange={(e) => setDraft({ ...draft, departureDate: e.target.value })}
                    placeholder="مثال: 15 مارس 2027"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">تاريخ العودة</label>
                  <input
                    value={draft.returnDate || ''}
                    onChange={(e) => setDraft({ ...draft, returnDate: e.target.value })}
                    placeholder="مثال: 22 مارس 2027"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">المدة</label>
                  <input
                    value={draft.durationAr || ''}
                    onChange={(e) => setDraft({ ...draft, durationAr: e.target.value })}
                    placeholder="مثال: 7 أيام / 6 ليالي"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">آخر أجل للحجز</label>
                  <input
                    value={draft.bookingDeadline || ''}
                    onChange={(e) => setDraft({ ...draft, bookingDeadline: e.target.value })}
                    placeholder="مثال: 05 مارس 2027"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">سعر الفرد الأساسي (دج)</label>
                  <input
                    type="number"
                    min={0}
                    value={draft.priceAmount ?? 0}
                    onChange={(e) => setDraft({ ...draft, priceAmount: Number(e.target.value) || 0 })}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">السعر الإجمالي للباقة (إن وجد)</label>
                  <input
                    type="number"
                    min={0}
                    value={draft.totalPriceAmount ?? 0}
                    onChange={(e) => setDraft({ ...draft, totalPriceAmount: Number(e.target.value) || 0 })}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">نص السعر الظاهر للعميل</label>
                  <input
                    value={draft.priceLabel || ''}
                    onChange={(e) => setDraft({ ...draft, priceLabel: e.target.value })}
                    placeholder="مثال: ابتداءً من 145.000 دج"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">عدد المقاعد / الأماكن المتاحة</label>
                  <input
                    type="number"
                    min={0}
                    value={draft.availableSeats ?? 0}
                    onChange={(e) => setDraft({ ...draft, availableSeats: Number(e.target.value) || 0 })}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">الفئة المستهدفة / ملاحظة</label>
                  <input
                    value={draft.audienceNote || ''}
                    onChange={(e) => setDraft({ ...draft, audienceNote: e.target.value })}
                    placeholder="مثال: عائلات فقط / مفتوح للجميع"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">مكان الانطلاق</label>
                  <input
                    value={draft.departurePlaceAr || ''}
                    onChange={(e) => setDraft({ ...draft, departurePlaceAr: e.target.value })}
                    placeholder="مثال: تيارت / مطار الجزائر"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">وسيلة النقل</label>
                  <input
                    value={draft.transportAr || ''}
                    onChange={(e) => setDraft({ ...draft, transportAr: e.target.value })}
                    placeholder="مثال: حافلة سياحية / الخطوط الجوية الجزائرية"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">الفندق / الإقامة</label>
                  <input
                    value={draft.hotelName || ''}
                    onChange={(e) => setDraft({ ...draft, hotelName: e.target.value })}
                    placeholder="مثال: فندق روعة الشموخ"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-bold text-[#334A41] mb-1">المسافة / موقع الفندق</label>
                  <input
                    value={draft.hotelDistance || ''}
                    onChange={(e) => setDraft({ ...draft, hotelDistance: e.target.value })}
                    placeholder="مثال: 700 متر عن الحرم المكي"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2]"
                  />
                </div>
              </div>

              {/* Room Prices Editor (Umrah / Hotels) */}
              <div className="border-t border-[#EFEADE] pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-[#06241B]">أسعار الغرف / الفئات (للعمرة والفنادق)</h4>
                    <p className="text-xs text-[#6B7E76]">مثال: خماسية، رباعية، ثلاثية، ثنائية، أو فردية.</p>
                  </div>
                  <button
                    type="button"
                    onClick={addRoom}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B4232] text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> إضافة غرفة
                  </button>
                </div>

                {(draft.roomPrices || []).map((room, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-[#FAF8F2] p-3 rounded-xl border border-[#E2DAC8]">
                    <input
                      value={room.typeAr}
                      onChange={(e) => updateRoom(idx, { typeAr: e.target.value })}
                      placeholder="نوع الغرفة (مثال: ثنائية)"
                      className="col-span-5 px-3 py-1.5 rounded-lg border border-[#D8D0BE] bg-white text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={room.beds}
                      onChange={(e) => updateRoom(idx, { beds: Number(e.target.value) || 1 })}
                      placeholder="الأسرة"
                      className="col-span-2 px-2 py-1.5 rounded-lg border border-[#D8D0BE] bg-white text-xs font-mono-num"
                    />
                    <input
                      type="number"
                      min={0}
                      value={room.priceDzd}
                      onChange={(e) => updateRoom(idx, { priceDzd: Number(e.target.value) || 0 })}
                      placeholder="السعر (دج)"
                      className="col-span-4 px-3 py-1.5 rounded-lg border border-[#D8D0BE] bg-white text-xs font-mono-num"
                    />
                    <button
                      type="button"
                      onClick={() => removeRoom(idx)}
                      className="col-span-1 flex justify-center p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                      aria-label="حذف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Optional Extras Editor */}
              <div className="border-t border-[#EFEADE] pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-[#06241B]">إضافات اختيارية (مثل الإطعام)</h4>
                    <p className="text-xs text-[#6B7E76]">مثال: وجبتي الفطور والعشاء بمكة مقابل 25.000 دج.</p>
                  </div>
                  <button
                    type="button"
                    onClick={addExtra}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#0B4232] text-[#0B4232] text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> إضافة خيار
                  </button>
                </div>

                {(draft.optionalExtras || []).map((ex, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-[#FAF8F2] p-3 rounded-xl border border-[#E2DAC8]">
                    <input
                      value={ex.titleAr}
                      onChange={(e) => updateExtra(idx, { titleAr: e.target.value })}
                      placeholder="وصف الخيار الإضافي"
                      className="col-span-7 px-3 py-1.5 rounded-lg border border-[#D8D0BE] bg-white text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      value={ex.priceDzd}
                      onChange={(e) => updateExtra(idx, { priceDzd: Number(e.target.value) || 0 })}
                      placeholder="السعر (دج)"
                      className="col-span-4 px-3 py-1.5 rounded-lg border border-[#D8D0BE] bg-white text-xs font-mono-num"
                    />
                    <button
                      type="button"
                      onClick={() => removeExtra(idx)}
                      className="col-span-1 flex justify-center p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                      aria-label="حذف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: ITINERARY, INCLUDED/EXCLUDED & TERMS */}
          {tab === 'content' && (
            <div className="space-y-5">
              {/* Itinerary Builder */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-[#06241B] flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#C8A24D]" />
                    البرنامج اليومي / مراحل الرحلة
                  </h4>
                  <button
                    type="button"
                    onClick={addStep}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B4232] text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> إضافة مرحلة / يوم
                  </button>
                </div>

                {(draft.itinerary || []).map((step, idx) => (
                  <div key={idx} className="bg-[#FAF8F2] p-3 rounded-xl border border-[#E2DAC8] space-y-2">
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <input
                        value={step.phase}
                        onChange={(e) => updateStep(idx, { phase: e.target.value })}
                        placeholder="اليوم 1"
                        className="col-span-3 px-3 py-1.5 rounded-lg border border-[#D8D0BE] bg-white text-xs"
                      />
                      <input
                        value={step.titleAr}
                        onChange={(e) => updateStep(idx, { titleAr: e.target.value })}
                        placeholder="عنوان المرحلة"
                        className="col-span-8 px-3 py-1.5 rounded-lg border border-[#D8D0BE] bg-white text-xs font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => removeStep(idx)}
                        className="col-span-1 flex justify-center p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                        aria-label="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={step.detailsAr}
                      onChange={(e) => updateStep(idx, { detailsAr: e.target.value })}
                      placeholder="تفاصيل اليوم أو المحطة السياحية..."
                      className="w-full px-3 py-1.5 rounded-lg border border-[#D8D0BE] bg-white text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">الخدمات المشمولة (سطر لكل خدمة)</label>
                  <textarea
                    rows={4}
                    value={includedText}
                    onChange={(e) => setIncludedText(e.target.value)}
                    placeholder="تذكرة الطيران ذهاباً وإياباً&#10;التأشيرة والإقامة&#10;النقل بحافلات مكيفة"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">الخدمات غير المشمولة (سطر لكل بند)</label>
                  <textarea
                    rows={4}
                    value={excludedText}
                    onChange={(e) => setExcludedText(e.target.value)}
                    placeholder="المصاريف الشخصية&#10;الوجبات الإضافية"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">أبرز المزايا / المعالم (سطر لكل ميزة)</label>
                  <textarea
                    rows={3}
                    value={highlightsText}
                    onChange={(e) => setHighlightsText(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">أرقام التواصل للعرض (سطر لكل رقم)</label>
                  <textarea
                    rows={3}
                    value={phonesText}
                    onChange={(e) => setPhonesText(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-xs font-mono-num"
                    dir="ltr"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-[#334A41] mb-1">الوثائق المطلوبة</label>
                  <textarea
                    rows={2}
                    value={draft.requiredDocumentsAr || ''}
                    onChange={(e) => setDraft({ ...draft, requiredDocumentsAr: e.target.value })}
                    placeholder="مثال: جواز سفر ساري المفعول لمدة 6 أشهر على الأقل، صورتان شمسيتان..."
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">شروط الحجز</label>
                  <textarea
                    rows={3}
                    value={draft.termsAr || ''}
                    onChange={(e) => setDraft({ ...draft, termsAr: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">شروط الدفع</label>
                  <textarea
                    rows={3}
                    value={draft.paymentTermsAr || ''}
                    onChange={(e) => setDraft({ ...draft, paymentTermsAr: e.target.value })}
                    placeholder="مثال: دفع تسبيق 30% لتثبيت المقعد وتصفية الباقي قبل 10 أيام من السفر."
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CLEAN PHOTOGRAPHY & GALLERY */}
          {tab === 'media' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-[#F5EFE0] border border-[#C8A24D]/35 text-xs text-[#5C440F] leading-relaxed">
                <strong>قاعدة الجودة البصرية:</strong> يُنصح برفع أو اختيار صور فوتوغرافية نظيفة للوجهة فقط (بدون كتابة أو أسعار أو إطارات إعلانية)، ليظهر الموقع بمستوى وكالات السفر العالمية.
              </div>

              {/* Cover Photo */}
              <div className="space-y-3">
                <h4 className="font-bold text-sm text-[#06241B]">الصورة الرئيسية للعرض (صورة الوجهة)</h4>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  <div className="md:col-span-5 aspect-[4/3] rounded-xl overflow-hidden bg-[#06241B] border border-[#E2DAC8]">
                    {draft.coverImage && isSafeImageUrl(draft.coverImage) ? (
                      <img
                        src={draft.coverImage}
                        alt="معاينة الصورة الرئيسية"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-white/60">
                        لا توجد صورة بعد
                      </div>
                    )}
                  </div>
                  <div className="md:col-span-7 space-y-3">
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B4232] text-white text-xs font-bold cursor-pointer hover:bg-[#125B45]">
                      <Upload className="w-4 h-4" />
                      رفع صورة من الجهاز (ضغط تلقائي آمن)
                      <input type="file" accept="image/*" onChange={(e) => void handleCoverFile(e)} className="hidden" />
                    </label>
                    <div>
                      <label className="block text-xs text-[#556B62] mb-1">أو لصق رابط صورة مباشر (HTTPS أو /assets/)</label>
                      <input
                        value={draft.coverImage?.startsWith('data:') ? '' : draft.coverImage || ''}
                        onChange={(e) => setDraft({ ...draft, coverImage: e.target.value })}
                        placeholder={draft.coverImage?.startsWith('data:') ? 'تم رفع صورة مضغوطة من الجهاز' : 'https://...'}
                        className="w-full px-3 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-xs"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#556B62] mb-1">رابط فيديو تعريفي (اختياري)</label>
                      <input
                        value={draft.videoUrl || ''}
                        onChange={(e) => setDraft({ ...draft, videoUrl: e.target.value })}
                        placeholder="https://youtube.com/..."
                        className="w-full px-3 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-xs"
                        dir="ltr"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Library Picker */}
              <div className="space-y-2 border-t border-[#EFEADE] pt-4">
                <p className="text-xs font-bold text-[#334A41]">اختيار سريع من مكتبة صور الوجهات النظيفة:</p>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {DESTINATION_IMAGE_LIBRARY.map((img) => (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => setDraft({ ...draft, coverImage: img.url })}
                      className={`group rounded-lg overflow-hidden border-2 text-start cursor-pointer transition-all ${
                        draft.coverImage === img.url ? 'border-[#C8A24D]' : 'border-transparent opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div className="aspect-[4/3] bg-[#06241B]">
                        <img src={img.url} alt={img.labelAr} className="w-full h-full object-cover" />
                      </div>
                      <p className="text-[10px] p-1 bg-[#FAF8F2] truncate">{img.group}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Gallery Manager */}
              <div className="space-y-3 border-t border-[#EFEADE] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold text-sm text-[#06241B]">
                    معرض الصور الإضافي ({(draft.gallery || []).length})
                  </h4>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0B4232] text-[#0B4232] text-xs font-bold cursor-pointer hover:bg-[#0B4232] hover:text-white transition-colors">
                    <Upload className="w-3.5 h-3.5" /> رفع صورة للمعرض
                    <input type="file" accept="image/*" onChange={(e) => void handleGalleryFile(e)} className="hidden" />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    value={newGalleryUrl}
                    onChange={(e) => setNewGalleryUrl(e.target.value)}
                    placeholder="رابط صورة إضافية https://..."
                    className="sm:col-span-5 px-3 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-xs"
                    dir="ltr"
                  />
                  <input
                    value={newGalleryCaption}
                    onChange={(e) => setNewGalleryCaption(e.target.value)}
                    placeholder="وصف الصورة (مثال: المسجد النبوي الشريف)"
                    className="sm:col-span-5 px-3 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddGalleryUrl}
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#0B4232] text-white text-xs font-bold cursor-pointer"
                  >
                    إضافة
                  </button>
                </div>

                {(draft.gallery || []).length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {(draft.gallery || []).map((item, idx) => (
                      <div key={idx} className="border border-[#E2DAC8] rounded-xl overflow-hidden bg-[#FAF8F2]">
                        <div className="aspect-[4/3] bg-[#06241B]">
                          <img src={item.url} alt={item.captionAr} className="w-full h-full object-cover" />
                        </div>
                        <div className="p-2 space-y-2">
                          <input
                            value={item.captionAr}
                            onChange={(e) => {
                              const next = [...(draft.gallery || [])];
                              next[idx] = { ...next[idx], captionAr: e.target.value };
                              setDraft({ ...draft, gallery: next });
                            }}
                            placeholder="وصف الصورة"
                            className="w-full px-2 py-1 rounded border border-[#D8D0BE] bg-white text-[11px]"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setDraft({ ...draft, coverImage: item.url })}
                              className="text-[11px] font-bold text-[#0B4232] hover:underline cursor-pointer"
                            >
                              تعيين كرئيسية
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  gallery: (draft.gallery || []).filter((_, i) => i !== idx),
                                })
                              }
                              className="p-1 text-red-700 hover:bg-red-50 rounded cursor-pointer"
                              aria-label="حذف"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="bg-[#FAF8F2] border-t border-[#E2DAC8] px-6 py-4 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg border border-[#D8D0BE] text-sm font-semibold cursor-pointer hover:bg-white"
          >
            إلغاء
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void submit()}
            className="px-7 py-2.5 rounded-lg bg-[#0B4232] text-[#FAF8F2] text-sm font-bold hover:bg-[#125B45] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'جارٍ الحفظ...' : draft.id ? 'حفظ التعديلات' : 'نشر / حفظ العرض'}
          </button>
        </div>
      </div>
    </div>
  );
};
