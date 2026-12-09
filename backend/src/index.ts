import type { Core } from '@strapi/strapi';

import { assertRequiredSettings } from './config/required';
import {
  AUTHENTICATED_ACTIONS,
  PUBLIC_ACTIONS,
  closeRegistration,
  enforceRoleGrants,
} from './permissions/role-grants';

export default {
  /** Runs when the server starts, and not when the admin panel is built. */
  register() {
    assertRequiredSettings(process.env);
  },

  /** Runs after the plugins' own bootstrap, so the users-permissions roles exist by now. */
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await enforceRoleGrants(strapi, 'public', PUBLIC_ACTIONS);
    await enforceRoleGrants(strapi, 'authenticated', AUTHENTICATED_ACTIONS);
    await closeRegistration(strapi);
  },
};
