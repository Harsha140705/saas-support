import { useParams, useNavigate, Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { clsx } from 'clsx';
import {
  useGetTicketQuery,
  useUpdateTicketMutation,
} from '../api/ticketsApi';
import { RichTextEditor } from '../components/RichTextEditor';
import { EmptyState } from '../components/shared';
import { TicketPriority } from '@support/types';

const schema = z.object({
  subject:  z.string().min(3).max(255),
  description: z.string().min(1),
  priority: z.nativeEnum(TicketPriority),
  category: z.string().optional(),
  tags:     z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const PRIORITIES: { value: TicketPriority; label: string }[] = [
  { value: TicketPriority.Critical, label: 'Critical' },
  { value: TicketPriority.Urgent,   label: 'Urgent' },
  { value: TicketPriority.High,     label: 'High' },
  { value: TicketPriority.Medium,   label: 'Medium' },
  { value: TicketPriority.Low,      label: 'Low' },
];
const CATEGORIES = ['Technical Support', 'Billing', 'Feature Request', 'Bug Report', 'General Inquiry', 'Account'];

const inputCls = (err?: { message?: string }) =>
  clsx('w-full bg-neutral-800/60 border rounded-xl px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-1 transition-all',
    err ? 'border-red-500/60 focus:ring-red-500/40' : 'border-neutral-700/60 focus:ring-primary-500/40');

export default function TicketEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: res, isLoading } = useGetTicketQuery(id!);
  const [updateTicket, { isLoading: saving }] = useUpdateTicketMutation();
  const ticket = res?.data;

  const { register, handleSubmit, control, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { priority: TicketPriority.Medium, description: '' },
    values: ticket ? {
      subject: ticket.subject,
      description: ticket.description,
      priority: ticket.priority as any,
      category: ticket.category ?? '',
      tags: ticket.tags?.join(', ') ?? '',
    } : undefined,
  });

  const selectedPriority = watch('priority');

  const onSubmit = async (data: FormData) => {
    const tags = data.tags ? data.tags.split(',').map((t) => t.trim()).filter(Boolean) : [];
    await updateTicket({ id: id!, body: { ...data, tags } as any });
    navigate(`/tickets/${id}`);
  };

  if (isLoading) {
    return <div className="flex-1 p-6 space-y-4">{[...Array(5)].map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>;
  }
  if (!ticket) {
    return <EmptyState title="Ticket not found" icon="🔍" />;
  }

  return (
    <div className="flex flex-col h-full page-enter">
      <div className="flex items-center gap-4 px-6 py-4 border-b border-neutral-800/60 bg-neutral-900/40 flex-shrink-0">
        <Link to={`/tickets/${id}`} className="text-neutral-500 hover:text-neutral-300 transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
          </svg>
        </Link>
        <div>
          <h1 className="text-lg font-bold text-neutral-100">Edit Ticket</h1>
          <p className="text-xs text-neutral-500">#{ticket.number} — {ticket.subject}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <form onSubmit={handleSubmit(onSubmit)} className="max-w-3xl mx-auto px-6 py-8 space-y-6">
          <div>
            <label className="block text-xs font-semibold text-neutral-400 mb-2">Subject</label>
            <input {...register('subject')} className={inputCls(errors.subject)} />
            {errors.subject && <p className="mt-1 text-xs text-red-400">{errors.subject.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-400 mb-2">Description</label>
            <div className="bg-neutral-800/40 border border-neutral-700/60 rounded-xl overflow-hidden">
              <Controller
                name="description" control={control}
                render={({ field }) => (
                  <RichTextEditor content={field.value} onChange={field.onChange} placeholder="Describe the issue…" />
                )}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-400 mb-2">Priority</label>
            <div className="flex gap-2 flex-wrap">
              {PRIORITIES.map((p) => (
                <label key={p.value} className={clsx('px-3 py-1.5 rounded-xl border cursor-pointer text-xs font-medium transition-all capitalize',
                  selectedPriority === p.value ? `priority-${p.value} border-current/30 bg-current/10` : 'border-neutral-700/40 text-neutral-500 hover:border-neutral-600')}>
                  <input type="radio" value={p.value} {...register('priority')} className="sr-only" />{p.label}
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-400 mb-2">Category</label>
              <select {...register('category')} className={inputCls()}>
                <option value="">—</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-400 mb-2">Tags</label>
              <input {...register('tags')} placeholder="comma separated" className={inputCls()} />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link to={`/tickets/${id}`}
              className="px-4 py-2.5 rounded-xl border border-neutral-700/50 text-sm text-neutral-400 hover:border-neutral-600 transition-all">Cancel</Link>
            <button type="submit" disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-400 text-white font-semibold text-sm disabled:opacity-50 transition-all">
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
