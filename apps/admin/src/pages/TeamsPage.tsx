import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useListTeamsQuery, useCreateTeamMutation, useUpdateTeamMutation, useDeleteTeamMutation } from '../api/adminApi';
import { useListUsersQuery } from '../api/adminApi';
import type { Team, User } from '../api/adminApi';
import { Modal, ConfirmModal, EmptyState, Field, Btn, PageHeader, useToast, Drawer } from '../components/shared';
import { clsx } from 'clsx';
import { Plus, Users, Crown, UserMinus, UserPlus, Search } from 'lucide-react';

const teamSchema = z.object({
  name:        z.string().min(2, 'Team name required'),
  description: z.string().optional(),
  lead_id:     z.string().optional(),
});
type TeamForm = z.infer<typeof teamSchema>;

const TEAM_COLORS = [
  'bg-primary-100 text-primary-700 border-primary-200',
  'bg-violet-100 text-violet-700 border-violet-200',
  'bg-emerald-100 text-emerald-700 border-emerald-200',
  'bg-amber-100 text-amber-700 border-amber-200',
  'bg-sky-100 text-sky-700 border-sky-200',
  'bg-rose-100 text-rose-700 border-rose-200',
];

function TeamAvatar({ name, index }: { name: string; index: number }) {
  return (
    <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center text-base font-bold border', TEAM_COLORS[index % TEAM_COLORS.length])}>
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}

// ── Member Management Drawer ──────────────────────────────────────────────────
function MemberDrawer({ team, allUsers, onClose }: {
  team: Team;
  allUsers: User[];
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [updateTeam, { isLoading }] = useUpdateTeamMutation();

  const memberSet = new Set(team.member_ids);
  const members  = allUsers.filter(u => memberSet.has(u.id));
  const nonMembers = allUsers.filter(u => !memberSet.has(u.id) && u.name.toLowerCase().includes(search.toLowerCase()));

  const addMember = async (userId: string) => {
    const next = [...team.member_ids, userId];
    await updateTeam({ id: team.id, member_ids: next }).unwrap();
  };

  const removeMember = async (userId: string) => {
    const next = team.member_ids.filter(id => id !== userId);
    await updateTeam({ id: team.id, member_ids: next }).unwrap();
  };

  const setLead = async (userId: string) => {
    await updateTeam({ id: team.id, lead_id: userId }).unwrap();
  };

  const lead = allUsers.find(u => u.id === team.lead_id);

  return (
    <Drawer title={`Manage — ${team.name}`} onClose={onClose} width="w-[440px]">
      <div className="space-y-5">
        {/* Lead */}
        <div>
          <p className="text-xs font-bold text-slate-600 uppercase tracking-wide mb-2">Team Lead</p>
          {lead ? (
            <div className="flex items-center gap-2.5 p-3 bg-primary-50 border border-primary-200 rounded-xl">
              <div className="w-8 h-8 rounded-full bg-primary-100 border border-primary-200 flex items-center justify-center text-xs font-bold text-primary-700">
                {lead.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-primary-800">{lead.name}</p>
                <p className="text-xs text-primary-600">{lead.email}</p>
              </div>
              <Crown className="w-4 h-4 text-primary-500 flex-shrink-0" />
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">No lead assigned</p>
          )}
        </div>

        {/* Current Members */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wide">Members ({members.length})</p>
          </div>
          {members.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-2">No members yet</p>
          ) : (
            <div className="space-y-1.5">
              {members.map(u => (
                <div key={u.id} className="flex items-center gap-2.5 px-3 py-2 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50 transition-all group">
                  <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600 flex-shrink-0">
                    {u.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-700 truncate">{u.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{u.role}</p>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {u.id !== team.lead_id && (
                      <button onClick={() => setLead(u.id)} disabled={isLoading}
                        title="Set as lead"
                        className="p-1 text-slate-400 hover:text-amber-500 hover:bg-amber-50 rounded-lg transition-colors">
                        <Crown className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button onClick={() => removeMember(u.id)} disabled={isLoading}
                      className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                      <UserMinus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Members */}
        <div>
          <p className="text-xs font-bold text-slate-600 uppercase tracking-wide mb-2">Add Members</p>
          <div className="relative mb-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search users…"
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:border-primary-400" />
          </div>
          <div className="space-y-1.5 max-h-52 overflow-y-auto">
            {nonMembers.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-2">No users to add</p>
            ) : (
              nonMembers.map(u => (
                <button key={u.id} onClick={() => addMember(u.id)} disabled={isLoading}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl border border-slate-100 hover:border-primary-200 hover:bg-primary-50 transition-all group text-left">
                  <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600 flex-shrink-0">
                    {u.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-700 truncate">{u.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{u.role}</p>
                  </div>
                  <UserPlus className="w-3.5 h-3.5 text-slate-300 group-hover:text-primary-500 transition-colors flex-shrink-0" />
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </Drawer>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function TeamsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing]       = useState<Team | null>(null);
  const [deleting, setDeleting]     = useState<Team | null>(null);
  const [managingTeam, setManagingTeam] = useState<Team | null>(null);
  const { showToast, ToastContainer } = useToast();

  const { data, isLoading } = useListTeamsQuery();
  const { data: usersData } = useListUsersQuery({});
  const teams    = data?.data ?? [];
  const allUsers = usersData?.data ?? [];

  const [createTeam, { isLoading: creating }] = useCreateTeamMutation();
  const [updateTeam, { isLoading: updating }] = useUpdateTeamMutation();
  const [deleteTeam] = useDeleteTeamMutation();

  const createForm = useForm<TeamForm>({ resolver: zodResolver(teamSchema) });
  const editForm   = useForm<TeamForm>({ resolver: zodResolver(teamSchema) });

  const onCreate = createForm.handleSubmit(async (d) => {
    try {
      await createTeam(d).unwrap();
      showToast('Team created successfully', 'success');
      createForm.reset(); setShowCreate(false);
    } catch {
      showToast('Failed to create team', 'error');
    }
  });

  const onEdit = editForm.handleSubmit(async (d) => {
    if (!editing) return;
    try {
      await updateTeam({ id: editing.id, ...d }).unwrap();
      showToast('Team updated', 'success');
      editForm.reset(); setEditing(null);
    } catch {
      showToast('Failed to update team', 'error');
    }
  });

  const openEdit = (t: Team) => {
    editForm.reset({ name: t.name, description: t.description ?? '', lead_id: t.lead_id ?? '' });
    setEditing(t);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <PageHeader
        title="Teams"
        subtitle={`${teams.length} team${teams.length !== 1 ? 's' : ''} · ${allUsers.length} total users`}
        actions={
          <Btn onClick={() => setShowCreate(true)}>
            <Plus className="w-3.5 h-3.5" />
            New Team
          </Btn>
        }
      />

      <div className="flex-1 overflow-y-auto px-6 py-4">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="admin-card p-5 animate-pulse space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 skeleton rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 skeleton w-1/2" />
                    <div className="h-3 skeleton w-3/4" />
                  </div>
                </div>
                <div className="h-3 skeleton w-full" />
              </div>
            ))}
          </div>
        ) : teams.length === 0 ? (
          <EmptyState icon="🏢" title="No teams yet" message="Create a team to organise your agents and assign responsibilities." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {teams.map((t, i) => {
              const leadUser = allUsers.find(u => u.id === t.lead_id);
              return (
                <div key={t.id} className="admin-card p-5 hover:shadow-md hover:border-primary-200 transition-all admin-in group">
                  <div className="flex items-start justify-between mb-4">
                    <TeamAvatar name={t.name} index={i} />
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Btn size="sm" variant="ghost" onClick={() => setManagingTeam(t)}>
                        <Users className="w-3 h-3" /> Members
                      </Btn>
                      <Btn size="sm" variant="secondary" onClick={() => openEdit(t)}>Edit</Btn>
                      <Btn size="sm" variant="danger" onClick={() => setDeleting(t)}>Del</Btn>
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-slate-800 mb-1">{t.name}</h3>
                  {t.description && <p className="text-xs text-slate-500 line-clamp-2 mb-3">{t.description}</p>}

                  <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                    <span className="text-xs text-slate-500 font-medium flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {t.member_ids.length} member{t.member_ids.length !== 1 ? 's' : ''}
                    </span>
                    {leadUser && (
                      <span className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full flex items-center gap-1 font-medium">
                        <Crown className="w-2.5 h-2.5" />
                        {leadUser.name.split(' ')[0]}
                      </span>
                    )}
                  </div>

                  {/* Quick action: manage members */}
                  <button onClick={() => setManagingTeam(t)}
                    className="mt-3 w-full py-1.5 text-xs text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg border border-dashed border-slate-200 hover:border-primary-200 transition-all font-medium">
                    Manage Members
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create modal */}
      {showCreate && (
        <Modal title="New Team" onClose={() => { setShowCreate(false); createForm.reset(); }}>
          <form onSubmit={onCreate} className="space-y-4">
            <Field label="Team Name" error={createForm.formState.errors.name?.message}>
              <input {...createForm.register('name')} className="field" placeholder="e.g. Customer Success" />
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
          onConfirm={async () => {
            await deleteTeam(deleting.id);
            showToast(`Team "${deleting.name}" deleted`, 'success');
            setDeleting(null);
          }}
          onCancel={() => setDeleting(null)} />
      )}

      {/* Member Management Drawer */}
      {managingTeam && (
        <MemberDrawer
          team={managingTeam}
          allUsers={allUsers}
          onClose={() => setManagingTeam(null)}
        />
      )}

      {ToastContainer}
    </div>
  );
}
