import { PlaceholderPage } from '@/components/placeholder-page';

export default async function BuilderProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-500">Builder ID: {id}</p>
      <PlaceholderPage titleKey="builderProfile" />
    </div>
  );
}
