import { createClient } from '@libsql/client';
import type { Client } from '@libsql/client';
import type { SkillVersionTree } from '@mastra/core/storage';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { SkillsLibSQL } from '.';

describe('SkillsLibSQL', () => {
  let client: Client;
  let storage: SkillsLibSQL;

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

  beforeEach(async () => {
    client = createClient({ url: 'file::memory:?cache=shared' });
    storage = new SkillsLibSQL({ client });
    await storage.init();
    await storage.dangerouslyClearAll();
  });

  afterEach(async () => {
    await storage.dangerouslyClearAll();
    client.close();
  });

  it('does not create a new version for semantically unchanged JSON snapshot fields', async () => {
    await storage.create({
      skill: {
        id: 'skill-libsql-1',
        name: 'test-skill',
        description: 'A test skill',
        instructions: 'Follow the test instructions.',
        metadata: {
          scope: 'global',
          origin: 'platform',
          path: '/skills/test-skill',
        },
        tree: treeA,
      },
    });

    await storage.update({
      id: 'skill-libsql-1',
      metadata: {
        path: '/skills/test-skill',
        scope: 'global',
        origin: 'platform',
      },
      tree: treeB,
    });

    expect(await storage.countVersions('skill-libsql-1')).toBe(1);

    const latestVersion = await storage.getLatestVersion('skill-libsql-1');
    expect(latestVersion?.versionNumber).toBe(1);
  });
});
