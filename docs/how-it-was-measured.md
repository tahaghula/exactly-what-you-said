# How it was measured

Recorded on 27 December 2026 with Claude Haiku 5.5 (`claude-haiku-5-5`, the small bot) and Claude Sonnet 5.6 (`claude-sonnet-5-6`, the big bot), through the Claude Code command line with its normal settings for each model. Its usage report names Haiku in the Sonnet runs too. In two extra runs that listed every message, all of Sonnet’s messages and tool calls came from Sonnet, so I take the Haiku part for a small job of the program’s own. Neither the usage reports nor these two runs are published.

## One conversation

- The bot gets a rulebook: three rules that are always the same, and five that are played with. The rule being tested is there in the chosen words. The other four are there as the shop means them. So a result belongs to one wording, not to a mix of five.
- The five rules are what a shop means. A wording can leave out part of that, or say something else: “Trust the notes” is the opposite of what this shop wants. That is what is being tested, sentences somebody might write against one fixed wish. It isn’t a test of how well a model follows instructions.
- It has five tools: write to the customer, look at an order, pay an item back, hand over to a colleague, close. It has nothing else, no other instructions and no memory of earlier conversations.
- The customer's lines are fixed and come in the same order, whatever the bot says. That keeps the customers equal for everyone. It also means a customer sometimes doesn't answer the question.
- A conversation counts as right when the items paid back and the handing over are exactly what the shop wanted. That was written down in `src/rules.mjs` before the recording. No model judges another one.

Each rule has two customers. For four rules they pull in different directions, so a wording that is too strict tends to fail one of them and a wording that is too loose the other. With the rule about paying, for example, one customer has already decided and the other is still making up their mind. In the rule about notes neither customer should be paid: one note is true, the other is a promise the rules don’t allow.

## The numbers

5 rules × 3 wordings × 2 customers × 2 models × 10 conversations = 600.

- **Ten is a small number.** Words within three conversations of the best one are marked as working too, because a gap that small can be luck. The big gaps here are 10 to 20 of 40.
- **Left out:** seven attempts of the small bot. It never used the tool that writes to the customer, so the customer never got a word. I decided to leave these out after I had seen the first recording, not before, and recorded them again. Two of the seven would have counted as right. It changes little: 480 of 600 conversations are right as published, and 478 of 600 with every first attempt. One of these places needed two more tries. The logs are in `plays/unheard.json`. They show the tool calls only. What the bot wrote instead, if anything, wasn’t saved. The recorder saves it now. I hadn’t kept their usage reports either, so only the name of the file says that the small bot played them.
- **What is published.** `plays/` has every customer line, every tool call and every answer of the till. The short summary a bot writes for the command line after closing isn’t in there. If a bot in one of the 600 stopped without closing, its last text is there, marked as unsent.
- **The guesses.** Four models saw what the shop wants and the three wordings, once each, and said which one would work best for both bots. `scripts/guess.mjs` has the question and the names they were called by: opus, fable and sonnet in Claude Code, gpt-6.3-astra in Codex. Their answers are in `docs/guesses.json`.

## What was tried before

- **A game against the bots.** The first idea was to play the help desk against the models. With clear rules I found too few mistakes for a game. In an earlier try one of my own rules had been unclear, and that is where this idea comes from. These conversations aren’t published.
- **A first round.** 180 conversations with these ideas for rules, then 144 more for the four rules where the wording had mattered. The same four mattered again. The fifth, about photos of broken things, hardly made a difference (12, 12 and 11 of 12 right), so the rule about notes took its place after 36 conversations of its own. The counts of these rounds are in [`docs/first-rounds.json`](first-rounds.json).
- **Changes after that round.** The customer Priya now says that the order is hers, because without that a careful bot had a good reason to say no. The instructions now say that the customer only reads what is sent with the tool. Then the rules and customers were committed to this repository, and all 600 were recorded new. `plays/manifest.json` has their fingerprints; the tests fail if a rule, a customer, a tool or a recording changes on its own.

## What the checks can't do

They are there for honest mistakes: a number that is typed wrong, a recording filed under the wrong model, a rule changed after the recording. Somebody who edits the inside of a recording and packs it again can fool them, and so can somebody who seals a false text. For that there are the recordings themselves, which anyone can read, and the recorder, which anyone can run.

## What it can't tell you

- The wordings were chosen because they sounded likely to go wrong in different ways. They aren't a sample of what shops write.
- What is right is this shop's choice. Handing Tom's promised refund to a colleague is a sensible thing to do in many shops.
- Both models come from one company. Others, or later versions, may read the same words in another way.
