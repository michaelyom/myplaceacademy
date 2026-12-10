import { FavoritesList } from '@/components/FavoritesList';

export const metadata = { title: '관심 학원' };

export default function Favorites() {
  return (
    <div className="wrap">
      <h1 className="h1">관심 학원</h1>
      <p className="muted" style={{ marginBottom: 'var(--space-4)' }}>이 브라우저에만 저장돼요. 다른 기기에서는 보이지 않아요.</p>
      <FavoritesList />
    </div>
  );
}
