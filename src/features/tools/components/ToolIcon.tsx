import {
  Baby,
  BookOpenCheck,
  CalendarCheck2,
  FileSignature,
  GlobeLock,
  ImageOff,
  KeyRound,
  LifeBuoy,
  Link2,
  Lock,
  MessageSquareWarning,
  Scale,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import type { ToolIconKey } from '@/features/tools/config';

interface ToolIconProps {
  iconKey: ToolIconKey;
  className?: string;
}

/** Отрисовывает иконку инструмента по его ключу из конфигурации */
export function ToolIcon({ iconKey, className = 'h-5 w-5' }: ToolIconProps) {
  switch (iconKey) {
    case 'imageOff':
      return <ImageOff className={className} aria-hidden="true" />;
    case 'link2':
      return <Link2 className={className} aria-hidden="true" />;
    case 'messageWarning':
      return <MessageSquareWarning className={className} aria-hidden="true" />;
    case 'keyRound':
      return <KeyRound className={className} aria-hidden="true" />;
    case 'lock':
      return <Lock className={className} aria-hidden="true" />;
    case 'sliders':
      return <SlidersHorizontal className={className} aria-hidden="true" />;
    case 'shieldAlert':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'globeLock':
      return <GlobeLock className={className} aria-hidden="true" />;
    case 'calendarCheck':
      return <CalendarCheck2 className={className} aria-hidden="true" />;
    case 'fileSignature':
      return <FileSignature className={className} aria-hidden="true" />;
    case 'bookOpen':
      return <BookOpenCheck className={className} aria-hidden="true" />;
    case 'lifeBuoy':
      return <LifeBuoy className={className} aria-hidden="true" />;
    case 'baby':
      return <Baby className={className} aria-hidden="true" />;
    case 'scale':
      return <Scale className={className} aria-hidden="true" />;
  }
}
