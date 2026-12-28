import { describe, expect, it } from 'vitest';
import { COMMON_DEV_PORTS } from '../src/engine/discovery.js';

describe('COMMON_DEV_PORTS', () => {
  it('excludes common backend/API ports 8080 and 8000 from auto-discovery', () => {
    expect(COMMON_DEV_PORTS).not.toContain(8080);
    expect(COMMON_DEV_PORTS).not.toContain(8000);
  });

  it('includes primary frontend dev server ports', () => {
    expect(COMMON_DEV_PORTS).toContain(5173);
    expect(COMMON_DEV_PORTS).toContain(3000);
    expect(COMMON_DEV_PORTS).toContain(4200);
    expect(COMMON_DEV_PORTS).toContain(4173);
    expect(COMMON_DEV_PORTS).toContain(4321);
  });
});
