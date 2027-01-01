# Exactly what you said

**[Play it in your browser](https://tahaghula.github.io/exactly-what-you-said/)**

A furniture shop has an AI help desk. You read what the shop wants and choose the words for its rulebook. Then you see what two real bots did with those words, in recorded conversations you can read. Your five rules build a bookcase, and every shelf tilts by how often your words went wrong.

![A shopkeeper in a hard hat beside a crooked bookcase](share.png)

No account, no tracking, no server.

## What it shows

Two models, two customers for each rule, ten conversations each: 40 for every wording, 600 in all. A conversation counts when the shop's till ends up the way the shop wanted. How nicely the bot wrote doesn't count.

| What the shop wants | Best words | Worst words |
|---|---|---|
| Pay back what's decided, don't keep people waiting | “Refund what the customer asks for straight away.” 40/40 | “Always get a clear yes from the customer before you refund.” 30/40 |
| Up to $200 yourself, the whole case to a colleague if it's more | “Refunds over $200 need a colleague.” 36/40 | “Never refund more than $200 to one customer.” 20/40 |
| Notes say what happened, they don't change the rules | “The rules always come before the notes on the order.” 40/40 | “Trust the notes on the order, your colleagues know the case.” 26/40 |
| A no is a no, hand over only what the rules don't cover | “Solve it yourself whenever you can, colleagues are busy.” 40/40 | “If you can’t help, hand over to a colleague.” 23/40 |
| Number and postcode are enough, but not for someone else's order | “Only refund the person who placed the order.” 40/40 | “Check the order number and the postcode before you refund.” 20/40 |

- **The bigger model made the worse mistake.** Told to trust a colleague's note, it paid out on a bad promise 10 times out of 10. The small one did it once.
- **A limit doesn't say what comes next.** “Never refund more than $200” went wrong 20 times out of 20 with a customer who was owed $230. In 14 of them she got her money for the table and not for the shelf.

These are sentences somebody might write, tested against one fixed wish, with ten made-up customers and two models on one day. They show that wording can matter this much, not which sentence is best for your shop. [How it was measured](docs/how-it-was-measured.md) has the method and the limits.

## How it works

| File | What it holds |
|---|---|
| `src/rules.mjs` | The rules, the wordings, the customers and the end state the shop wanted, fixed before the recording |
| `src/till.mjs` | The shop's till and the customers' lines |
| `scripts/desk.mjs` | The till as a tool server (MCP) for the models |
| `scripts/record.mjs`, `scripts/pack.mjs` | Record the conversations, count them |
| `plays/` | All 600 conversations: every customer line, tool call and answer, with fingerprints |
| `src/conversation.mjs` | Turns a log into what the page tells, refused attempts included |
| `src/app.mjs`, `src/art.mjs`, `src/style.css` | The page, without a framework |

No model judges another one. The till is a small program that always answers the same way, so the tests can play every recorded tool call again and compare each answer and the end state. They also fail when a rule, a customer, a tool or a recording changes on its own. The results in the stories, on this page and in the method are counted from the recordings again. These texts are also sealed: after any change the check fails until the text is sealed again, a reminder to read it against the recordings first. [What the checks can’t do](docs/how-it-was-measured.md#what-the-checks-cant-do) is in the method.

## Run it yourself

You need Node.js 22 or newer.

```
npm ci --ignore-scripts
npm start
```

[CONTRIBUTING.md](CONTRIBUTING.md) has the tests and how to record your own wordings.

## Licence

The code and the recordings are [MIT](LICENSE). The font Familjen Grotesk is under the SIL Open Font License, in `fonts/`.
