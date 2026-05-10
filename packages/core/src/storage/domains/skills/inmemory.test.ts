import { describe, it, expect, beforeEach } from 'vitest';

import type { SkillVersionTree } from '../../types';
import { InMemoryDB } from '../inmemory-db';
import { areSkillSnapshotValuesEqual } from './base';
import { InMemorySkillsStorage } from './inmemory';

describe('InMemorySkillsStorage', () => {
  let db: InMemoryDB;
  let storage: InMemorySkillsStorage;

  beforeEach(() => {
    db = new InMemoryDB();
    storage = new InMemorySkillsStorage({ db });
  });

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

  async function createSkill() {
    await storage.create({
      skill: {
        id: 'skill-1',
        name: 'test-skill',
        description: 'A test skill',
        instructions: 'Follow the test instructions.',
        license: null,
        metadata: {
          scope: 'global',
          origin: 'platform',
          path: '/skills/test-skill',
        },
        tree: treeA,
      } as any,
    });
  }

  it('does not create a new version for semantically unchanged JSON snapshot fields', async () => {
    await createSkill();

    await storage.update({
      id: 'skill-1',
      license: undefined,
      metadata: {
        path: '/skills/test-skill',
        scope: 'global',
        origin: 'platform',
      },
      tree: treeB,
    } as any);

    expect(await storage.countVersions('skill-1')).toBe(1);

    const latestVersion = await storage.getLatestVersion('skill-1');
    expect(latestVersion?.versionNumber).toBe(1);
    expect(latestVersion?.changedFields).toEqual([
      'name',
      'description',
      'instructions',
      'license',
      'metadata',
      'tree',
    ]);
  });

  it('still creates a new version when a snapshot field changes', async () => {
    await createSkill();

    await storage.update({
      id: 'skill-1',
      metadata: {
        scope: 'personal',
        origin: 'platform',
        path: '/skills/test-skill',
      },
      tree: treeB,
    });

    expect(await storage.countVersions('skill-1')).toBe(2);

    const latestVersion = await storage.getLatestVersion('skill-1');
    expect(latestVersion?.versionNumber).toBe(2);
    expect(latestVersion?.changedFields).toEqual(['metadata']);
  });

  it('preserves explicit nested null values when comparing snapshot JSON', () => {
    expect(areSkillSnapshotValuesEqual({ a: null }, {})).toBe(false);
    expect(areSkillSnapshotValuesEqual(null, undefined)).toBe(true);
  });
});
