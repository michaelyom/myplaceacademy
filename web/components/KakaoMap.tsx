'use client';

import { useEffect, useRef, useState } from 'react';
import { loadKakao } from '@/lib/kakao';

export type MapPoint = { id: string; name: string; lat: number; lng: number; href?: string };

const PAJU_CENTER = { lat: 37.7598, lng: 126.7800 }; // 파주시청 부근

export function KakaoMap({ points, height = 480, single = false }: { points: MapPoint[]; height?: number; single?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadKakao()
      .then(kakao => {
        if (cancelled || !ref.current) return;
        const map = new kakao.maps.Map(ref.current, {
          center: new kakao.maps.LatLng(PAJU_CENTER.lat, PAJU_CENTER.lng),
          level: single ? 3 : 7,
        });
        const bounds = new kakao.maps.LatLngBounds();
        points.forEach(p => {
          const pos = new kakao.maps.LatLng(p.lat, p.lng);
          const marker = new kakao.maps.Marker({ position: pos, title: p.name });
          marker.setMap(map);
          bounds.extend(pos);
          kakao.maps.event.addListener(marker, 'click', () => {
            if (p.href) window.location.href = p.href;
          });
        });
        if (!single && points.length > 1) map.setBounds(bounds);
        if (single && points.length === 1) map.setCenter(new kakao.maps.LatLng(points[0].lat, points[0].lng));
      })
      .catch(e => setError(e instanceof Error ? e.message : '지도를 불러오지 못했어요'));
    return () => {
      cancelled = true;
    };
  }, [points, single]);

  if (error) {
    return <div className="map-box" style={{ minHeight: height }}>{error}. 목록으로 확인해 주세요.</div>;
  }
  return <div ref={ref} style={{ width: '100%', height, borderRadius: 'var(--radius-lg)', overflow: 'hidden', background: 'var(--map-bg)' }} aria-label="학원 위치 지도" />;
}
