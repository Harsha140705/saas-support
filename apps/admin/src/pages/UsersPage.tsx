import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useListUsersQuery, useInviteUserMutation, useUpdateUserMutation, useDeleteUserMutation } from '../api/adminApi';
import type { User } from '../api/adminApi';
import { Modal, ConfirmModal, Field, Btn, PageHeader, StatusBadge, RoleBadge, useToast } from '../components/shared';
import { clsx } from 'clsx';
import { Search, Trash2, UserPlus, RefreshCw, UserCog, ChevronDown } from 'lucide-react';

const ROLES  = ['CUSTOMER', 'AGENT', 'SUPERVISOR', 'ADMIN'];
const STATUS = ['active', 'inactive', 'suspended'];

const inviteSchema = z.object({
  name:  z.string().min(2, 'Name required'),
  email: z.string().email('Valid email required'),
  role:  z.enum(['CUSTOMER', 'AGENT', 'SUPERVISOR', 'ADMIN']),
});
type InviteForm = z.infer<typeof inviteSchema>;

const AVATAR_COLORS = [
  'bg-primary-100 text-primary-700 border-primary-200',
  'bg-emerald-100 text-emerald-700 border-emerald-200',
  'bg-amber-100 text-amber-700 border-amber-200',
  'bg-violet-100 text-violet-700 border-violet-200',
  'bg-sky-100 text-sky-700 border-sky-200',
  'bg-rose-100 text-rose-700 border-rose-200',
];

export default function UsersPage() {
  const [search, setSearch]         = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [showInvite, setShowInvite] = useState(false);
  const [editing, setEditing]       = useState<User | null>(null);
  const [deleting, setDeleting]     = useState<User | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkRoleMode, setBulkRoleMode] = useState(false);
  const [bulkRole, setBulkRole] = useState('AGENT');
  const [bulkLoading, setBulkLoading] = useState(false);

  const { showToast, ToastContainer } = useToast();

  const { data, isLoading, refetch } = useListUsersQuery({
    search: search || undefined,
    role: roleFilter ? roleFilter.toLowerCase() : undefined,
  });
  const users = data?.data ?? [];

  const [inviteUser, { isLoading: inviting }] = useInviteUserMutation();
  const [updateUser, { isLoading: updating }] = useUpdateUserMutation();
  const [deleteUser] = useDeleteUserMutation();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<InviteForm>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { role: 'AGENT' },
  });

  const onInvite = handleSubmit(async (data) => {
    try {
      await inviteUser({ ...data, role: data.role.toLowerCase() as any }).unwrap();
      showToast(`Invitation sent to ${data.email}`, 'success');
      reset(); setShowInvite(false);
    } catch {
      showToast('Failed to send invitation', 'error');
    }
  });

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedIds(next);
  };

  const toggleAll = () => {
    if (selectedIds.size === users.length && users.length > 0) setSelectedIds(new Set());
    else setSelectedIds(new Set(users.map(u => u.id)));
  };

  // ── Bulk Operations ─────────────────────────────────────────────────────────
  const handleBulkChangeRole = async () => {
    if (selectedIds.size === 0) return;
    setBulkLoading(true);
    try {
      await Promise.all([...selectedIds].map(id => updateUser({ id, role: bulkRole.toLowerCase() as any }).unwrap()));
      showToast(`Role updated to ${bulkRole} for ${selectedIds.size} user(s)`, 'success');
      setSelectedIds(new Set());
      setBulkRoleMode(false);
    } catch {
      showToast('Some updates failed. Please retry.', 'error');
    } finally { setBulkLoading(false); }
  };

  const handleBulkDeactivate = async () => {
    if (selectedIds.size === 0) return;
    setBulkLoading(true);
    try {
      await Promise.all([...selectedIds].map(id => updateUser({ id, status: 'inactive' }).unwrap()));
      showToast(`${selectedIds.size} user(s) deactivated`, 'success');
      setSelectedIds(new Set());
    } catch {
      showToast('Some updates failed. Please retry.', 'error');
    } finally { setBulkLoading(false); }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setBulkLoading(true);
    try {
      await Promise.all([...selectedIds].map(id => deleteUser(id)));
      showToast(`${selectedIds.size} user(s) removed`, 'success');
      setSelectedIds(new Set());
    } catch {
      showToast('Some deletions failed. Please retry.', 'error');
    } finally { setBulkLoading(false); }
  };

  const selectedCount = selectedIds.size;

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <PageHeader
        title="Users"
        subtitle={`${users.length} member${users.length !== 1 ? 's' : ''} in this workspace`}
        actions={
          <>
            <button onClick={() => refetch()} className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
              <RefreshCw className="w-4 h-4" />
            </button>
            <Btn onClick={() => setShowInvite(true)}>
              <UserPlus className="w-3.5 h-3.5" />
              Invite User
            </Btn>
          </>
        }
      />

      {/* Toolbar */}
      <div className="flex items-center justify-between px-6 py-3 bg-white border-b border-slate-200 gap-4 flex-shrink-0">
        {/* Left: Bulk actions */}
        <div className="flex items-center gap-2">
          {selectedCount > 0 ? (
            <>
              <span className="text-xs font-semibold text-primary-600 bg-primary-50 border border-primary-200 px-2.5 py-1.5 rounded-lg">
                {selectedCount} selected
              </span>
              {bulkRoleMode ? (
                <div className="flex items-center gap-2">
                  <select value={bulkRole} onChange={e => setBulkRole(e.target.value)}
                    className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white text-slate-700 focus:outline-none focus:border-primary-400">
                    {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                  <Btn size="sm" onClick={handleBulkChangeRole} disabled={bulkLoading}>
                    {bulkLoading ? 'Updating…' : 'Apply Role'}
                  </Btn>
                  <Btn size="sm" variant="ghost" onClick={() => setBulkRoleMode(false)}>Cancel</Btn>
                </div>
              ) : (
                <>
                  <Btn size="sm" variant="secondary" onClick={() => setBulkRoleMode(true)} disabled={bulkLoading}>
                    <UserCog className="w-3 h-3" /> Change Role
                  </Btn>
                  <Btn size="sm" variant="secondary" onClick={handleBulkDeactivate} disabled={bulkLoading}>
                    {bulkLoading ? 'Working…' : 'Deactivate'}
                  </Btn>
                  <Btn size="sm" variant="danger" onClick={handleBulkDelete} disabled={bulkLoading}>
                    <Trash2 className="w-3 h-3" /> Remove
                  </Btn>
                </>
              )}
            </>
          ) : (
            <span className="text-xs text-slate-400">Select users to perform bulk actions</span>
          )}
        </div>

        {/* Right: Filters */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}
              className="pl-3 pr-8 py-2 text-xs border border-slate-200 bg-white rounded-xl text-slate-700 focus:outline-none focus:border-primary-400 appearance-none shadow-sm">
              <option value="">All Roles</option>
              {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search users…"
              className="pl-9 pr-4 py-2 text-xs border border-slate-200 bg-white rounded-xl text-slate-700 focus:outline-none focus:border-primary-400 shadow-sm w-52 transition-all" />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto px-6 py-4">
        <div className="admin-card overflow-hidden">
          <table className="admin-table">
            <thead>
              <tr>
                <th className="w-10 text-center">
                  <input type="checkbox" onChange={toggleAll}
                    checked={selectedIds.size === users.length && users.length > 0}
                    className="w-3.5 h-3.5 rounded border-slate-300 text-primary-500 focus:ring-primary-500/30 accent-primary-500" />
                </th>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th className="text-center w-20">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-slate-100 animate-pulse">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="py-3 px-4"><div className="h-4 bg-slate-200 rounded w-3/4" /></td>
                    ))}
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                        <UserPlus className="w-6 h-6 text-slate-400" />
                      </div>
                      <p className="text-sm font-semibold text-slate-600">No users found</p>
                      <p className="text-xs text-slate-400">Invite someone to get started</p>
                    </div>
                  </td>
                </tr>
              ) : (
                users.map((u, i) => {
                  const isSelected = selectedIds.has(u.id);
                  return (
                    <tr key={u.id} className={clsx(isSelected && 'bg-primary-50/60')}>
                      <td className="text-center">
                        <input type="checkbox" checked={isSelected} onChange={() => toggleSelect(u.id)}
                          className="w-3.5 h-3.5 rounded border-slate-300 text-primary-500 focus:ring-primary-500/30 accent-primary-500" />
                      </td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          {u.avatar_url ? (
                            <img src={u.avatar_url} className="w-8 h-8 rounded-full border border-slate-200" alt="" />
                          ) : (
                            <div className={clsx('w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border', AVATAR_COLORS[i % AVATAR_COLORS.length])}>
                              {u.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-semibold text-slate-800">{u.name}</p>
                            {u.mfa_enabled && <span className="text-[10px] text-emerald-600 font-medium">MFA On</span>}
                          </div>
                        </div>
                      </td>
                      <td className="text-slate-500 text-xs">{u.email}</td>
                      <td><RoleBadge role={u.role} /></td>
                      <td><StatusBadge status={u.status} /></td>
                      <td className="text-slate-400 text-xs">
                        {new Date(u.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => setEditing(u)}
                            className="px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg transition-colors font-medium border border-slate-200">
                            Edit
                          </button>
                          <button onClick={() => setDeleting(u)}
                            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {/* Table footer */}
          {users.length > 0 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/50">
              <span className="text-xs text-slate-400">Showing {users.length} result{users.length !== 1 ? 's' : ''}</span>
              <span className="text-xs text-slate-400">{selectedCount > 0 ? `${selectedCount} selected` : ''}</span>
            </div>
          )}
        </div>
      </div>

      {/* Invite modal */}
      {showInvite && (
        <Modal title="Invite User" onClose={() => { setShowInvite(false); reset(); }}>
          <form onSubmit={onInvite} className="space-y-4">
            <Field label="Full Name" error={errors.name?.message}>
              <input {...register('name')} className={clsx('field', errors.name && 'field-error')} placeholder="Jane Smith" />
            </Field>
            <Field label="Email" error={errors.email?.message}>
              <input {...register('email')} type="email" className={clsx('field', errors.email && 'field-error')} placeholder="jane@company.com" />
            </Field>
            <Field label="Role" error={errors.role?.message}>
              <select {...register('role')} className="field">
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Btn variant="secondary" onClick={() => { setShowInvite(false); reset(); }}>Cancel</Btn>
              <Btn type="submit" disabled={inviting}>
                <UserPlus className="w-3.5 h-3.5" />
                {inviting ? 'Sending…' : 'Send Invite'}
              </Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit modal */}
      {editing && (
        <Modal title={`Edit — ${editing.name}`} onClose={() => setEditing(null)}>
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className={clsx('w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border', AVATAR_COLORS[0])}>
                {editing.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">{editing.name}</p>
                <p className="text-xs text-slate-500">{editing.email}</p>
              </div>
            </div>
            <Field label="Role">
              <select defaultValue={editing.role.toUpperCase()}
                onChange={e => updateUser({ id: editing.id, role: e.target.value.toLowerCase() as any })}
                className="field">
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select defaultValue={editing.status}
                onChange={e => updateUser({ id: editing.id, status: e.target.value as any })}
                className="field">
                {STATUS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <div className="flex justify-between items-center pt-2">
              <button onClick={() => { setDeleting(editing); setEditing(null); }}
                className="text-red-500 hover:text-red-600 text-xs font-semibold flex items-center gap-1.5 transition-colors">
                <Trash2 className="w-3.5 h-3.5" /> Remove User
              </button>
              <Btn onClick={() => setEditing(null)} disabled={updating}>
                {updating ? 'Saving…' : 'Done'}
              </Btn>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete confirm */}
      {deleting && (
        <ConfirmModal
          title="Remove User"
          message={`Remove ${deleting.name} permanently? This action cannot be undone.`}
          onConfirm={async () => {
            await deleteUser(deleting.id);
            showToast(`${deleting.name} has been removed`, 'success');
            setDeleting(null);
          }}
          onCancel={() => setDeleting(null)}
        />
      )}

      {ToastContainer}
    </div>
  );
}
