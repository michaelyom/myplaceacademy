import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="wrap" style={{ padding: 'var(--space-10) 0', textAlign: 'center' }}>
      <h1 className="h2">찾을 수 없는 페이지예요</h1>
      <p className="muted">학원 정보가 바뀌었거나 주소가 잘못됐어요.</p>
      <Link className="btn btn-primary" href="/" style={{ marginTop: 'var(--space-4)' }}>홈으로</Link>
    </div>
  );
}
