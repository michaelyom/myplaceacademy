export default function Loading() {
  return (
    <div className="wrap" role="status" aria-live="polite">
      <h1 className="h1">학원 검색</h1>
      <div className="search-loading">
        <span className="spinner" aria-hidden="true" />
        <span>검색 중이에요…</span>
      </div>
    </div>
  );
}
