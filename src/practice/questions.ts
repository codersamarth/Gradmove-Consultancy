/** Our own practice questions. They aren't taken from any school's question bank, and the page says so. */
export const topics = { why: 'Why this degree', goals: 'Your goals', people: 'Working with people', setbacks: 'Setbacks and decisions', you: 'You outside the CV', opinion: 'Opinions and surprises' } as const;
export type Topic = keyof typeof topics;
export interface Question { topic: Topic; text: string; tip: string }

export const questions: Question[] = [
  { topic: 'why', text: 'Why do you want to study management now, and not after a few years of work?', tip: 'Give a reason that’s about you. If anyone in your year could say it, go one step further.' },
  { topic: 'why', text: 'Why this school, and not another one on your list?', tip: 'Name one thing you’d only find there, then say what you’d do with it.' },
  { topic: 'why', text: 'What would you add to your classmates’ experience?', tip: 'Pick one thing you know or have done, and say when a classmate would need it.' },
  { topic: 'why', text: 'What do you expect to find hardest about this programme?', tip: 'Be honest about a real gap, then say what you’re already doing about it.' },
  { topic: 'why', text: 'What have you done to find out whether this programme suits you?', tip: 'Mention who you spoke to or what you read, and what it changed in your mind.' },
  { topic: 'goals', text: 'What job do you want straight after this degree, and why that one?', tip: 'Name a role and a kind of company. “Consulting or finance” sounds undecided.' },
  { topic: 'goals', text: 'Where would you like to be five years after graduating?', tip: 'Link it to the first job. The listener should be able to see the path between them.' },
  { topic: 'goals', text: 'What will you do if you don’t get the job you’re aiming for?', tip: 'Show a second route to the same goal, not a different goal.' },
  { topic: 'goals', text: 'Which skill do you most need to build, and how will you build it?', tip: 'Choose a skill your goal needs, and give one example of when you missed it.' },
  { topic: 'goals', text: 'Tell us about someone whose career you’d like to learn from.', tip: 'Spend one sentence on them and the rest on what you’d take from it.' },
  { topic: 'people', text: 'Tell us about a time you worked with someone you disagreed with.', tip: 'Give their view fairly. Then say what you did, and how it ended.' },
  { topic: 'people', text: 'Describe a time you led something without being in charge.', tip: 'Say what nobody was doing, and what you did first.' },
  { topic: 'people', text: 'What would your last team say is difficult about working with you?', tip: 'Pick something true and small enough to work on. Skip “I’m a perfectionist”.' },
  { topic: 'people', text: 'Someone in your group project has stopped doing their share. What do you do?', tip: 'Start by finding out why. Then give an order of steps, not one big gesture.' },
  { topic: 'people', text: 'Tell us about a time you helped someone else do well.', tip: 'The result should be theirs. Say what they could do afterwards.' },
  { topic: 'people', text: 'Describe working with people from a different background to yours.', tip: 'Give one moment you misread something, and what you do differently now.' },
  { topic: 'setbacks', text: 'Tell us about something that didn’t go to plan.', tip: 'Keep the problem short. Spend most of your time on what you did next.' },
  { topic: 'setbacks', text: 'Describe a decision you made without having all the facts.', tip: 'Say what you did know, what you risked, and how you’d judge it now.' },
  { topic: 'setbacks', text: 'What’s the most useful criticism you’ve had?', tip: 'Quote it in a few words, then show one thing you changed because of it.' },
  { topic: 'setbacks', text: 'Tell us about a grade or result you weren’t happy with.', tip: 'Don’t apologise or blame. Say what caused it, and point to stronger evidence.' },
  { topic: 'setbacks', text: 'How do you decide what to drop when everything is urgent?', tip: 'Use a real week. Say what you dropped as well as what you kept.' },
  { topic: 'you', text: 'Tell us something that isn’t on your CV.', tip: 'Choose something you could talk about for ten minutes, and say why it matters to you.' },
  { topic: 'you', text: 'Introduce yourself to your future classmates.', tip: 'Skip your degree and grades. Give them a reason to come and talk to you.' },
  { topic: 'you', text: 'What do you do that makes you lose track of time?', tip: 'Describe one moment of it. Detail is more convincing than “I’m passionate about”.' },
  { topic: 'you', text: 'What have you changed your mind about in the last two years?', tip: 'Say what you used to think, what changed it, and what you think now.' },
  { topic: 'you', text: 'Which three words would your friends use to describe you?', tip: 'Give all three quickly, then prove one of them with a story.' },
  { topic: 'opinion', text: 'Which company do you think is badly run, and what would you change first?', tip: 'Make one clear point and give a reason. You’re being asked how you think, not whether you’re right.' },
  { topic: 'opinion', text: 'Should companies tell customers when they’re talking to an AI?', tip: 'Take a side in your first sentence. Then give the best argument against it.' },
  { topic: 'opinion', text: 'You’re given £1,000 and one month to make your town better. What do you do?', tip: 'Choose one thing. Say who it’s for, and how you’d know it worked.' },
  { topic: 'opinion', text: 'Explain something from your degree to a ten-year-old.', tip: 'Use one comparison from everyday life and stay with it.' },
  { topic: 'opinion', text: 'What’s a rule you’d get rid of at your university?', tip: 'Explain why the rule exists before you argue against it.' },
  { topic: 'opinion', text: 'Is it better to be liked or respected at work?', tip: '“Both” is allowed only if you say which comes first, and when.' },
];

/** Picks questions at random without repeats. `used` is newest first: unused questions come first, then the oldest. */
export function pick(count: number, topic: Topic | 'any', used: string[], random = Math.random): Question[] {
  const pool = questions.filter((q) => topic === 'any' || q.topic === topic);
  const shuffled = [...pool].map((q) => [random(), q] as const).sort((a, b) => a[0] - b[0]).map(([, q]) => q);
  const fresh = shuffled.filter((q) => !used.includes(q.text));
  return [...fresh, ...shuffled.filter((q) => used.includes(q.text)).sort((a, b) => used.indexOf(b.text) - used.indexOf(a.text))].slice(0, count);
}
