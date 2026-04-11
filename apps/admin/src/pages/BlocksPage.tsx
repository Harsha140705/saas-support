import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { clsx } from 'clsx';
import {
  useListBlocksQuery, useCreateBlockMutation, useBulkCreateBlocksMutation,
  useUpdateBlockMutation, useDeleteBlockMutation,
  type Block,
} from '../api/adminApi';
import { Btn, PageHeader, useToast } from '../components/shared';
import { Plus, Building2, Users, Layers, Mail, Search } from 'lucide-react';

// ── Schemas ──────────────────────────────────────────────────────────────────
const blockSchema = z.object({
  name:          z.string().min(2, 'Name must be at least 2 characters'),
  description:   z.string().optional(),
  contact_email: z.string().email('Invalid email').optional().or(z.literal('')),
  manager_name:  z.string().optional(),
  unit_count:    z.coerce.number().int().min(0).optional().or(z.literal('')),
  floor_count:   z.coerce.number().int().min(0).optional().or(z.literal('')),
});
type BlockForm = z.infer<typeof blockSchema>;

const bulkSchema = z.object({ raw: z.string().min(1, 'Enter at least one block name') });

// ── Helpers ───────────────────────────────────────────────────────────────────
function initials(name: string) {
  return name.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('');
}

const CARD_COLORS = [
  'bg-primary-50 text-primary-700 border-primary-200',
  'bg-violet-50 text-violet-700 border-violet-200',
  'bg-sky-50 text-sky-700 border-sky-200',
  'bg-emerald-50 text-emerald-700 border-emerald-200',
  'bg-amber-50 text-amber-700 border-amber-200',
  'bg-rose-50 text-rose-700 border-rose-200',
];
function cardColor(id: string) {
  const n = id.charCodeAt(0) + id.charCodeAt(id.length - 1);
  return CARD_COLORS[n % CARD_COLORS.length];
}

// ── Block Card ────────────────────────────────────────────────────────────────
function BlockCard({ block, onEdit, onDelete, deleting }: {
  block: Block;
  onEdit: (b: Block) => void;
  onDelete: (id: string) => void;
  deleting: boolean;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const color = cardColor(block.id);

  return (
    <div className={clsx(
      'admin-card p-4 flex flex-col gap-3 hover:shadow-md transition-all admin-in group',
      !block.is_active && 'opacity-60',
    )}>
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold border flex-shrink-0', color)}>
          {initials(block.name)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-slate-800 truncate">{block.name}</p>
            {!block.is_active && (
              <span className="text-[9px] font-bold bg-slate-100 text-slate-500 border border-slate-200 px-1.5 py-0.5 rounded-full uppercase">
                Inactive
              </span>
            )}
          </div>
          {block.description && (
            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{block.description}</p>
          )}
        </div>
      </div>

      {/* Meta grid */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
        {block.manager_name && (
          <div className="flex items-center gap-1.5 text-slate-600">
            <Users className="w-3 h-3 text-slate-400" />
            <span className="truncate">{block.manager_name}</span>
          </div>
        )}
        {block.contact_email && (
          <div className="flex items-center gap-1.5 text-slate-600">
            <Mail className="w-3 h-3 text-slate-400" />
            <span className="truncate">{block.contact_email}</span>
          </div>
        )}
        {block.unit_count != null && (
          <div className="flex items-center gap-1.5 text-slate-600">
            <Building2 className="w-3 h-3 text-slate-400" />
            <span>{block.unit_count} units</span>
          </div>
        )}
        {block.floor_count != null && (
          <div className="flex items-center gap-1.5 text-slate-600">
            <Layers className="w-3 h-3 text-slate-400" />
            <span>{block.floor_count} floors</span>
          </div>
        )}
      </div>

      {/* Tags */}
      {block.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {block.tags.map(tag => (
            <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full bg-primary-50 border border-primary-200 text-primary-700 font-medium">
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
        <button className="text-xs text-slate-500 hover:text-primary-600 hover:bg-primary-50 transition-colors px-2.5 py-1.5 rounded-lg border border-transparent hover:border-primary-100 font-medium"
          onClick={() => onEdit(block)}>
          Edit
        </button>
        {!confirmDelete ? (
          <button className="ml-auto text-xs text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors px-2.5 py-1.5 rounded-lg border border-transparent hover:border-red-100 font-medium"
            onClick={() => setConfirmDelete(true)}>
            Delete
          </button>
        ) : (
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-[10px] text-red-500 font-medium">Confirm?</span>
            <button className="text-[10px] font-bold text-red-600 border border-red-300 bg-red-50 px-2.5 py-0.5 rounded-full hover:bg-red-100 disabled:opacity-40 transition-colors"
              disabled={deleting}
              onClick={() => { onDelete(block.id); setConfirmDelete(false); }}>
              {deleting ? '…' : 'Yes, delete'}
            </button>
            <button className="text-[10px] text-slate-500 border border-slate-200 px-2.5 py-0.5 rounded-full hover:bg-slate-100 transition-colors"
              onClick={() => setConfirmDelete(false)}>
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Block Modal ───────────────────────────────────────────────────────────────
function BlockModal({ initial, onClose, onCreate, onUpdate }: {
  initial?: Block | null;
  onClose: () => void;
  onCreate: (data: BlockForm) => Promise<void>;
  onUpdate: (id: string, data: BlockForm) => Promise<void>;
}) {
  const isEdit = !!initial;
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<BlockForm>({
    resolver: zodResolver(blockSchema),
    defaultValues: {
      name:          initial?.name          ?? '',
      description:   initial?.description   ?? '',
      contact_email: initial?.contact_email ?? '',
      manager_name:  initial?.manager_name  ?? '',
      unit_count:    initial?.unit_count    ?? '',
      floor_count:   initial?.floor_count   ?? '',
    },
  });

  const onSubmit = handleSubmit(async (d) => {
    if (isEdit && initial) await onUpdate(initial.id, d);
    else await onCreate(d);
    onClose();
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 space-y-5 admin-in"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800">{isEdit ? 'Edit Block' : 'New Block'}</h2>
          <button className="text-slate-400 hover:text-slate-600 text-lg leading-none" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="label">Block Name <span className="text-red-500">*</span></label>
            <input {...register('name')} className={clsx('field', errors.name && 'field-error')}
              placeholder="Block A, Engineering Wing, Floor 3" />
            {errors.name && <p className="error-msg">{errors.name.message}</p>}
          </div>
          <div>
            <label className="label">Description</label>
            <textarea {...register('description')} className="field resize-none h-16"
              placeholder="Optional description…" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Manager</label>
              <input {...register('manager_name')} className="field" placeholder="Name" />
            </div>
            <div>
              <label className="label">Contact Email</label>
              <input {...register('contact_email')} type="email"
                className={clsx('field', errors.contact_email && 'field-error')}
                placeholder="manager@org.com" />
              {errors.contact_email && <p className="error-msg">{errors.contact_email.message}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Units / Rooms</label>
              <input {...register('unit_count')} type="number" min="0" className="field" placeholder="0" />
            </div>
            <div>
              <label className="label">Floors</label>
              <input {...register('floor_count')} type="number" min="0" className="field" placeholder="0" />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Btn type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Block'}
            </Btn>
            <Btn variant="secondary" type="button" onClick={onClose}>Cancel</Btn>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Bulk Import Modal ─────────────────────────────────────────────────────────
function BulkImportModal({ onClose, onBulk }: { onClose: () => void; onBulk: (names: string[]) => Promise<void> }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ raw: string }>({
    resolver: zodResolver(bulkSchema),
  });
  const onSubmit = handleSubmit(async ({ raw }) => {
    const names = raw.split('\n').map(s => s.trim()).filter(Boolean);
    await onBulk(names);
    onClose();
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 space-y-5 admin-in"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800">Bulk Import</h2>
          <button className="text-slate-400 hover:text-slate-600 text-lg" onClick={onClose}>✕</button>
        </div>
        <p className="text-xs text-slate-500">Enter one block name per line. You can edit details afterwards.</p>
        <form onSubmit={onSubmit} className="space-y-4">
          <textarea {...register('raw')}
            className={clsx('field resize-none h-40 text-sm font-mono', errors.raw && 'field-error')}
            placeholder={'Block A\nBlock B\nEast Wing\nNorth Tower'} />
          {errors.raw && <p className="error-msg">{errors.raw.message}</p>}
          <div className="flex gap-3">
            <Btn type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? 'Importing…' : 'Import Blocks'}
            </Btn>
            <Btn variant="secondary" type="button" onClick={onClose}>Cancel</Btn>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function BlocksPage() {
  const { data, isLoading } = useListBlocksQuery();
  const blocks = data?.data ?? [];

  const [createBlock,      { isLoading: creating }]     = useCreateBlockMutation();
  const [bulkCreateBlocks, { isLoading: bulkCreating }] = useBulkCreateBlocksMutation();
  const [updateBlock]                                   = useUpdateBlockMutation();
  const [deleteBlock,      { isLoading: deleting }]     = useDeleteBlockMutation();
  const { showToast, ToastContainer } = useToast();

  const [modal,   setModal]   = useState<'create' | 'edit' | 'bulk' | null>(null);
  const [editing, setEditing] = useState<Block | null>(null);
  const [search,  setSearch]  = useState('');
  const [filter,  setFilter]  = useState<'all' | 'active' | 'inactive'>('all');

  const filtered = blocks.filter(b => {
    const matchSearch = b.name.toLowerCase().includes(search.toLowerCase()) ||
      b.manager_name?.toLowerCase().includes(search.toLowerCase()) ||
      b.description?.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' ? true : filter === 'active' ? b.is_active : !b.is_active;
    return matchSearch && matchFilter;
  });

  const handleCreate = async (data: BlockForm) => {
    await createBlock({ ...data, unit_count: data.unit_count ? Number(data.unit_count) : undefined, floor_count: data.floor_count ? Number(data.floor_count) : undefined }).unwrap();
    showToast('Block created', 'success');
  };

  const handleUpdate = async (id: string, data: BlockForm) => {
    await updateBlock({ id, ...data, unit_count: data.unit_count ? Number(data.unit_count) : undefined, floor_count: data.floor_count ? Number(data.floor_count) : undefined }).unwrap();
    showToast('Block updated', 'success');
  };

  const handleBulk = async (names: string[]) => {
    await bulkCreateBlocks({ blocks: names.map(name => ({ name })) }).unwrap();
    showToast(`${names.length} blocks imported`, 'success');
  };

  const handleDelete = async (id: string) => {
    await deleteBlock(id).unwrap();
    showToast('Block deleted', 'success');
  };

  const openEdit = (b: Block) => { setEditing(b); setModal('edit'); };

  const activeCount   = blocks.filter(b => b.is_active).length;
  const inactiveCount = blocks.length - activeCount;
  const totalUnits    = blocks.reduce((sum, b) => sum + (b.unit_count ?? 0), 0);

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <PageHeader
        title="Blocks & Divisions"
        subtitle={`${blocks.length} block${blocks.length !== 1 ? 's' : ''} · ${totalUnits} total units`}
        actions={
          <div className="flex items-center gap-2">
            <Btn variant="secondary" onClick={() => setModal('bulk')} disabled={bulkCreating}>
              Bulk Import
            </Btn>
            <Btn onClick={() => setModal('create')} disabled={creating}>
              <Plus className="w-3.5 h-3.5" />
              New Block
            </Btn>
          </div>
        }
      />

      {/* Stats bar */}
      <div className="flex items-center gap-6 px-6 py-3 bg-white border-b border-slate-200 flex-shrink-0">
        {[
          { label: 'Total',       value: blocks.length,  cls: 'text-slate-800' },
          { label: 'Active',      value: activeCount,    cls: 'text-emerald-600' },
          { label: 'Inactive',    value: inactiveCount,  cls: 'text-slate-400' },
          { label: 'Total Units', value: totalUnits,     cls: 'text-primary-600' },
        ].map(stat => (
          <div key={stat.label} className="flex items-baseline gap-1.5">
            <span className={clsx('text-lg font-bold tabular-nums', stat.cls)}>{stat.value}</span>
            <span className="text-xs text-slate-400">{stat.label}</span>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 px-6 pt-4 pb-2 flex-shrink-0">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input className="field pl-9 text-sm" placeholder="Search blocks…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm">
          {(['all', 'active', 'inactive'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={clsx(
                'px-3 py-1.5 text-xs capitalize transition-colors font-medium',
                filter === f
                  ? 'bg-primary-500 text-white'
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50',
              )}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="admin-card h-44 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="text-4xl mb-3">🏢</div>
            <p className="text-slate-600 font-semibold">
              {blocks.length === 0 ? 'No blocks yet' : 'No blocks match your search'}
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs">
              {blocks.length === 0
                ? 'Create your first block — apartment wings, floors, departments, or any division that makes sense for your workspace.'
                : 'Try a different search term or filter.'}
            </p>
            {blocks.length === 0 && (
              <div className="flex gap-3 mt-5">
                <Btn onClick={() => setModal('create')}>+ Create Block</Btn>
                <Btn variant="secondary" onClick={() => setModal('bulk')}>Bulk Import</Btn>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
            {filtered.map((block) => (
              <BlockCard key={block.id} block={block}
                onEdit={openEdit} onDelete={handleDelete} deleting={deleting} />
            ))}
          </div>
        )}
      </div>

      {(modal === 'create' || modal === 'edit') && (
        <BlockModal
          initial={modal === 'edit' ? editing : null}
          onClose={() => { setModal(null); setEditing(null); }}
          onCreate={handleCreate}
          onUpdate={handleUpdate}
        />
      )}
      {modal === 'bulk' && (
        <BulkImportModal onClose={() => setModal(null)} onBulk={handleBulk} />
      )}

      {ToastContainer}
    </div>
  );
}
