import { requirePanelAdmin } from '@/lib/panel';
import { ENTITIES } from '@/lib/entities';
import { EntityAdmin } from '@/components/EntityAdmin';

export default async function Page() {
  await requirePanelAdmin();
  return (
    <>
      <h1 className="ph">Kreditų paketai</h1>
      <EntityAdmin entity={ENTITIES.packages} />
    </>
  );
}
