import { showAlert } from './toast';

function formatAmount(amount: string) {
  const value = Number.parseFloat(amount);
  if (!Number.isFinite(value)) {
    return `₦${amount}`;
  }
  return `₦${value.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function notifyPaymentTransaction(params: {
  status: string;
  amount: string;
  reference?: string | null;
  action?: 'created' | 'updated' | 'deleted' | 'online';
}) {
  const formattedAmount = formatAmount(params.amount);
  const reference = params.reference ? ` Ref: ${params.reference}.` : '';

  if (params.status === 'completed') {
    const actionLabel =
      params.action === 'online'
        ? 'Online payment successful'
        : params.action === 'deleted'
          ? 'Payment removed'
          : params.action === 'updated'
            ? 'Payment updated'
            : 'Payment recorded';

    showAlert({
      type: 'success',
      title: actionLabel,
      message: `${formattedAmount} processed successfully.${reference}`,
    });
    return;
  }

  if (params.status === 'failed') {
    showAlert({
      type: 'error',
      title: 'Transaction failed',
      message: `Payment of ${formattedAmount} could not be completed.${reference}`,
    });
    return;
  }

  if (params.status === 'pending') {
    showAlert({
      type: 'info',
      title: 'Transaction pending',
      message: `Payment of ${formattedAmount} is awaiting confirmation.${reference}`,
    });
    return;
  }

  if (params.status === 'refunded') {
    showAlert({
      type: 'info',
      title: 'Payment refunded',
      message: `${formattedAmount} has been marked as refunded.${reference}`,
    });
    return;
  }

  showAlert({
    type: 'info',
    title: 'Transaction updated',
    message: `Payment status: ${params.status.replace(/_/g, ' ')}.`,
  });
}

export function notifyTransactionSuccess(title: string, message?: string) {
  showAlert({ type: 'success', title, message });
}

export function notifyTransactionError(title: string, message?: string) {
  showAlert({ type: 'error', title, message });
}

export function notifyTransactionInfo(title: string, message?: string) {
  showAlert({ type: 'info', title, message });
}
