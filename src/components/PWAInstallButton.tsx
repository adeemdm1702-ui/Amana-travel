import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  label?: string;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  label = 'تثبيت التطبيق',
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        onClick={() => void install()}
        className={`inline-flex items-center gap-2 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact
            ? 'px-3 py-1.5 text-xs border border-[#C8A24D]/50 text-[#E5C97B] hover:bg-[#C8A24D]/15'
            : 'px-4 py-2 text-sm bg-[#0B4232] text-[#FAF8F2] hover:bg-[#125B45]'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center gap-2 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            compact
              ? 'px-3 py-1.5 text-xs border border-[#C8A24D]/50 text-[#E5C97B] hover:bg-[#C8A24D]/15'
              : 'px-4 py-2 text-sm border border-[#0B4232]/30 text-[#0B4232] hover:bg-[#0B4232]/5'
          }`}
        >
          <Share className="w-4 h-4 shrink-0" />
          <span>{label}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white text-[#12211B] rounded-2xl max-w-sm w-full p-6 border border-[#E2DAC8]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-bold">تثبيت التطبيق على iPhone / iPad</h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 rounded-lg hover:bg-[#FAF8F2] cursor-pointer"
                  aria-label="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="text-sm text-[#334A41] space-y-2 list-decimal list-inside leading-relaxed">
                <li>اضغط على زر المشاركة في شريط Safari.</li>
                <li>مرر للأسفل واختر «إضافة إلى الشاشة الرئيسية».</li>
                <li>اضغط «إضافة» ليظهر تطبيق أمانة للسياحة على هاتفك.</li>
              </ol>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full py-2.5 bg-[#0B4232] text-[#FAF8F2] rounded-lg text-sm font-semibold cursor-pointer"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg bg-[#8A6208] text-white px-4 py-2 text-xs font-semibold border border-[#E5C97B]/40">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>وضع عدم الاتصال — يتم عرض البيانات المحفوظة مؤقتاً.</span>
    </div>
  );
};
