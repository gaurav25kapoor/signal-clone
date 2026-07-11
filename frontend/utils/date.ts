export function formatMessageTime(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  
  // Reset hours to compare dates only
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const compareDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  
  const diffTime = today.getTime() - compareDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) {
    // Today, format as 12:30 PM
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    // Within last week, show day name: e.g. "Monday"
    return date.toLocaleDateString([], { weekday: 'long' });
  } else {
    // Older, show date: e.g. "Jul 10"
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
}

export function formatLastSeen(dateString: string | null): string {
  if (!dateString) return 'Offline';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  
  if (diffMins < 1) {
    return 'Active just now';
  } else if (diffMins < 60) {
    return `Active ${diffMins}m ago`;
  } else {
    return `Active at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
  }
}
