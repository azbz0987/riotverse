import { Compass } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/** Any URL that matches no route. */
export function NotFoundPage() {
  useDocumentTitle('페이지 없음');
  return (
    <div className="container-page py-section">
      <EmptyState
        icon={Compass}
        headingAs="h1"
        title="404 · 길을 잃은 소환사"
        description="존재하지 않거나 이동된 페이지"
        action={
          <ButtonLink to="/" variant="secondary" size="sm">
            메인으로
          </ButtonLink>
        }
      />
    </div>
  );
}
