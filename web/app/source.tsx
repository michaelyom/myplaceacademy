export function SourceNotice({ updatedAt }: { updatedAt: string | null }) {
  const d = updatedAt ? new Date(updatedAt) : null;
  const label = d
    ? `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
    : '확인 중';
  return (
    <p className="source">
      출처: 교육청 학원교습소정보(NEIS) · 갱신일 {label} · 단순 참고용이며 실제와 다를 수 있습니다.
    </p>
  );
}
