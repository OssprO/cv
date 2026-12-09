import type { Core } from '@strapi/strapi';
import { describe, expect, it, vi } from 'vitest';

import {
  PUBLIC_ACTIONS,
  closeRegistration,
  enforceRoleGrants,
  planGrants,
} from '../src/permissions/role-grants';

const FIND_JOBS = 'api::job.job.find';
const FIND_SKILLS = 'api::skill.skill.find';

describe('planGrants', () => {
  it('revokes what is not wanted and grants what is missing', () => {
    const current = [
      { id: 1, action: FIND_JOBS },
      { id: 2, action: 'api::freelance.freelance.update' },
      { id: 3, action: 'plugin::users-permissions.auth.register' },
    ];

    expect(planGrants(current, [FIND_JOBS, FIND_SKILLS])).toEqual({
      revoke: [current[1], current[2]],
      grant: [FIND_SKILLS],
    });
  });

  it('keeps one copy of an action granted twice', () => {
    const current = [
      { id: 1, action: FIND_JOBS },
      { id: 2, action: FIND_JOBS },
    ];

    expect(planGrants(current, [FIND_JOBS])).toEqual({ revoke: [current[1]], grant: [] });
  });

  it('changes nothing when the role already has exactly the wanted actions', () => {
    expect(planGrants([{ id: 1, action: FIND_JOBS }], [FIND_JOBS])).toEqual({
      revoke: [],
      grant: [],
    });
  });

  it('revokes everything when nothing is wanted', () => {
    const current = [{ id: 7, action: 'plugin::users-permissions.user.me' }];

    expect(planGrants(current, [])).toEqual({ revoke: current, grant: [] });
  });
});

describe('PUBLIC_ACTIONS', () => {
  it('only lists documents, and never writes or signs anyone in', () => {
    expect(
      PUBLIC_ACTIONS.every((action) => action.startsWith('api::') && action.endsWith('.find')),
    ).toBe(true);
  });
});

function fakeStrapi(role: unknown, advanced: unknown = null) {
  const roles = { findOne: vi.fn().mockResolvedValue(role) };
  const permissions = { delete: vi.fn(), create: vi.fn() };
  const store = { get: vi.fn().mockResolvedValue(advanced), set: vi.fn() };
  const strapi = {
    db: {
      query: (uid: string) => (uid.endsWith('.role') ? roles : permissions),
      transaction: (work: () => Promise<void>) => work(),
    },
    store: () => store,
    log: { info: vi.fn() },
  } as unknown as Core.Strapi;
  return { strapi, roles, permissions, store };
}

describe('enforceRoleGrants', () => {
  it('deletes the extra permissions and links the missing ones to the role', async () => {
    const role = { id: 2, permissions: [{ id: 9, action: 'api::freelance.freelance.update' }] };
    const { strapi, roles, permissions } = fakeStrapi(role);

    await enforceRoleGrants(strapi, 'public', [FIND_JOBS]);

    expect(roles.findOne).toHaveBeenCalledWith({
      where: { type: 'public' },
      populate: ['permissions'],
    });
    expect(permissions.delete).toHaveBeenCalledExactlyOnceWith({ where: { id: 9 } });
    expect(permissions.create).toHaveBeenCalledExactlyOnceWith({
      data: { action: FIND_JOBS, role: 2 },
    });
  });

  it('writes nothing when the role is already right', async () => {
    const { strapi, permissions } = fakeStrapi({
      id: 2,
      permissions: [{ id: 1, action: FIND_JOBS }],
    });

    await enforceRoleGrants(strapi, 'public', [FIND_JOBS]);

    expect(permissions.delete).not.toHaveBeenCalled();
    expect(permissions.create).not.toHaveBeenCalled();
  });

  it('fails the start when the role is missing', async () => {
    const { strapi } = fakeStrapi(null);

    await expect(enforceRoleGrants(strapi, 'public', [])).rejects.toThrow('"public"');
  });
});

describe('closeRegistration', () => {
  it('turns registration off and keeps the other settings', async () => {
    const { strapi, store } = fakeStrapi(null, { allow_register: true, unique_email: true });

    await closeRegistration(strapi);

    expect(store.set).toHaveBeenCalledWith({
      key: 'advanced',
      value: { allow_register: false, unique_email: true },
    });
  });

  it('leaves closed registration alone', async () => {
    const { strapi, store } = fakeStrapi(null, { allow_register: false });

    await closeRegistration(strapi);

    expect(store.set).not.toHaveBeenCalled();
  });
});
