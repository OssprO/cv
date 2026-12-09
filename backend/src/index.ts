import type { Core } from '@strapi/strapi';

import {
  AUTHENTICATED_ACTIONS,
  PUBLIC_ACTIONS,
  closeRegistration,
  enforceRoleGrants,
} from './permissions/role-grants';

export default {
  register() {},

  /** Runs after the plugins' own bootstrap, so the users-permissions roles exist by now. */
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await enforceRoleGrants(strapi, 'public', PUBLIC_ACTIONS);
    await enforceRoleGrants(strapi, 'authenticated', AUTHENTICATED_ACTIONS);
    await closeRegistration(strapi);
  },
};
