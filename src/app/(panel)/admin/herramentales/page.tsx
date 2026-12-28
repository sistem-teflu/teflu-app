import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { requirePermission } from '@/lib/auth/dal';
import { listActivePartNumberOptions } from '@/modules/part-numbers/model/repository';
import { listToolings } from '@/modules/toolings/model/repository';
import { ToolingsManager } from '@/modules/toolings/views/toolings-manager';

export const metadata: Metadata = { title: 'Herramentales' };

export default async function ToolingsPage() {
  await requirePermission(['catalogs:manage']);

  const [toolings, partNumbers] = await Promise.all([
    listToolings(),
    listActivePartNumberOptions(),
  ]);

  return (
    <>
      <PageHeader
        title="Herramentales"
        description="Administra el catálogo de herramentales y vincula los números de parte que corresponden a cada uno."
      />
      <ToolingsManager initialToolings={toolings} allPartNumbers={partNumbers} />
    </>
  );
}