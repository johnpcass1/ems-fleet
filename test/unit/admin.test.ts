import { describe, it, expect } from 'vitest';
import { homeAgency, isSiteAdminAccount, uploadsAllowed } from '../../src/worker/env';
import { EDITABLE_KEYS, PERM, PERM_GROUPS, PERM_KEYS, can, canManageUser, editableRoles, effectivePerms, isAdmin, manageableRoles } from '../../src/shared/perm';

describe('isSiteAdminAccount', () => {
  it('is a system administrator in the home agency (HOME_AGENCY, default GEMA; the old SUPERUSER_AGENCY name still works)', () => {
    expect(homeAgency({})).toBe('GEMA');
    expect(isSiteAdminAccount({}, 'system_admin', 'GEMA')).toBe(true);
    expect(isSiteAdminAccount({}, 'system_admin', 'gema')).toBe(true);
    expect(isSiteAdminAccount({}, 'system_admin', 'B')).toBe(false);
    expect(isSiteAdminAccount({}, 'fleet_manager', 'GEMA')).toBe(false);
    expect(isSiteAdminAccount({}, null, 'GEMA')).toBe(false);
    const home = { HOME_AGENCY: ' hq ' };
    expect(homeAgency(home)).toBe('HQ');
    expect(isSiteAdminAccount(home, 'system_admin', 'hq')).toBe(true);
    expect(isSiteAdminAccount(home, 'system_admin', 'GEMA')).toBe(false);
    expect(homeAgency({ SUPERUSER_AGENCY: 'old' })).toBe('OLD');
    expect(homeAgency({ HOME_AGENCY: 'new', SUPERUSER_AGENCY: 'old' })).toBe('NEW');
  });
});
describe('uploadsAllowed', () => {
  it('is on only for "true"', () => {
    expect(uploadsAllowed({})).toBe(false);
    expect(uploadsAllowed({ UPLOADS_ALLOWED: 'false' })).toBe(false);
    expect(uploadsAllowed({ UPLOADS_ALLOWED: 'yes' })).toBe(false);
    expect(uploadsAllowed({ UPLOADS_ALLOWED: ' TRUE ' })).toBe(true);
  });
});
describe('permission model', () => {
  it('every key is labelled exactly once', () => {
    const keys = PERM_GROUPS.flatMap((g) => g.items.map((i) => i[0]));
    expect([...keys].sort()).toEqual([...EDITABLE_KEYS].sort());
    expect(keys).not.toContain('backups');
    expect(PERM_KEYS.some((k) => k.startsWith('busCheck'))).toBe(false);
  });
  it('role defaults and overrides; a system administrator has everything but backups; a site administrator has backups too', () => {
    expect(can({ role: 'crew' }, 'report')).toBe(true);
    expect(can({ role: 'crew' }, 'move')).toBe(false);
    expect(can({ role: 'crew', permOverrides: { report: false, move: true } }, 'report')).toBe(false);
    expect(can({ role: 'crew', permOverrides: { move: true } }, 'move')).toBe(true);
    expect(can({ role: 'system_admin', permOverrides: { move: false }, roleOverrides: { setup: false } }, 'move')).toBe(true);
    expect(can({ role: 'system_admin', roleOverrides: { setup: false } }, 'setup')).toBe(true);
    expect(can({ role: 'system_admin' }, 'backups')).toBe(false);
    expect(can({ role: 'system_admin', isSiteAdmin: true }, 'backups')).toBe(true);
    expect(can({ role: 'fleet_manager' }, 'backups')).toBe(false);
    expect(effectivePerms({ role: 'system_admin' }).upload).toBe(true);
    expect(PERM.viewReports).not.toContain('dispatcher');
    expect(effectivePerms({ role: 'viewer' }).upload).toBe(false);
    expect(isAdmin({ role: 'system_admin' })).toBe(true);
    expect(isAdmin({ role: 'fleet_manager' })).toBe(false);
  });
  it('who may manage whom', () => {
    expect(manageableRoles({ role: 'fleet_manager' })).toEqual(['base_supervisor', 'mechanic', 'crew', 'dispatcher', 'viewer']);
    expect(manageableRoles({ role: 'system_admin' })).toContain('system_admin');
    expect(manageableRoles({ role: 'crew' })).toEqual(['dispatcher', 'viewer']);
    expect(editableRoles({ role: 'system_admin' })).not.toContain('system_admin');
    expect(editableRoles({ role: 'system_admin' })).toContain('fleet_manager');
    expect(editableRoles({ role: 'fleet_manager' })).toEqual([]);
    const me = { id: 'a', role: 'fleet_manager' };
    expect(canManageUser(me, { id: 'a', role: 'crew' })).toBe(false);
    expect(canManageUser(me, { id: 'b', role: 'fleet_manager' })).toBe(false);
    expect(canManageUser(me, { id: 'b', role: 'system_admin', isSiteAdmin: true })).toBe(false);
    const admin = { id: 's', role: 'system_admin' };
    expect(canManageUser(admin, { id: 'b', role: 'system_admin' })).toBe(true);
    expect(canManageUser(admin, { id: 's', role: 'system_admin' })).toBe(false);
    expect(canManageUser(admin, { id: 'b', role: 'system_admin', isSiteAdmin: true })).toBe(false); // can't happen across agencies, but never allowed
    expect(canManageUser({ ...admin, isSiteAdmin: true }, { id: 'b', role: 'system_admin', isSiteAdmin: true })).toBe(true);
  });
});
