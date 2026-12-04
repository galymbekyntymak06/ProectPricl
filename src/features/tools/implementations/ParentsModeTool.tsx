import { HudPanel } from '@/components/ui';
import { GuideViewer } from '@/features/tools/components/GuideViewer';
import { PARENTS_GUIDE } from '@/data/privacyGuides';

export function ParentsModeTool() {
  return (
    <HudPanel padding="lg">
      <GuideViewer guide={PARENTS_GUIDE} />
    </HudPanel>
  );
}
