// Tricks an article title can play, chosen with `titlePlay` in its Markdown.
// Only the title moves: links, search, feeds and the reading itself keep the real words.
export const titlePlays = ['statistic', 'drift'] as const;
export type TitlePlay = typeof titlePlays[number];

/** Who the made-up statistic is about. It replaces the words in {braces}. Keep them about as long as the original. */
export const crowds = [
  'gardeners', 'people called Keith', '5am founders', 'dogs on LinkedIn', 'product managers',
  'top 1% humans', 'this page’s readers', 'tired parents', 'people like you',
];
