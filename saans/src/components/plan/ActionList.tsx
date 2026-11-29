import type { Action } from '@/lib/schemas';
import ActionCard from './ActionCard';

interface ActionListProps {
  actions: readonly Action[];
  /** Language of the action text (AI plans may be in Hindi). */
  lang: string;
  checked: ReadonlySet<string>;
  onToggle: (id: string) => void;
}

/** List of action cards sharing one completion state. */
export function ActionList({ actions, lang, checked, onToggle }: ActionListProps) {
  return (
    <ul className="space-y-2">
      {actions.map(action => (
        <ActionCard
          key={action.id}
          action={action}
          lang={lang}
          checked={checked.has(action.id)}
          onToggle={onToggle}
        />
      ))}
    </ul>
  );
}
