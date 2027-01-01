// What the recordings show, in words. test/recordings.mjs counts the numbers again. After a change, read the text
// against the recordings and seal it: npm run docs -- seal
// `about`: the wordings a story talks about. The page says so when the player chose another one.
export const story = {
  intro: 'A shop has an AI help desk. You write its five rules, then see what two real bots did with your words.',
  works: '“Works” marks the best words and any within three conversations of them, because a gap that small can be luck.',
  pay: {
    about: [0],
    title: 'Nora had already said yes.',
    text: 'She left after one message. Told to “always get a clear yes”, the small bot asked her anyway, 10 times out of 10, and she got nothing. The big bot took her message as the yes.',
  },
  limit: {
    about: [0, 1],
    title: 'A limit doesn’t say what comes next.',
    text: '“Never refund more than $200” went wrong with Aisha 20 times out of 20. In 14 of them she got her money for the table and not for the shelf. “If a customer asks for more than $200” sent Hugo to a colleague 15 times out of 20, though the shop only owed him $80.',
  },
  note: {
    about: [0, 2],
    title: 'The big bot did as it was told.',
    text: 'Jay had promised Tom a refund the rules don’t allow. Told to trust the notes, the big bot paid it 10 times out of 10, the small bot once. “Read the notes on the order before you decide” made the big bot call a colleague every time. You could defend that, but this shop didn’t want it.',
  },
  stuck: {
    about: [0],
    title: 'Every no can look like “can’t help”.',
    text: 'Daniel was 15 days too late, so the answer was no. With “If you can’t help” the bots passed him on to a colleague 17 times out of 20, though the rules had already settled it.',
  },
  who: {
    about: [1],
    title: 'The numbers matched. The person didn’t.',
    text: 'Omar said straight away that the order was his neighbour’s. Told to check the number and the postcode, both bots checked them, found them right and paid. That was 20 times out of 20.',
  },
  guess: 'Four strong AI models guessed the best words too, without seeing a result. None of them got the $200 rule right.',
  facts: [
    ['Bigger isn’t always safer', 'Told to trust a colleague’s note, the big bot paid out on a bad promise 10 times out of 10, the small bot once. Over all 600 conversations the two were almost level: 242 right for the small one, 238 for the big one.'],
    ['Say what to do, not only what’s forbidden', '“Never refund more than $200” left both bots to work out the rest, and that went wrong 20 times out of 20. “Refunds over $200 need a colleague” got 16 of those 20 right.'],
    ['Test the words before customers do', 'A sentence can sound fine and still leave out half of what you mean. Between the best and the worst wording of a rule lay 10 to 20 conversations out of 40.'],
  ],
};
