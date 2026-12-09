import type { Core } from '@strapi/strapi';

const ROLE = 'plugin::users-permissions.role';
const PERMISSION = 'plugin::users-permissions.permission';

/**
 * Everything an anonymous visitor may do through the REST API: list the published CV, in the
 * calls the frontend makes. Technologies are here because jobs and freelances populate them, and
 * Strapi drops a populated relation the role cannot read.
 */
export const PUBLIC_ACTIONS: readonly string[] = [
  'api::education.education.find',
  'api::freelance.freelance.find',
  'api::job.job.find',
  'api::profile.profile.find',
  'api::skill.skill.find',
  'api::technology.technology.find',
];

/** The CV has no end-user accounts, so a signed-in user may do nothing either. */
export const AUTHENTICATED_ACTIONS: readonly string[] = [];

export interface Grant {
  id: number;
  action: string;
}

export interface GrantChanges {
  revoke: Grant[];
  grant: string[];
}

/** The changes that leave a role with exactly the wanted actions, each granted once. */
export function planGrants(current: readonly Grant[], wanted: readonly string[]): GrantChanges {
  const kept = new Set<string>();
  const revoke = current.filter((grant) => {
    if (!wanted.includes(grant.action) || kept.has(grant.action)) return true;
    kept.add(grant.action);
    return false;
  });
  const grant = [...new Set(wanted)].filter((action) => !kept.has(action));
  return { revoke, grant };
}

/**
 * Makes the code the source of truth for a role's permissions: whatever was granted in the admin
 * panel, or by an older version of the app, is revoked on the next start.
 */
export async function enforceRoleGrants(
  strapi: Core.Strapi,
  type: string,
  wanted: readonly string[],
): Promise<void> {
  const role = (await strapi.db.query(ROLE).findOne({
    where: { type },
    populate: ['permissions'],
  })) as { id: number; permissions: Grant[] } | null;
  if (!role) throw new Error(`The users-permissions role "${type}" does not exist.`);

  const { revoke, grant } = planGrants(role.permissions, wanted);
  if (revoke.length === 0 && grant.length === 0) return;

  await strapi.db.transaction(async () => {
    // One by one, as the plugin itself does: delete() also unlinks the permission from its role.
    for (const { id } of revoke) await strapi.db.query(PERMISSION).delete({ where: { id } });
    for (const action of grant) {
      await strapi.db.query(PERMISSION).create({ data: { action, role: role.id } });
    }
  });
  strapi.log.info(
    `Role "${type}": revoked [${revoke.map((g) => g.action).join(', ')}], granted [${grant.join(', ')}].`,
  );
}

/** Nobody signs up: the users-permissions plugin opens registration by default. */
export async function closeRegistration(strapi: Core.Strapi): Promise<void> {
  const store = strapi.store({ type: 'plugin', name: 'users-permissions' });
  const advanced = (await store.get({ key: 'advanced' })) as Record<string, unknown> | null;
  if (advanced?.allow_register === false) return;

  await store.set({ key: 'advanced', value: { ...advanced, allow_register: false } });
  strapi.log.info('Users-permissions: registration closed.');
}
