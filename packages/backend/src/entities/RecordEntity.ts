export type RecordType = 'VINYL' | 'CD';

export interface RecordEntity {
  id: string;
  title: string;
  date: Date | null;
  label: string | null;
  refLabel: string | null;
  type: RecordType;
  createdAt: Date;
  updatedAt: Date;
}
