'use client';

import { FAV_KEY, CMP_KEY, COMPARE_MAX, readList, writeList, useSavedList } from '@/lib/saved';

export type ActionTarget = { id: string; name: string; address: string | null; lat: number | null; lng: number | null };

export function SavedActions({ target, layout = 'panel' }: { target: ActionTarget; layout?: 'panel' | 'bar' }) {
  const favs = useSavedList(FAV_KEY);
  const cmp = useSavedList(CMP_KEY);
  const isFav = favs.includes(target.id);
  const inCmp = cmp.includes(target.id);
  const cmpFull = !inCmp && cmp.length >= COMPARE_MAX;

  function toggleFav() {
    const list = readList(FAV_KEY);
    writeList(FAV_KEY, list.includes(target.id) ? list.filter(x => x !== target.id) : [...list, target.id]);
  }

  function toggleCmp() {
    const list = readList(CMP_KEY);
    if (list.includes(target.id)) writeList(CMP_KEY, list.filter(x => x !== target.id));
    else if (list.length < COMPARE_MAX) writeList(CMP_KEY, [...list, target.id]);
  }

  // 카카오맵 길찾기 링크 (좌표가 있을 때)
  const directions = target.lat != null && target.lng != null
    ? `https://map.kakao.com/link/to/${encodeURIComponent(target.name)},${target.lat},${target.lng}`
    : null;

  if (layout === 'bar') {
    return (
      <>
        <button className="btn btn-line" type="button" onClick={toggleFav} aria-pressed={isFav}>
          {isFav ? '관심 저장됨' : '관심 저장'}
        </button>
        <button className="btn btn-secondary" type="button" onClick={toggleCmp} aria-pressed={inCmp} disabled={cmpFull}>
          {inCmp ? '비교에서 빼기' : cmpFull ? '비교 3곳 가득' : '비교에 담기'}
        </button>
      </>
    );
  }

  return (
    <>
      <button className="btn btn-line" type="button" onClick={toggleFav} aria-pressed={isFav}>
        {isFav ? '관심 저장됨' : '관심 저장'}
      </button>
      <button className="btn btn-secondary" type="button" onClick={toggleCmp} aria-pressed={inCmp} disabled={cmpFull}>
        {inCmp ? '비교에서 빼기' : cmpFull ? '비교 3곳 가득' : '비교에 담기'}
      </button>
      {directions ? (
        <a className="btn btn-line" href={directions} target="_blank" rel="noopener noreferrer">길찾기</a>
      ) : (
        <button className="btn btn-line" type="button" disabled>길찾기 (위치 미확인)</button>
      )}
    </>
  );
}
