'use client';

import { useSyncExternalStore } from 'react';

// 로그인 없이 이 브라우저에만 저장합니다 (관심 학원, 비교 목록).
export const FAV_KEY = 'myacademy.favorites';
export const CMP_KEY = 'myacademy.compare';
export const COMPARE_MAX = 3;

const EVENT = 'myacademy:saved';

export function readList(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const v = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    return Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function writeList(key: string, list: string[]) {
  window.localStorage.setItem(key, JSON.stringify(list));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

// 목록이 바뀌면 다시 그립니다. 서버에서는 빈 목록으로 그립니다.
export function useSavedList(key: string): string[] {
  const raw = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(key) ?? '[]',
    () => '[]',
  );
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
