import type { SkillVersionTree } from '@mastra/core/storage';
import { Pool } from 'pg';
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';

import { connectionString } from '../../test-utils';
import { SkillsPG } from '.';

describe('SkillsPG', () => {
  const schemaName = `skills_diff_${process.pid}`;
  let pool: Pool;
  let storage: SkillsPG;

  const treeA: SkillVersionTree = {
    entries: {
      'references/api.md': { blobHash: 'hash-api', size: 12, mimeType: 'text/markdown' },
      'SKILL.md': { blobHash: 'hash-skill', size: 34, mimeType: 'text/markdown' },
    },
  };

  const treeB: SkillVersionTree = {
    entries: {
      'SKILL.md': { mimeType: 'text/markdown', size: 34, blobHash: 'hash-skill' },
      'references/api.md': { mimeType: 'text/markdown', size: 12, blobHash: 'hash-api' },
    },
  };

  beforeAll(async () => {
    pool = new Pool({ connectionString });
    storage = new SkillsPG({ pool, schemaName });
    await storage.init();
  });

  afterEach(async () => {
    await storage.dangerouslyClearAll();
  });

  afterAll(async () => {
    await pool.query(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
    await pool.end();
  });

  it('does not create a new version for semantically unchanged JSON snapshot fields after PG roundtrip', async () => {
    await storage.create({
      skill: {
        id: 'skill-pg-1',
        name: 'test-skill',
        description: 'A test skill',
        instructions: 'Follow the test instructions.',
        license: undefined,
        metadata: {
          scope: 'global',
          origin: 'platform',
          path: '/skills/test-skill',
        },
        tree: treeA,
      } as any,
    });

    await storage.update({
      id: 'skill-pg-1',
      license: undefined,
      metadata: {
        path: '/skills/test-skill',
        scope: 'global',
        origin: 'platform',
      },
      tree: treeB,
    } as any);

    expect(await storage.countVersions('skill-pg-1')).toBe(1);

    const latestVersion = await storage.getLatestVersion('skill-pg-1');
    expect(latestVersion?.versionNumber).toBe(1);
  });
});
