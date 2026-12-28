import React from 'react';
import { OFFICIAL_LOGO_PATH } from '../data/seedData';

interface BrandMarkProps {
  variant?: 'dark' | 'light' | 'print';
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  label?: string;
}

/**
 * Renders the authentic official AMANA TRAVEL Tiaret logo without altering
 * its original design or typography.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  variant = 'dark',
  size = 'md',
  showText = false,
  label = 'أمانة',
}) => {
  const dim = size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-20 h-20' : 'w-12 h-12';
  const frameClass =
    variant === 'light' || variant === 'print'
      ? 'ring-2 ring-[#C8A24D]/70 bg-[#06241B]'
      : 'ring-1 ring-[#C8A24D]/50 bg-[#06241B]';

  return (
    <div className="inline-flex items-center gap-3 shrink-0">
      <div className={`${dim} rounded-xl overflow-hidden shrink-0 ${frameClass}`}>
        <img
          src={OFFICIAL_LOGO_PATH}
          alt="شعار وكالة أمانة للسياحة والأسفار – تيارت"
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
      </div>
      {showText && (
        <span
          className={`font-bold whitespace-nowrap tracking-tight ${
            variant === 'light' || variant === 'print' ? 'text-[#06241B]' : 'text-[#FAF8F2]'
          } ${size === 'lg' ? 'text-xl' : 'text-base'}`}
        >
          {label}
        </span>
      )}
    </div>
  );
};
