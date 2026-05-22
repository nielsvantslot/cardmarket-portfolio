import { CardDetailPage } from '@/components/CardDetailPage';

export default async function CardManagePage({ params }: { params: Promise<{ cardId: string }> }) {
  const { cardId } = await params;

  return <CardDetailPage cardId={cardId} />;
}
