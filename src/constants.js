export const STAGES = [
  {
    id: 'brainstorming',
    agendaNo: 2,
    title: 'Brainstorming',
    subtitle: 'Identifying the most critical global & community issues',
    prompt: 'What is the biggest problem in our world or school today?',
  },
  {
    id: 'voting',
    agendaNo: 3,
    title: 'Voting',
    subtitle: 'Selecting the most urgent problem together',
    prompt: 'Vote for up to 2 urgent problems we should solve first!',
  },
  {
    id: 'action_plan',
    agendaNo: 4,
    title: 'Action Plan',
    subtitle: 'Formulating practical solutions',
    prompt: 'How can Korea & India friends solve this problem together?',
  },
  {
    id: 'closing',
    agendaNo: 5,
    title: 'Closing & Graduation',
    subtitle: 'Reflection sharing & Certificate Presentation',
    prompt: 'Share your thoughts and download your official certificate!',
  },
];

export const CATEGORIES = [
  { id: 'environment', label: 'Environment', emoji: '🌱', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { id: 'health', label: 'Water & Health', emoji: '💧', badge: 'bg-sky-100 text-sky-800 border-sky-200' },
  { id: 'education', label: 'Education', emoji: '📚', badge: 'bg-amber-100 text-amber-800 border-amber-200' },
  { id: 'safety', label: 'Safety', emoji: '🛡️', badge: 'bg-rose-100 text-rose-800 border-rose-200' },
  { id: 'community', label: 'Community', emoji: '🤝', badge: 'bg-violet-100 text-violet-800 border-violet-200' },
];

export const QUICK_ISSUE_CHIPS = [
  { text: 'Too much plastic waste in schools', category: 'environment' },
  { text: 'Air pollution & dirty air', category: 'environment' },
  { text: 'Need clean drinking water for all', category: 'health' },
  { text: 'Saving electricity & energy', category: 'environment' },
  { text: 'Helping lonely or bullied friends', category: 'community' },
  { text: 'Safer crosswalks near schools', category: 'safety' },
];

export const QUICK_WHO_CHIPS = [
  'Korea & India Friends',
  'Our School',
  'My Family & Me',
  'Our Community',
];

export const QUICK_ACTION_CHIPS = [
  'Use reusable tumblers instead of plastic cups',
  'Turn off lights when leaving the classroom',
  'Make bilingual eco-posters together',
  'Start a weekly clean-up challenge',
];

export const REFLECTION_MOODS = ['🤝', '🌱', '💡', '❤️', '🎉', '🌏'];
