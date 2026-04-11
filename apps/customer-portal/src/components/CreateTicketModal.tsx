import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useCreateTicketMutation } from '@support/store';
import { useSelector } from 'react-redux';
import type { RootState } from '@support/store';
import type { TicketCreateInput } from '@support/types';
import { X, Loader2 } from 'lucide-react';
import { clsx } from 'clsx';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

const schema = z.object({
  subject: z.string().min(5, 'Subject must be at least 5 characters'),
  description: z.string().min(10, 'Please provide more details (min 10 characters)'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
});
type FormType = z.infer<typeof schema>;

export function CreateTicketModal({ onClose }: { onClose: () => void }) {
  const tenantId = useSelector((state: RootState) => state.auth.tenantId);
  const [createTicket, { isLoading }] = useCreateTicketMutation();
  const [errorDetails, setErrorDetails] = useState('');

  const { register, handleSubmit, formState: { errors } } = useForm<FormType>({
    resolver: zodResolver(schema),
    defaultValues: { priority: 'medium' }
  });

  const onSubmit = async (data: FormType) => {
    try {
      await createTicket({ data: data as unknown as TicketCreateInput, tenantId: tenantId! }).unwrap();
      onClose();
    } catch (err: any) {
      setErrorDetails(err?.data?.detail || 'Failed to submit request');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div 
        className="w-full max-w-lg bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 bg-neutral-900/50">
          <h2 className="text-lg font-bold text-white">Submit a Request</h2>
          <button onClick={onClose} className="p-2 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">
          {errorDetails && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {errorDetails}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-neutral-300 mb-1.5">Subject</label>
            <input 
              {...register('subject')}
              className={clsx(
                "w-full px-4 py-2 bg-neutral-950 border rounded-xl text-neutral-200 focus:border-primary-500 outline-none transition-all placeholder:text-neutral-600",
                errors.subject ? "border-red-500/50" : "border-neutral-800"
              )}
              placeholder="Brief summary of the issue..."
            />
            {errors.subject && <p className="mt-1 text-xs text-red-400">{errors.subject.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-300 mb-1.5">Priority</label>
            <select 
              {...register('priority')}
              className="w-full px-4 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-neutral-200 focus:border-primary-500 outline-none transition-all appearance-none"
            >
              <option value="low">Low - General query</option>
              <option value="medium">Medium - Something is not working</option>
              <option value="high">High - Important function is broken</option>
              <option value="urgent">Urgent - System down/Critical</option>
            </select>
            {errors.priority && <p className="mt-1 text-xs text-red-400">{errors.priority.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-300 mb-1.5">Description</label>
            <textarea 
              {...register('description')}
              rows={4}
              className={clsx(
                "w-full px-4 py-3 bg-neutral-950 border rounded-xl text-neutral-200 focus:border-primary-500 outline-none transition-all placeholder:text-neutral-600 resize-none",
                errors.description ? "border-red-500/50" : "border-neutral-800"
              )}
              placeholder="Provide as much detail as possible..."
            />
            {errors.description && <p className="mt-1 text-xs text-red-400">{errors.description.message}</p>}
          </div>

          <div className="pt-2 flex justify-end gap-3 border-t border-neutral-800/80 mt-2 p-2 -mx-6 -mb-6 px-6 pb-6 pt-4 bg-neutral-900/80">
            <button 
              type="button" 
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl font-medium text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit"
              disabled={isLoading}
              className="px-6 py-2.5 rounded-xl font-medium bg-primary-600 hover:bg-primary-500 text-white disabled:opacity-50 disabled:cursor-not-allowed transition transform active:scale-[0.98] flex items-center gap-2 shadow-[0_0_15px_rgba(99,102,241,0.2)]"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {isLoading ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
