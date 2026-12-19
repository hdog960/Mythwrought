import { createWorldHealthHost, validWorldHealth } from '../age-of-integration/world-health-owner.mjs';

export const validAetherwildsHealth = validWorldHealth;
export const createAetherwildsHealthHost = (base, ports) => createWorldHealthHost(base, { ...ports, namespace: 'aetherwilds' });
