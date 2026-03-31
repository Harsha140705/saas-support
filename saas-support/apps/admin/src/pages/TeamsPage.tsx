import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useListTeamsQuery, useCreateTeamMutation, useUpdateTeamMutation, useDeleteTeamMutation } from '../api/adminApi';
import type { Team } from '../api/adminApi';
import { Modal, ConfirmModal, EmptyState, Field, Section, Btn, SkeletonRow } from '../components/shared';
import { clsx } from 'clsx';

const teamSchema = z.object({
  name:        z.string().min(2, 'Team name required'),
  description: z.string().optional(),
  lead_id:     z.string().optional(),
});
type TeamForm = z.infer<typeof teamSchema>;

export default function TeamsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing]       = useState<Team | null>(null);
  const [deleting, setDeleting]     = useState<Team | null>(null);

  const { data, isLoading } = useListTeamsQuery();
  const teams = data?.data ?? [];

  const [createTeam, { isLoading: creating }] = useCreateTeamMutation();
  const [updateTeam, { isLoading: updating }] = useUpdateTeamMutation();
  const [deleteTeam]                          = useDeleteTeamMutation();

  const createForm = useForm<TeamForm>({ resolver: zodResolver(teamSchema) });
  const editForm   = useForm<TeamForm>({ resolver: zodResolver(teamSchema) });

  const onCreate = createForm.handleSubmit(async (d) => {
    await createTeam(d).unwrap();
    createForm.reset(); setShowCreate(false);
  });

  const onEdit = editForm.handleSubmit(async (d) => {
    if (!editing) return;
    await updateTeam({ id: editing.id, ...d }).unwrap();
    editForm.reset(); setEditing(null);
  });

  const openEdit = (t: Team) => {
    editForm.reset({ name: t.name, description: t.description ?? '', lead_id: t.lead_id ?? '' });
    setEditing(t);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800/60 flex-shrink-0">
        <h1 className="text-base font-bold text-neutral-100">Teams</h1>
        <Btn onClick={() => setShowCreate(true)}>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
          New Team
        </Btn>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-neutral-800/60 bg-neutral-900/60 p-5 animate-pulse space-y-3">
                <div className="h-4 bg-neutral-800 rounded w-1/2" />
                <div className="h-3 bg-neutral-800 rounded w-3/4" />
                <div className="h-3 bg-neutral-800 rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : teams.length === 0 ? (
          <EmptyState icon="🏢" title="No teams yet" message="Create a team to organise your agents." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {teams.map((t) => (
              <div key={t.id} className="admin-in rounded-2xl border border-neutral-800/60 bg-neutral-900/60 p-5 hover:border-neutral-700/60 transition-all">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500/20 to-violet-500/20 flex items-center justify-center text-lg">🏢</div>
                  <div className="flex gap-1">
                    <Btn size="sm" variant="secondary" onClick={() => openEdit(t)}>Edit</Btn>
                    <Btn size="sm" variant="danger" onClick={() => setDeleting(t)}>Del</Btn>
                  </div>
                </div>
                <h3 className="text-sm font-semibold text-neutral-200">{t.name}</h3>
                {t.description && <p className="text-xs text-neutral-500 mt-1 line-clamp-2">{t.description}</p>}
                <div className="flex items-center gap-2 mt-3">
                  <span className="text-[10px] text-neutral-600 bg-neutral-800 px-2 py-0.5 rounded-full">
                    {t.member_ids.length} members
                  </span>
                  {t.lead_id && (
                    <span className="text-[10px] text-primary-400 bg-primary-500/10 border border-primary-500/20 px-2 py-0.5 rounded-full">
                      Lead assigned
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create modal */}
      {showCreate && (
        <Modal title="New Team" onClose={() => { setShowCreate(false); createForm.reset(); }}>
          <form onSubmit={onCreate} className="space-y-4">
            <Field label="Team Name" error={createForm.formState.errors.name?.message}>
              <input {...createForm.register('name')} className="field" placeholder="Customer Success" />
            </Field>
            <Field label="Description">
              <textarea {...createForm.register('description')} className="field resize-none" rows={3} placeholder="Optional description…" />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Btn variant="secondary" onClick={() => { setShowCreate(false); createForm.reset(); }}>Cancel</Btn>
              <Btn type="submit" disabled={creating}>{creating ? 'Creating…' : 'Create Team'}</Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit modal */}
      {editing && (
        <Modal title={`Edit — ${editing.name}`} onClose={() => { setEditing(null); editForm.reset(); }}>
          <form onSubmit={onEdit} className="space-y-4">
            <Field label="Team Name" error={editForm.formState.errors.name?.message}>
              <input {...editForm.register('name')} className="field" />
            </Field>
            <Field label="Description">
              <textarea {...editForm.register('description')} className="field resize-none" rows={3} />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Btn variant="secondary" onClick={() => { setEditing(null); editForm.reset(); }}>Cancel</Btn>
              <Btn type="submit" disabled={updating}>{updating ? 'Saving…' : 'Save Changes'}</Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete confirm */}
      {deleting && (
        <ConfirmModal title="Delete Team" message={`Delete "${deleting.name}"? All members will be unassigned.`}
          onConfirm={async () => { await deleteTeam(deleting.id); setDeleting(null); }}
          onCancel={() => setDeleting(null)} />
      )}
    </div>
  );
}
