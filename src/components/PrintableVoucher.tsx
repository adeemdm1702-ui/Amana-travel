import React from 'react';
import { Printer, X } from 'lucide-react';
import { BOOKING_TYPE_LABELS, formatDzd, STATUS_META } from '../data/seedData';
import type { AgencySettings, Booking } from '../types';
import { BrandMark } from './BrandMark';

interface PrintableVoucherProps {
  booking: Booking;
  settings: AgencySettings;
  onClose: () => void;
}

export const PrintableVoucher: React.FC<PrintableVoucherProps> = ({
  booking,
  settings,
  onClose,
}) => {
  const remaining = Math.max(0, (booking.totalAmount || 0) - (booking.paidAmount || 0));
  const statusLabel = STATUS_META[booking.status]?.ar ?? booking.status;
  const typeLabel = BOOKING_TYPE_LABELS[booking.bookingType]?.ar ?? booking.bookingType;

  return (
    <div className="fixed inset-0 z-[70] bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white text-[#12211B] rounded-2xl max-w-3xl w-full overflow-hidden border border-[#E2DAC8] print-area my-auto">
        <div className="no-print flex items-center justify-between px-6 py-4 border-b border-[#E2DAC8] bg-[#FAF8F2]">
          <h3 className="font-bold text-base">وصل حجز رسمي — {booking.bookingNumber}</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B4232] text-[#FAF8F2] rounded-lg text-sm font-semibold hover:bg-[#125B45] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              طباعة / حفظ PDF
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-[#F1ECE0] cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div dir="rtl" className="p-8 space-y-6">
          {/* Header with Official Logo */}
          <div className="flex items-start justify-between gap-4 border-b-2 border-[#0B4232] pb-6">
            <div className="flex items-center gap-4">
              <BrandMark variant="print" size="lg" />
              <div>
                <h1 className="text-2xl font-extrabold text-[#06241B]">{settings.agencyNameAr}</h1>
                <p className="text-sm text-[#334A41] mt-0.5">{settings.agencyNameFr}</p>
                <p className="text-xs text-[#556B62] mt-1">{settings.addressAr}</p>
              </div>
            </div>
            <div className="text-left">
              <p className="text-xs text-[#556B62]">رقم الحجز المرجعي</p>
              <p className="text-lg font-mono-num font-bold text-[#0B4232] mt-0.5">
                {booking.bookingNumber}
              </p>
              <p className="text-xs font-semibold text-[#7D5E18] mt-1">الحالة: {statusLabel}</p>
            </div>
          </div>

          {/* Client & Booking Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2 border border-[#E2DAC8] rounded-xl p-4">
              <h2 className="text-sm font-bold text-[#0B4232] mb-2">بيانات العميل</h2>
              <p className="text-sm"><span className="text-[#556B62]">الاسم الكامل:</span> {booking.customerName}</p>
              <p className="text-sm"><span className="text-[#556B62]">الهاتف:</span> <span className="font-mono-num" dir="ltr">{booking.customerPhone}</span></p>
              {booking.customerEmail && (
                <p className="text-sm"><span className="text-[#556B62]">البريد الإلكتروني:</span> {booking.customerEmail}</p>
              )}
              {booking.documentNumber && (
                <p className="text-sm"><span className="text-[#556B62]">رقم الوثيقة:</span> <span className="font-mono-num">{booking.documentNumber}</span></p>
              )}
            </div>

            <div className="space-y-2 border border-[#E2DAC8] rounded-xl p-4">
              <h2 className="text-sm font-bold text-[#0B4232] mb-2">تفاصيل الطلب</h2>
              <p className="text-sm"><span className="text-[#556B62]">نوع الخدمة:</span> {typeLabel}</p>
              <p className="text-sm"><span className="text-[#556B62]">البرنامج:</span> {booking.programTitle}</p>
              <p className="text-sm"><span className="text-[#556B62]">عدد المسافرين:</span> <span className="font-mono-num">{booking.travelersCount}</span></p>
              {booking.roomType && (
                <p className="text-sm"><span className="text-[#556B62]">نوع الغرفة:</span> {booking.roomType}</p>
              )}
              {booking.halfBoard && (
                <p className="text-sm text-[#0B4232] font-semibold">+ وجبتي الفطور والعشاء بمكة</p>
              )}
            </div>
          </div>

          {/* Payment Summary Table */}
          <div className="border border-[#E2DAC8] rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-[#FAF8F2] text-[#06241B]">
                <tr>
                  <th className="py-3 px-4 text-right font-bold">البيان المالي</th>
                  <th className="py-3 px-4 text-left font-bold">المبلغ / التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DAC8]">
                <tr>
                  <td className="py-3 px-4 text-[#334A41]">المبلغ الإجمالي المقدر</td>
                  <td className="py-3 px-4 text-left font-mono-num font-bold">
                    {booking.totalAmount > 0 ? formatDzd(booking.totalAmount) : 'قيد التسعير والتأكيد'}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 text-[#334A41]">المبلغ المؤكد والمقبوض</td>
                  <td className="py-3 px-4 text-left font-mono-num font-bold text-[#0A5A37]">
                    {formatDzd(booking.paidAmount || 0)}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 text-[#334A41]">المبلغ المتبقي</td>
                  <td className="py-3 px-4 text-left font-mono-num font-bold text-[#8A6208]">
                    {booking.totalAmount > 0 ? formatDzd(remaining) : '—'}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 text-[#334A41]">طريقة الدفع والمرجع</td>
                  <td className="py-3 px-4 text-left font-mono-num">
                    {booking.paymentMethod.toUpperCase()}
                    {booking.paymentReference ? ` — ${booking.paymentReference}` : ''}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {booking.notes && (
            <div className="bg-[#FAF8F2] rounded-xl p-4 text-xs text-[#334A41]">
              <span className="font-bold text-[#06241B]">ملاحظات العميل: </span>
              {booking.notes}
            </div>
          )}

          {/* Footer Disclaimer */}
          <div className="border-t border-[#E2DAC8] pt-4 text-xs text-[#556B62] flex flex-wrap items-center justify-between gap-2">
            <div>
              <p>الهاتف: <span className="font-mono-num" dir="ltr">{settings.primaryPhone}</span> · البريد: {settings.email}</p>
              <p className="mt-1">ملاحظة: لا يُعد هذا الوصل تأكيداً نهائياً للسفر إلا بعد حالة «مؤكد» وموافقة الإدارة المالية على الدفع.</p>
            </div>
            <div className="border border-dashed border-[#C8A24D] rounded-lg px-5 py-3 text-center text-[#0B4232] font-bold">
              ختم وإمضاء الوكالة
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
