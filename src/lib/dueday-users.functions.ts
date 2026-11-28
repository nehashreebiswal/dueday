import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { isSelfRoleEdit, userOperation, type ManagedUser } from './dueday-users-schema';
export const manageDuedayUsers = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => userOperation.parse(value))
  .handler(async ({ data, context }): Promise<{ ok: true; users?: ManagedUser[] } | { ok: false; message: string }> => {
    const { data: caller, error } = await context.supabase.from('user_roles').select('role').eq('user_id', context.userId).maybeSingle();
    if (error || caller?.role !== 'owner') return { ok: false, message: 'Only the owner can manage users.' };
    if (data.op === 'list') {
      const [profiles, roles] = await Promise.all([context.supabase.from('profiles').select('id, full_name, email').order('full_name'), context.supabase.from('user_roles').select('user_id, role, can_approve')]);
      if (profiles.error || roles.error) return { ok: false, message: "We couldn't load users. Please try again." };
      return { ok: true, users: profiles.data.map(profile => { const role = roles.data.find(row => row.user_id === profile.id); return { ...profile, role: role?.role === 'owner' || role?.role === 'accounts' ? role.role : null, can_approve: role?.can_approve ?? false }; }) };
    }
    if (data.op === 'update' && isSelfRoleEdit(context.userId, data.id)) return { ok: false, message: "You cannot change your own role or approval access." };
    // Privileged invitations and profile writes occur only after checking the caller under RLS.
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    try {
      if (data.op === 'invite') {
        const { getRequest } = await import('@tanstack/react-start/server');
        const origin = new URL(getRequest().url).origin;
        if (new URL(data.redirect).origin !== origin || new URL(data.redirect).pathname !== '/auth') return { ok: false, message: 'Please invite from the DueDay app.' };
        const invited = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, { data: { full_name: data.full_name }, redirectTo: data.redirect });
        if (invited.error || !invited.data.user) return { ok: false, message: "The invitation could not be sent. Check whether this email already has access, then try again." };
        const id = invited.data.user.id;
        const profile = await supabaseAdmin.from('profiles').update({ full_name: data.full_name }).eq('id', id);
        const role = await supabaseAdmin.from('user_roles').insert({ user_id: id, role: data.role, can_approve: data.can_approve });
        if (profile.error || role.error) return { ok: false, message: 'The invitation was sent, but access setup failed. Ask Ramesh to finish setup in Lovable Cloud.' };
      } else {
        const profile = await supabaseAdmin.from('profiles').update({ full_name: data.full_name }).eq('id', data.id);
        if (profile.error) return { ok: false, message: "The user's name could not be saved. Please try again." };
        const { data: existing } = await context.supabase.from('user_roles').select('user_id').eq('user_id', data.id).maybeSingle();
        const role = existing ? await context.supabase.from('user_roles').update({ role: data.role, can_approve: data.can_approve }).eq('user_id', data.id) : await supabaseAdmin.from('user_roles').insert({ user_id: data.id, role: data.role, can_approve: data.can_approve });
        if (role.error) return { ok: false, message: "The user's access could not be saved. Please try again." };
      }
      return { ok: true };
    } catch { return { ok: false, message: "We couldn't save user access. Please try again." }; }
  });