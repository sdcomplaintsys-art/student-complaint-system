import { TicketStatus } from '@/types';

export default function StatusBadge({ status }: { status: TicketStatus }) {
  const styles: Record<TicketStatus, string> = {
    pending: 'bg-amber-100 text-amber-800 border-amber-200',
    ongoing: 'bg-teal-100 text-teal-800 border-teal-200',
    resolved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    rejected: 'bg-rose-100 text-rose-800 border-rose-200',
  };

  const labels: Record<TicketStatus, string> = {
    pending: 'Pending',
    ongoing: 'Ongoing',
    resolved: 'Resolved',
    rejected: 'Rejected',
  };

  return (
    <span
      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}