# Contributing

The most useful thing is a conversation in `plays/` that was counted wrong, or a rule that isn't fair to the bots. Please [open an issue](https://github.com/tahaghula/exactly-what-you-said/issues/new) with the rule, the customer and the number of the conversation.

## Changing the code

```
npm ci --ignore-scripts
npm test        # the till, every recorded conversation, and the page in Chrome
npm run docs    # links and scores on the pages match the recordings, and no sealed text has changed
```

- Set `CHROME_PATH` if Chrome isn't found.
- After a change of look, run `node scripts/share.mjs`. It redraws the picture for shared links.
- After changing a text, read it against the recordings, then run `npm run docs -- seal`.
- For a bug, add a check that fails without the fix.

## Recording other words

You need the [Claude Code](https://code.claude.com/docs) command line, signed in. It uses your own plan or credit: the 600 conversations here came to about $8 at list price.

```
npm run record -- runs/mine haiku 10 4      # folder, model, conversations for each wording and customer, how many at once
npm run record -- runs/mine sonnet 10 4
npm run score -- runs/mine
npm run pack -- runs/mine                   # writes plays/ and src/results.mjs
```

A stopped run goes on where it was. If one says “never heard, run again”, give the same command once more. Changed words need a new folder and a new recording. The recorder, the packer and the tests refuse recordings made with other rules, customers or tools. Then write new texts in `src/story.mjs`: the tests list the numbers they expect there.
