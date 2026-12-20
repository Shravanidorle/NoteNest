import { FileText } from 'lucide-react';

export default function EmptyState({
  icon: Icon = FileText,
  title,
  description,
  action,
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">
        <Icon size={24} />
      </div>
      <h3 className="empty-title">{title}</h3>
      {description && <p className="empty-description">{description}</p>}
      {action}
    </div>
  );
}
