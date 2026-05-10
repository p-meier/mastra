import type {
  StorageSkillType,
  StorageSkillSnapshotType,
  StorageResolvedSkillType,
  StorageCreateSkillInput,
  StorageUpdateSkillInput,
  StorageListSkillsInput,
  StorageListSkillsOutput,
  StorageListSkillsResolvedOutput,
} from '../../types';
import { VersionedStorageDomain } from '../versioned';
import type { VersionBase, CreateVersionInputBase, ListVersionsInputBase, ListVersionsOutputBase } from '../versioned';

// ============================================================================
// Skill Version Types
// ============================================================================

/**
 * Represents a stored version of a skill's definition.
 * Definition fields are top-level on the version row (no nested snapshot object).
 */
export interface SkillVersion extends StorageSkillSnapshotType, VersionBase {
  /** ID of the skill this version belongs to */
  skillId: string;
}

/**
 * Input for creating a new skill version.
 * Definition fields are top-level (no nested snapshot object).
 */
export interface CreateSkillVersionInput extends StorageSkillSnapshotType, CreateVersionInputBase {
  /** ID of the skill this version belongs to */
  skillId: string;
}

/**
 * Sort direction for version listings.
 */
export type SkillVersionSortDirection = 'ASC' | 'DESC';

/**
 * Fields that can be used for ordering version listings.
 */
export type SkillVersionOrderBy = 'versionNumber' | 'createdAt';

/**
 * Input for listing skill versions with pagination and sorting.
 */
export interface ListSkillVersionsInput extends ListVersionsInputBase {
  /** ID of the skill to list versions for */
  skillId: string;
}

/**
 * Output for listing skill versions with pagination info.
 */
export interface ListSkillVersionsOutput extends ListVersionsOutputBase<SkillVersion> {}

function sortKeys(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function normalizeSnapshotValueForComparison(value: unknown, topLevel = true): unknown {
  if (value === undefined || (topLevel && value === null)) {
    return undefined;
  }

  if (value instanceof Date) {
    return value.toJSON();
  }

  if (Array.isArray(value)) {
    return value.map(item => (item === undefined ? null : normalizeSnapshotValueForComparison(item, false)));
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const normalized: Record<string, unknown> = {};

    for (const key of Object.keys(record).sort(sortKeys)) {
      const normalizedValue = normalizeSnapshotValueForComparison(record[key], false);
      if (normalizedValue !== undefined) {
        normalized[key] = normalizedValue;
      }
    }

    return normalized;
  }

  return value;
}

export function areSkillSnapshotValuesEqual(left: unknown, right: unknown): boolean {
  return (
    JSON.stringify(normalizeSnapshotValueForComparison(left)) ===
    JSON.stringify(normalizeSnapshotValueForComparison(right))
  );
}

export function getChangedSkillSnapshotFields(
  fieldNames: readonly string[],
  updates: Record<string, unknown>,
  latestConfig: Record<string, unknown>,
): string[] {
  return fieldNames.filter(
    field => field in updates && !areSkillSnapshotValuesEqual(updates[field], latestConfig[field]),
  );
}

// ============================================================================
// SkillsStorage Base Class
// ============================================================================

export abstract class SkillsStorage extends VersionedStorageDomain<
  StorageSkillType,
  StorageSkillSnapshotType,
  StorageResolvedSkillType,
  SkillVersion,
  CreateSkillVersionInput,
  ListSkillVersionsInput,
  ListSkillVersionsOutput,
  { skill: StorageCreateSkillInput },
  StorageUpdateSkillInput,
  StorageListSkillsInput | undefined,
  StorageListSkillsOutput,
  StorageListSkillsResolvedOutput
> {
  protected readonly listKey = 'skills';
  protected readonly versionMetadataFields = [
    'id',
    'skillId',
    'versionNumber',
    'changedFields',
    'changeMessage',
    'createdAt',
  ] satisfies (keyof SkillVersion)[];

  constructor() {
    super({
      component: 'STORAGE',
      name: 'SKILLS',
    });
  }
}
