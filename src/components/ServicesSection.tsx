import React, { useState } from 'react';
import {
  Building2,
  Car,
  Compass,
  FileCheck2,
  Globe2,
  Landmark,
  Plane,
  Ship,
  Sparkles,
  Users,
} from 'lucide-react';
import type { BookingType } from '../types';

interface ServicesSectionProps {
  heading: string;
  subtitle: string;
  onStartServiceBooking: (
    bookingType: BookingType,
    title: string,
    serviceDetails: Record<string, string | number | boolean>
  ) => void;
  onScrollToSection: (id: string) => void;
}

const TEN_SERVICES = [
  { num: '01', icon: Landmark, title: 'الحج والعمرة', desc: 'تنظيم متكامل لرحلات الحج والعمرة مع الإرشاد والمرافقة والفنادق القريبة من الحرمين.', action: 'umrah-hajj' },
  { num: '02', icon: Compass, title: 'الرحلات السياحية الداخلية', desc: 'برامج منظمة لاكتشاف الجزائر العاصمة، تلمسان وندرومة، الغابات والوجهات الوطنية.', action: 'programs' },
  { num: '03', icon: Globe2, title: 'الرحلات السياحية الخارجية', desc: 'برامج سياحية دولية تُضاف وتُحدّث دورياً من طرف إدارة الوكالة.', action: 'international' },
  { num: '04', icon: Plane, title: 'تذاكر الطيران', desc: 'حجز تذاكر ذهاب وإياب للرحلات الوطنية والدولية لمختلف الدرجات.', action: 'flight' },
  { num: '05', icon: Ship, title: 'تذاكر الباخرة', desc: 'طلبات حجز الرحلات البحرية مع إمكانية إضافة المركبات المرافقة.', action: 'ferry' },
  { num: '06', icon: Building2, title: 'حجز الفنادق', desc: 'اختيار الدولة والمدينة، عدد الليالي، ونوع الغرفة مع متابعة السعر.', action: 'hotel' },
  { num: '07', icon: FileCheck2, title: 'تأشيرات السفر', desc: 'إرشاد حول الوثائق المطلوبة ومتابعة ملف التأشيرة خطوة بخطوة.', action: 'visa' },
  { num: '08', icon: Car, title: 'النقل وتأجير السيارات', desc: 'حجز سيارات أو حافلات نقل مع تحديد تاريخ ومدة الرحلة ومكان الاستلام.', action: 'car' },
  { num: '09', icon: Users, title: 'الرحلات العائلية والجماعية', desc: 'رحلات مخصصة للعائلات، البنات، الجمعيات والمجموعات المنظمة.', action: 'programs' },
  { num: '10', icon: Sparkles, title: 'برامج العطلات والعروض الخاصة', desc: 'عروض موسمية ومسابقات وبرامج عطلات مصممة حسب الطلب.', action: 'programs' },
];

type ActiveServiceTab = 'flight' | 'ferry' | 'hotel' | 'car' | 'visa' | 'international';

export const ServicesSection: React.FC<ServicesSectionProps> = ({
  heading,
  subtitle,
  onStartServiceBooking,
  onScrollToSection,
}) => {
  const [activeTab, setActiveTab] = useState<ActiveServiceTab>('flight');

  // Flight state
  const [flightFrom, setFlightFrom] = useState('الجزائر (ALG)');
  const [flightTo, setFlightTo] = useState('');
  const [flightTrip, setFlightTrip] = useState('ذهاب وإياب');
  const [flightDepDate, setFlightDepDate] = useState('');
  const [flightRetDate, setFlightRetDate] = useState('');
  const [flightClass, setFlightClass] = useState('الدرجة الاقتصادية');

  // Ferry state
  const [ferryCompany, setFerryCompany] = useState('حسب التوفر');
  const [ferryFromPort, setFerryFromPort] = useState('وهران / الجزائر');
  const [ferryToPort, setFerryToPort] = useState('مرسيليا / أليكانتي');
  const [ferryDepDate, setFerryDepDate] = useState('');
  const [ferryRetDate, setFerryRetDate] = useState('');
  const [ferryVehicle, setFerryVehicle] = useState('بدون سيارة');

  // Hotel state
  const [hotelCountry, setHotelCountry] = useState('');
  const [hotelCity, setHotelCity] = useState('');
  const [hotelNights, setHotelNights] = useState(3);
  const [hotelRoom, setHotelRoom] = useState('غرفة ثنائية');

  // Car state
  const [carType, setCarType] = useState('سيارة سياحية مريحة');
  const [carPickup, setCarPickup] = useState('تيارت');
  const [carDropoff, setCarDropoff] = useState('تيارت');
  const [carDays, setCarDays] = useState(2);

  // Visa state
  const [visaCountry, setVisaCountry] = useState('');
  const [visaType, setVisaType] = useState('تأشيرة سياحية');
  const [visaDocsNote, setVisaDocsNote] = useState('');

  // International tour state
  const [intlDest, setIntlDest] = useState('');
  const [intlMonth, setIntlMonth] = useState('');

  const handleCardAction = (action: string) => {
    if (action === 'umrah-hajj' || action === 'programs') {
      onScrollToSection(action);
      return;
    }
    setActiveTab(action as ActiveServiceTab);
    const desk = document.getElementById('booking-desk');
    desk?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="services" className="py-20 md:py-24 bg-[#FAF8F2]">
      <div className="max-w-7xl mx-auto px-4 md:px-6 space-y-16">
        {/* Heading */}
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-bold text-[#7D5E18]">خدماتنا العشرة</p>
          <h2 className="text-3xl md:text-4xl font-extrabold text-[#06241B] leading-tight">
            {heading}
          </h2>
          <p className="text-[15px] text-[#334A41] leading-relaxed">{subtitle}</p>
        </div>

        {/* Clean 10-Service Editorial Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {TEN_SERVICES.map((srv) => {
            const Icon = srv.icon;
            return (
              <button
                key={srv.num}
                type="button"
                onClick={() => handleCardAction(srv.action)}
                className="group text-right bg-white border border-[#E2DAC8] rounded-2xl p-5 hover:border-[#C8A24D] transition-colors flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="w-10 h-10 rounded-xl bg-[#06241B] text-[#E5C97B] flex items-center justify-center group-hover:bg-[#0B4232] transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-mono-num font-bold text-[#C8A24D]">
                    {srv.num}
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-[15px] text-[#06241B] mb-1.5">{srv.title}</h3>
                  <p className="text-xs text-[#556B62] leading-relaxed">{srv.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Dedicated Interactive Service Request Desk */}
        <div
          id="booking-desk"
          className="bg-[#06241B] text-[#FAF8F2] rounded-3xl border border-[#C8A24D]/35 overflow-hidden bg-islamic-lattice"
        >
          <div className="p-6 md:p-10 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <p className="text-xs font-bold text-[#E5C97B] mb-1.5">مكتب الطلبات والحجز السريع</p>
                <h3 className="text-2xl md:text-3xl font-extrabold">
                  اطلب تذكرتك أو حجزك الفندقي أو ملف التأشيرة
                </h3>
              </div>
              <p className="text-xs text-[#FAF8F2]/75 max-w-sm leading-relaxed">
                يُرسل طلبك مباشرة إلى موظف الحجوزات في قاعدة بيانات الوكالة مع رقم متابعة فوري، دون عرض أسعار وهمية.
              </p>
            </div>

            {/* Segmented Service Tabs */}
            <div className="flex flex-wrap gap-2 p-1.5 rounded-xl bg-black/25 border border-white/10">
              {[
                { id: 'flight', label: 'تذاكر الطيران', icon: Plane },
                { id: 'ferry', label: 'تذاكر الباخرة', icon: Ship },
                { id: 'hotel', label: 'حجز الفنادق', icon: Building2 },
                { id: 'car', label: 'السيارات والنقل', icon: Car },
                { id: 'visa', label: 'التأشيرات', icon: FileCheck2 },
                { id: 'international', label: 'رحلات خارجية', icon: Globe2 },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as ActiveServiceTab)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#C8A24D] text-[#06241B]'
                        : 'text-[#FAF8F2]/85 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Tab Forms */}
            <div className="bg-white text-[#12211B] rounded-2xl p-6 md:p-7">
              {activeTab === 'flight' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">مدينة الانطلاق</label>
                      <input value={flightFrom} onChange={(e) => setFlightFrom(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">الوجهة *</label>
                      <input value={flightTo} onChange={(e) => setFlightTo(e.target.value)} placeholder="مثال: إسطنبول، دبي، جدة، باريس..." className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">نوع الرحلة</label>
                      <select value={flightTrip} onChange={(e) => setFlightTrip(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm">
                        <option>ذهاب وإياب</option>
                        <option>ذهاب فقط</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">تاريخ الذهاب</label>
                      <input type="date" value={flightDepDate} onChange={(e) => setFlightDepDate(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">تاريخ العودة</label>
                      <input type="date" value={flightRetDate} onChange={(e) => setFlightRetDate(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">درجة السفر</label>
                      <select value={flightClass} onChange={(e) => setFlightClass(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm">
                        <option>الدرجة الاقتصادية</option>
                        <option>درجة الأعمال</option>
                        <option>الدرجة الأولى</option>
                      </select>
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      onStartServiceBooking(
                        'flight',
                        `طلب تذكرة طيران: ${flightFrom} ← ${flightTo || 'وجهة غير محددة'}`,
                        {
                          from: flightFrom,
                          to: flightTo,
                          tripType: flightTrip,
                          departureDate: flightDepDate,
                          returnDate: flightRetDate,
                          cabinClass: flightClass,
                        }
                      )
                    }
                    className="px-6 py-3 rounded-xl bg-[#0B4232] text-[#FAF8F2] text-sm font-bold hover:bg-[#125B45] cursor-pointer"
                  >
                    إرسال طلب حجز تذكرة الطيران
                  </button>
                </div>
              )}

              {activeTab === 'ferry' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">شركة النقل البحري</label>
                      <input value={ferryCompany} onChange={(e) => setFerryCompany(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">ميناء الانطلاق</label>
                      <input value={ferryFromPort} onChange={(e) => setFerryFromPort(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">ميناء الوصول</label>
                      <input value={ferryToPort} onChange={(e) => setFerryToPort(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">تاريخ الذهاب</label>
                      <input type="date" value={ferryDepDate} onChange={(e) => setFerryDepDate(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">تاريخ العودة</label>
                      <input type="date" value={ferryRetDate} onChange={(e) => setFerryRetDate(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">المركبة المرافقة</label>
                      <select value={ferryVehicle} onChange={(e) => setFerryVehicle(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm">
                        <option>بدون سيارة</option>
                        <option>سيارة سياحية</option>
                        <option>سيارة نفعية / عائلية كبيرة</option>
                      </select>
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      onStartServiceBooking(
                        'ferry',
                        `طلب تذكرة باخرة: ${ferryFromPort} ← ${ferryToPort}`,
                        {
                          company: ferryCompany,
                          fromPort: ferryFromPort,
                          toPort: ferryToPort,
                          departureDate: ferryDepDate,
                          returnDate: ferryRetDate,
                          vehicle: ferryVehicle,
                        }
                      )
                    }
                    className="px-6 py-3 rounded-xl bg-[#0B4232] text-[#FAF8F2] text-sm font-bold hover:bg-[#125B45] cursor-pointer"
                  >
                    إرسال طلب حجز الباخرة
                  </button>
                </div>
              )}

              {activeTab === 'hotel' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">الدولة</label>
                      <input value={hotelCountry} onChange={(e) => setHotelCountry(e.target.value)} placeholder="الجزائر، تونس، تركيا..." className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">المدينة</label>
                      <input value={hotelCity} onChange={(e) => setHotelCity(e.target.value)} placeholder="اسم المدينة" className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">عدد الليالي</label>
                      <input type="number" min={1} max={60} value={hotelNights} onChange={(e) => setHotelNights(Math.max(1, Number(e.target.value) || 1))} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">نوع الغرفة</label>
                      <select value={hotelRoom} onChange={(e) => setHotelRoom(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm">
                        <option>غرفة فردية</option>
                        <option>غرفة ثنائية</option>
                        <option>غرفة ثلاثية</option>
                        <option>غرفة عائلية / جناح</option>
                      </select>
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      onStartServiceBooking(
                        'hotel',
                        `طلب حجز فندق: ${hotelCity || hotelCountry || 'وجهة فندقية'} (${hotelNights} ليالٍ)`,
                        { country: hotelCountry, city: hotelCity, nights: hotelNights, roomType: hotelRoom }
                      )
                    }
                    className="px-6 py-3 rounded-xl bg-[#0B4232] text-[#FAF8F2] text-sm font-bold hover:bg-[#125B45] cursor-pointer"
                  >
                    إرسال طلب حجز الفندق
                  </button>
                </div>
              )}

              {activeTab === 'car' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">نوع المركبة</label>
                      <select value={carType} onChange={(e) => setCarType(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm">
                        <option>سيارة سياحية مريحة</option>
                        <option>سيارة عائلية (7 مقاعد)</option>
                        <option>حافلة صغيرة (Minibus)</option>
                        <option>حافلة سياحية للمجموعات</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">مكان الاستلام</label>
                      <input value={carPickup} onChange={(e) => setCarPickup(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">مكان التسليم</label>
                      <input value={carDropoff} onChange={(e) => setCarDropoff(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">المدة (أيام)</label>
                      <input type="number" min={1} max={60} value={carDays} onChange={(e) => setCarDays(Math.max(1, Number(e.target.value) || 1))} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num" />
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      onStartServiceBooking(
                        'car',
                        `طلب نقل / سيارة: ${carType} (${carDays} أيام)`,
                        { vehicleType: carType, pickup: carPickup, dropoff: carDropoff, days: carDays }
                      )
                    }
                    className="px-6 py-3 rounded-xl bg-[#0B4232] text-[#FAF8F2] text-sm font-bold hover:bg-[#125B45] cursor-pointer"
                  >
                    إرسال طلب النقل / تأجير السيارة
                  </button>
                </div>
              )}

              {activeTab === 'visa' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">الدولة المطلوبة</label>
                      <input value={visaCountry} onChange={(e) => setVisaCountry(e.target.value)} placeholder="مثال: تركيا، السعودية، إسبانيا..." className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">نوع التأشيرة</label>
                      <select value={visaType} onChange={(e) => setVisaType(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm">
                        <option>تأشيرة سياحية</option>
                        <option>تأشيرة عمرة</option>
                        <option>تأشيرة عمل / زيارة</option>
                        <option>تأشيرة علاج / دراسة</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">حالة الوثائق المتوفرة</label>
                      <input value={visaDocsNote} onChange={(e) => setVisaDocsNote(e.target.value)} placeholder="مثال: جواز السفر جاهز، أحتاج قائمة الوثائق" className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                    </div>
                  </div>
                  <p className="text-xs text-[#556B62]">
                    بعد إرسال الطلب سيتواصل معك مسؤول الملفات لتزويدك بقائمة الوثائق الدقيقة المطلوبة ومتابعة حالة ملفك عبر بوابة الزبون.
                  </p>
                  <button
                    onClick={() =>
                      onStartServiceBooking(
                        'visa',
                        `طلب متابعة ملف تأشيرة: ${visaCountry || 'وجهة دولية'} (${visaType})`,
                        { country: visaCountry, visaType, documentsStatus: visaDocsNote }
                      )
                    }
                    className="px-6 py-3 rounded-xl bg-[#0B4232] text-[#FAF8F2] text-sm font-bold hover:bg-[#125B45] cursor-pointer"
                  >
                    فتح ملف تأشيرة جديد
                  </button>
                </div>
              )}

              {activeTab === 'international' && (
                <div className="space-y-4">
                  <p className="text-sm text-[#334A41]">
                    تُدار الوجهات الدولية الجديدة وأسعارها وصورها مباشرة من لوحة الإدارة. يمكنك أيضاً إرسال طلب استفسار لوجهة خارجية مخصصة:
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">الوجهة المرغوبة</label>
                      <input value={intlDest} onChange={(e) => setIntlDest(e.target.value)} placeholder="مثال: تونس، إسطنبول، ماليزيا، دبي..." className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334A41] mb-1">الفترة / الشهر المقترح</label>
                      <input value={intlMonth} onChange={(e) => setIntlMonth(e.target.value)} placeholder="مثال: عطلة الربيع / الصيف" className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      onStartServiceBooking(
                        'program',
                        `استفسار عن رحلة دولية: ${intlDest || 'وجهة خارجية'}`,
                        { destination: intlDest, preferredPeriod: intlMonth }
                      )
                    }
                    className="px-6 py-3 rounded-xl bg-[#0B4232] text-[#FAF8F2] text-sm font-bold hover:bg-[#125B45] cursor-pointer"
                  >
                    إرسال طلب رحلة خارجية
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
