import React, { useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin } from 'lucide-react';
import type { Language } from '../types';

interface AgencyMapProps {
  lat: number;
  lng: number;
  agencyName: string;
  address: string;
  language: Language;
  heightClass?: string;
  editable?: boolean;
  onChangeCoords?: (lat: number, lng: number) => void;
}

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

const InnerMapMarker: React.FC<{
  lat: number;
  lng: number;
  agencyName: string;
  address: string;
}> = ({ lat, lng, agencyName, address }) => {
  const [open, setOpen] = useState(true);
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat, lng }}
        title={agencyName}
        onClick={() => setOpen((v) => !v)}
      >
        <Pin
          background="#0B4232"
          borderColor="#C8A24D"
          glyphColor="#E5C97B"
          scale={1.25}
        />
      </AdvancedMarker>
      {open && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={() => setOpen(false)}>
          <div className="text-right p-1 font-sans text-[#12211B]">
            <p className="font-bold text-sm text-[#0B4232]">{agencyName}</p>
            <p className="text-xs text-[#334A41] mt-1 leading-relaxed">{address}</p>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-[#0B4232] underline"
            >
              فتح الاتجاهات
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const AgencyMap: React.FC<AgencyMapProps> = ({
  lat,
  lng,
  agencyName,
  address,
  language,
  heightClass = 'h-[400px]',
  editable = false,
  onChangeCoords,
}) => {
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  if (!MAPS_API_KEY) {
    return (
      <div
        className={`${heightClass} w-full rounded-xl bg-[#06241B] text-[#FAF8F2] border border-[#C8A24D]/30 flex flex-col items-center justify-center p-6 text-center`}
      >
        <MapPin className="w-10 h-10 text-[#E5C97B] mb-3" />
        <p className="font-bold text-base mb-1">{agencyName}</p>
        <p className="text-sm text-[#FAF8F2]/80 max-w-md mb-4">{address}</p>
        <p className="text-xs font-mono-num text-[#E5C97B] mb-4">
          {lat.toFixed(6)}, {lng.toFixed(6)}
        </p>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8A24D] text-[#06241B] rounded-lg text-sm font-bold hover:bg-[#E5C97B] transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
          فتح الموقع والاتجاهات في Google Maps
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className={`${heightClass} w-full rounded-xl overflow-hidden border border-[#C8A24D]/30 relative`}>
        <APIProvider
          apiKey={MAPS_API_KEY}
          libraries={['marker']}
          language={language}
          region="DZ"
        >
          <GoogleMap
            mapId="DEMO_MAP_ID"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            defaultCenter={{ lat, lng }}
            center={editable ? { lat, lng } : undefined}
            defaultZoom={16}
            gestureHandling="greedy"
            className="w-full h-full"
            onClick={(ev) => {
              if (editable && onChangeCoords && ev.detail.latLng) {
                onChangeCoords(ev.detail.latLng.lat, ev.detail.latLng.lng);
              }
            }}
          >
            <InnerMapMarker lat={lat} lng={lng} agencyName={agencyName} address={address} />
          </GoogleMap>
        </APIProvider>
      </div>
      {editable && (
        <p className="text-xs text-[#556B62]">
          انقر على أي نقطة في الخريطة لنقل دبوس الوكالة إلى الموقع الدقيق مقابل حديقة الرحمة – تيارت.
          الإحداثيات الحالية:{' '}
          <span className="font-mono-num font-semibold text-[#0B4232]">
            {lat.toFixed(6)}, {lng.toFixed(6)}
          </span>
        </p>
      )}
    </div>
  );
};
