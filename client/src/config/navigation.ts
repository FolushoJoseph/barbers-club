import { UserRole } from '../types';

export type NavArea = 'sell' | 'today' | 'sales' | 'money' | 'shop';

export interface NavAreaConfig {
  id: NavArea;
  label: string;
  roles: UserRole[];
  inPhoneBar: boolean;
  shortcut?: string;
}

/**
 * Role permission map driving all navigation surfaces (Section 5).
 * Navigation is generated from this map, never hardcoded per role.
 */
export const NAV_AREAS: NavAreaConfig[] = [
  {
    id: 'sell',
    label: 'Sell',
    roles: ['barber', 'admin'],
    inPhoneBar: true,
    shortcut: 'N'
  },
  {
    id: 'today',
    label: 'Today',
    roles: ['barber', 'admin'],
    inPhoneBar: true
  },
  {
    id: 'sales',
    label: 'Sales',
    roles: ['barber', 'admin'],
    inPhoneBar: true
  },
  {
    id: 'money',
    label: 'Money',
    roles: ['admin'],
    inPhoneBar: true
  },
  {
    id: 'shop',
    label: 'Shop',
    roles: ['admin'],
    inPhoneBar: false
  }
];

export function getNavAreasForRole(role: UserRole = 'barber'): NavAreaConfig[] {
  return NAV_AREAS.filter(area => area.roles.includes(role));
}

export function getPhoneBarAreasForRole(role: UserRole = 'barber'): NavAreaConfig[] {
  return NAV_AREAS.filter(area => area.roles.includes(role) && area.inPhoneBar);
}

export function canAccessArea(area: NavArea, role: UserRole = 'barber'): boolean {
  const config = NAV_AREAS.find(a => a.id === area);
  return config ? config.roles.includes(role) : false;
}
