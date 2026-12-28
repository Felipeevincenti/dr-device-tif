import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Role } from '@/enums/role.enum';
import { useRoleNavigation } from '@/hooks/use-role-navigation';

describe('useRoleNavigation', () => {
  it('returns public navigation items for unauthenticated visitors', () => {
    const { result } = renderHook(() => useRoleNavigation([]));

    const hrefs = result.current.items.map((item) => item.href);
    expect(hrefs).toContain('/');
    expect(hrefs).toContain('/categories');
    expect(hrefs).not.toContain('/orders');
    expect(hrefs).not.toContain('/admin/users');
  });

  it('returns customer navigation for CUSTOMER role', () => {
    const { result } = renderHook(() => useRoleNavigation([Role.CUSTOMER]));

    const hrefs = result.current.items.map((item) => item.href);
    expect(hrefs).toContain('/orders');
    expect(hrefs).toContain('/payments');
    expect(hrefs).not.toContain('/certifications');
  });

  it('returns technician, supervisor, and admin items for their respective roles', () => {
    const tech = renderHook(() => useRoleNavigation([Role.TECHNICIAN]));
    expect(tech.result.current.items.map((item) => item.href)).toEqual(
      expect.arrayContaining(['/technician/orders', '/offers', '/certifications', '/provider-account']),
    );

    const sup = renderHook(() => useRoleNavigation([Role.SUPERVISOR]));
    expect(sup.result.current.items.map((item) => item.href)).toContain('/supervisor/certifications');

    const admin = renderHook(() => useRoleNavigation([Role.ADMINISTRATOR]));
    expect(admin.result.current.items.map((item) => item.href)).toEqual(
      expect.arrayContaining(['/admin/users', '/admin/categories', '/admin/audit']),
    );
  });

  it('combines multi-role navigation without duplicate href entries', () => {
    const { result } = renderHook(() =>
      useRoleNavigation([Role.CUSTOMER, Role.TECHNICIAN]),
    );

    const hrefs = result.current.items.map((item) => item.href);
    const uniqueHrefs = new Set(hrefs);

    expect(hrefs.length).toBe(uniqueHrefs.size);
    expect(hrefs).toContain('/orders');
    expect(hrefs).toContain('/technician/orders');
    expect(hrefs).toContain('/certifications');
  });
});
