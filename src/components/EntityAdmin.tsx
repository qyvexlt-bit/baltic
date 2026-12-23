import { query } from '@/lib/db';
import type { Entity } from '@/lib/entities';
import { EntityList, type Opts } from '@/components/EntityList';

export async function EntityAdmin({ entity, refOptions, where }: { entity: Entity; refOptions?: Opts; where?: string }) {
  const rows = await query<Record<string, any>>(`SELECT * FROM \`${entity.table}\` ${where ?? ''} ORDER BY ${entity.orderBy}`);
  return (
    <EntityList
      entityKey={entity.key}
      title={entity.title}
      fields={entity.fields}
      refOptions={refOptions}
      items={rows.map((r) => ({ row: { ...r }, summary: entity.summary(r) }))}
    />
  );
}
