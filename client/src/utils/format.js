export function formatRs(value) {
  const num = Number(value);
  const safe = Number.isFinite(num) ? Math.round(num) : 0;
  return `Rs ${new Intl.NumberFormat('en-US').format(safe)}`;
}

export const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

export const ORDER_FLOW = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export function paymentMethodLabel(method) {
  if (method === 'jazzcash') return 'JazzCash';
  if (method === 'easypaisa') return 'EasyPaisa';
  return 'Cash on Delivery (COD)';
}

export function paymentStatusLabel(status) {
  if (status === 'paid') return 'Paid';
  if (status === 'pending_verification') return 'Pending Verification';
  return 'Unpaid (COD)';
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleString('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(dateStr);
  }
}

export function statusBadgeClass(status) {
  switch (status) {
    case 'Delivered':
      return 'bg-green-100 text-success border-green-200';
    case 'Shipped':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'Processing':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'Confirmed':
      return 'bg-primary-container text-on-primary-container border-primary/20';
    case 'Cancelled':
      return 'bg-red-100 text-error border-red-200';
    default:
      return 'bg-amber-100 text-warning border-amber-200';
  }
}
