function csvEscape(val) {
  const str = String(val ?? '').replace(/"/g, '""');
  return `"${str}"`;
}

/**
 * Exports all conference results (Brainstorming, Voting, Action Plans, Reflections)
 * as a UTF-8 BOM CSV file so Excel opens Korean characters cleanly.
 */
export function exportConferenceReport(state) {
  const rows = [];
  rows.push(['Section', 'Author', 'Country', 'Category / Who / Mood', 'Content', 'Votes / Likes']);

  // 1. Brainstorming
  (state.brainstormCards || []).forEach((c) => {
    rows.push([
      'Brainstorming',
      c.authorName,
      c.authorCountry,
      c.category,
      c.text,
      c.likes,
    ]);
  });

  // 2. Voting
  const totalVotes = (state.votingOptions || []).reduce((s, o) => s + o.votes, 0);
  (state.votingOptions || []).forEach((v) => {
    const pct = totalVotes > 0 ? Math.round((v.votes / totalVotes) * 100) : 0;
    const isWinner = state.votingConfig?.winnerId === v.id ? ' [SELECTED]' : '';
    rows.push([
      'Voting',
      '-',
      '-',
      v.category,
      `${v.label}${isWinner}`,
      `${v.votes} (${pct}%)`,
    ]);
  });

  // 3. Action Plans
  (state.actionPlans || []).forEach((a) => {
    rows.push([
      'Action Plan',
      a.authorName,
      a.authorCountry,
      `Who: ${a.who}`,
      a.action,
      a.targetIssue,
    ]);
  });

  // 4. Reflections
  (state.reflections || []).forEach((r) => {
    rows.push([
      'Reflection',
      r.authorName,
      r.authorCountry,
      r.mood,
      r.message,
      '-',
    ]);
  });

  const csvContent = '\uFEFF' + rows.map((r) => r.map(csvEscape).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Korea_India_Conference_Results_Dec18.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
