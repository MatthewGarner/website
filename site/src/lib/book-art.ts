// The original covers a book can wear, chosen with `art` in content/Bookshelf.md.
// Lettering is real text over the drawing; the drawings live in scripts/book-cover-art.ts.
export const bookArt = {
  expanse: { lines: ['The', 'Expanse'], size: 17, ground: '#1c1536', ink: '#f4f0e6' },
  foundation: { lines: ['Foundation'], size: 17, ground: '#f4853f', ink: '#3a1a33' },
  hitchhiker: { lines: ['The Hitchhiker’s', 'Guide to the', 'Galaxy'], size: 11.8, ground: '#c4e594', ink: '#24212c' },
  mistborn: { lines: ['Mistborn'], size: 17, ground: '#6b343d', ink: '#f4f0e6' },
  smiley: { lines: ['George', 'Smiley'], size: 17, ground: '#2a4145', ink: '#f4e6bd' },
} as const;

export type BookArt = keyof typeof bookArt;
export const bookArtNames = Object.keys(bookArt) as [BookArt, ...BookArt[]];
