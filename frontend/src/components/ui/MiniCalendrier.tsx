import { Calendrier } from '@/components/ui/Calendrier';

interface MiniCalendrierProps {
  /** Date sélectionnée (YYYY-MM-DD). */
  value: string;
  onSelect: (date: string) => void;
}

export function MiniCalendrier({ value, onSelect }: MiniCalendrierProps) {
  return <Calendrier variante="mini" value={value} onSelect={onSelect} />;
}

export default MiniCalendrier;
