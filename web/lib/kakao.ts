// 카카오맵 JavaScript SDK를 한 번만 불러옵니다. 키는 NEXT_PUBLIC_KAKAO_JS_KEY (JavaScript 키, 공개 가능).
declare global {
  interface Window {
    kakao?: any;
  }
}

let loading: Promise<any> | null = null;

export function loadKakao(): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject(new Error('브라우저에서만 불러올 수 있어요'));
  if (window.kakao?.maps) return new Promise(resolve => window.kakao.maps.load(() => resolve(window.kakao)));
  if (loading) return loading;

  const key = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;
  if (!key) return Promise.reject(new Error('카카오 지도 키가 없어요'));

  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${key}&autoload=false`;
    script.async = true;
    script.onload = () => window.kakao.maps.load(() => resolve(window.kakao));
    script.onerror = () => {
      loading = null;
      reject(new Error('카카오 지도를 불러오지 못했어요'));
    };
    document.head.appendChild(script);
  });
  return loading;
}
