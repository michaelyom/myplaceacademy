import { CompareTable } from '@/components/CompareTable';

export const metadata = { title: '학원 비교' };

export default function Compare() {
  return (
    <div className="wrap">
      <h1 className="h1">학원 비교</h1>
      <CompareTable />
    </div>
  );
}
