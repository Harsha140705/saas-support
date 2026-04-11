import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { clsx } from 'clsx';
import { useCreateTicketMutation } from '../api/ticketsApi';
import { RichTextEditor } from '../components/RichTextEditor';
import { TicketPriority } from '@support/types';

const schema = z.object({
  subject:         z.string().min(3, 'Subject must be at least 3 characters').max(255),
  description:     z.string().min(1, 'Description is required'),
  priority:        z.nativeEnum(TicketPriority),
  category:        z.string().optional(),
  tags:            z.string().optional(), // comma-separated → parsed to array
  requester_name:  z.string().min(1, 'Requester name required'),
  requester_email: z.string().email('Invalid email'),
  requester_phone: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const CATEGORIES = ['Technical Support', 'Billing', 'Feature Request', 'Bug Report', 'General Inquiry', 'Account'];
const PRIORITIES: { value: TicketPriority; label: string; color: string }[] = [
  { value: TicketPriority.Critical, label: 'Critical', color: 'text-red-400 border-red-500/30 bg-red-500/10' },
  { value: TicketPriority.Urgent,   label: 'Urgent',   color: 'text-rose-400 border-rose-500/30 bg-rose-500/10' },
  { value: TicketPriority.High,     label: 'High',     color: 'text-orange-400 border-orange-500/30 bg-orange-500/10' },
  { value: TicketPriority.Medium,   label: 'Medium',   color: 'text-amber-400 border-amber-500/30 bg-amber-500/10' },
  { value: TicketPriority.Low,      label: 'Low',      color: 'text-blue-400 border-blue-500/30 bg-blue-500/10' },
];

export default function TicketCreatePage() {
  const navigate = useNavigate();
  const [createTicket, { isLoading }] = useCreateTicketMutation();

  const { register, handleSubmit, control, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      priority: TicketPriority.Medium,
      description: '',
      subject: '',
      requester_name: '',
      requester_email: '',
      category: '',
      tags: '',
      requester_phone: '',
    } as any,
  });

  const selectedPriority = watch('priority');

  const onSubmit = async (data: FormData) => {
    const tags  = data.tags ? data.tags.split(',').map((t) => t.trim()).filter(Boolean) : [];
    const result = await createTicket({ ...data, tags } as any);
    if ('data' in result && result.data?.success && result.data?.data) {
      navigate(`/tickets/${result.data.data.id}`);
    }
  };

  const inputCls = (err?: { message?: string }) =>
    clsx('w-full bg-neutral-800/60 border rounded-xl px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-1 transition-all',
      err ? 'border-red-500/60 focus:ring-red-500/40' : 'border-neutral-700/60 focus:ring-primary-500/40');

  return (
    <div className="flex flex-col h-full page-enter">
      {/* Header */}
      <div className="flex items-center gap-4 px-6 py-4 border-b border-neutral-800/60 bg-neutral-900/40 flex-shrink-0">
        <button onClick={() => navigate(-1)} className="text-neutral-500 hover:text-neutral-300 transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
          </svg>
        </button>
        <h1 className="text-lg font-bold text-neutral-100">New Ticket</h1>
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto">
        <form onSubmit={handleSubmit(onSubmit as any)} className="max-w-3xl mx-auto px-6 py-8 space-y-6">

          {/* Subject */}
          <div>
            <label className="block text-xs font-semibold text-neutral-400 mb-2">Subject <span className="text-red-400">*</span></label>
            <input {...register('subject')} placeholder="Brief description of the issue"
              className={inputCls(errors.subject)} />
            {errors.subject && <p className="mt-1 text-xs text-red-400">{errors.subject.message}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-neutral-400 mb-2">Description <span className="text-red-400">*</span></label>
            <div className="bg-neutral-800/40 border border-neutral-700/60 rounded-xl overflow-hidden focus-within:ring-1 focus-within:ring-primary-500/40 transition-all">
              <Controller
                name="description"
                control={control}
                render={({ field }) => (
                  <RichTextEditor content={field.value} onChange={field.onChange} placeholder="Describe the issue in detail…" />
                )}
              />
            </div>
            {errors.description && <p className="mt-1 text-xs text-red-400">{errors.description.message}</p>}
          </div>

          {/* Priority */}
          <div>
            <label className="block text-xs font-semibold text-neutral-400 mb-2">Priority</label>
            <div className="flex items-center gap-2 flex-wrap">
              {PRIORITIES.map((p) => (
                <label key={p.value} className={clsx('flex items-center gap-1.5 px-3 py-1.5 rounded-xl border cursor-pointer text-xs font-medium transition-all',
                  selectedPriority === p.value ? p.color : 'border-neutral-700/40 text-neutral-500 hover:border-neutral-600')}>
                  <input type="radio" value={p.value} {...register('priority')} className="sr-only" />
                  {p.label}
                </label>
              ))}
            </div>
          </div>

          {/* Category + Tags */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-400 mb-2">Category</label>
              <select {...register('category')} className={inputCls()}>
                <option value="">Select category…</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-400 mb-2">Tags <span className="text-neutral-600 font-normal">(comma separated)</span></label>
              <input {...register('tags')} placeholder="e.g. billing, urgent, api"
                className={inputCls()} />
            </div>
          </div>

          {/* Requester info */}
          <div className="p-5 rounded-2xl border border-neutral-800/60 bg-neutral-900/30 space-y-4">
            <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Requester Information</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-500 mb-1.5">Full name <span className="text-red-400">*</span></label>
                <input {...register('requester_name')} placeholder="Jane Smith" className={inputCls(errors.requester_name)} />
                {errors.requester_name && <p className="mt-1 text-xs text-red-400">{errors.requester_name.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-500 mb-1.5">Email <span className="text-red-400">*</span></label>
                <input {...register('requester_email')} type="email" placeholder="jane@company.com" className={inputCls(errors.requester_email)} />
                {errors.requester_email && <p className="mt-1 text-xs text-red-400">{errors.requester_email.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-500 mb-1.5">Phone</label>
                <input {...register('requester_phone')} type="tel" placeholder="+1 555 000 0000" className={inputCls()} />
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" onClick={() => navigate(-1)}
              className="px-4 py-2.5 rounded-xl border border-neutral-700/50 text-sm text-neutral-400 hover:border-neutral-600 hover:text-neutral-200 transition-all">
              Cancel
            </button>
            <button type="submit" disabled={isLoading}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold text-sm hover:from-primary-400 hover:to-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-primary-500/20">
              {isLoading ? 'Creating…' : 'Create Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
