import React from 'react';
import { Transaction } from '../../types';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { Naira } from './Naira';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  sale: Transaction | null;
  onRecordAnother: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  isOpen,
  onClose,
  sale,
  onRecordAnother
}) => {
  if (!isOpen || !sale) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 animate-fadeIn"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm bg-surface border border-slate-200/80 dark:border-white/[0.08] rounded-[var(--radius-lg)] shadow-[var(--elevation-overlay)] overflow-hidden transition-all transform scale-100 animate-slideUp">
        {/* Top confirmation badge */}
        <div className="bg-emerald-500/[0.08] dark:bg-emerald-500/[0.12] p-5 text-center border-b border-emerald-500/20">
          <div className="w-12 h-12 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto mb-2.5  shadow-emerald-500/25">
            <CheckCircle2 size={28} />
          </div>
          <h3 className="text-lg font-bold text-primary tracking-tight">
            Sale Recorded!
          </h3>
          <p className="text-xs font-mono text-success-text font-bold tracking-wider mt-0.5">
            {sale.id}
          </p>
        </div>

        {/* Receipt Slip Body */}
        <div className="p-5 space-y-3.5">
          {/* Services summary */}
          <div className="space-y-1.5 border-b border-dashed border-slate-200 dark:border-white/[0.1] pb-3.5">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">Services</span>
            {sale.items.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center text-xs">
                <span className="text-slate-800 dark:text-slate-200 font-medium">
                  {item.serviceName} {item.quantity > 1 ? `(x${item.quantity})` : ''}
                </span>
                <span className="font-semibold text-primary tabular-nums">
                  <Naira amount={item.total} />
                </span>
              </div>
            ))}
          </div>

          {/* Total Paid */}
          <div className="flex justify-between items-baseline py-0.5 border-b border-slate-100 dark:border-white/[0.06] pb-3">
            <span className="text-xs font-bold text-muted">Total Paid</span>
            <span className="text-2xl font-bold text-accent-text tabular-nums">
              <Naira amount={sale.totalAmount} className="text-2xl font-bold text-accent-text" />
            </span>
          </div>

          {/* Details Row */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-50 dark:bg-white/[0.03] p-2.5 rounded-xl border border-slate-100 dark:border-white/[0.05]">
              <span className="text-muted block text-xs uppercase font-bold tracking-wider">Payment</span>
              <span className="font-bold text-slate-800 dark:text-slate-200 capitalize">
                {sale.paymentMethod === 'transfer' ? 'Bank Transfer' : 'Cash'}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-white/[0.03] p-2.5 rounded-xl border border-slate-100 dark:border-white/[0.05]">
              <span className="text-muted block text-xs uppercase font-bold tracking-wider">Barber</span>
              <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">
                {sale.employeeName}
              </span>
            </div>
          </div>

          <div className="text-center text-xs text-muted font-mono">
            {sale.date} &bull; {sale.time}
          </div>
        </div>

        {/* Action Button */}
        <div className="p-4 bg-slate-50/80 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/[0.06]">
          <button
            onClick={() => {
              onClose();
              onRecordAnother();
            }}
            className="w-full py-3 bg-action-primary hover:bg-action-primary-hover text-action-primary-text font-bold text-sm rounded-[var(--radius-lg)]  shadow-amber-600/25 transition-all flex items-center justify-center space-x-2 stage-press"
          >
            <RotateCcw size={16} />
            <span>Record Another Sale</span>
          </button>
        </div>
      </div>
    </div>
  );
};
