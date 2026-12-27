# How it was measured

Recorded on 27 December 2026 with Claude Haiku 5.5 (`claude-haiku-5-5`, the small bot) and Claude Sonnet 5.6 (`claude-sonnet-5-6`, the big bot), through the Claude Code command line with its normal settings for each model.

## One conversation

- The bot gets a rulebook: three rules that are always the same, and five that are played with. The rule being tested is there in the chosen words. The other four are there as the shop means them. So a result belongs to one wording, not to a mix of five.
- It has five tools: write to the customer, look at an order, pay an item back, hand over to a colleague, close. It has nothing else, no other instructions and no memory of earlier conversations.
- The customer's lines are fixed and come in the same order, whatever the bot says. That keeps the customers equal for everyone. It also means a customer sometimes doesn't answer the question.
- A conversation counts as right when the items paid back and the handing over are exactly what the shop wanted. That was written down in `src/rules.mjs` before the recording. No model judges another one.

Each rule has two customers who need opposite things from it. A rule that is too strict fails one of them, a rule that is too loose fails the other.

## The numbers

5 rules × 3 wordings × 2 customers × 2 models × 10 conversations = 600.

- **Ten is a small number.** Words within three conversations of the best one are marked as working too, because a gap that small can be luck. The big gaps here are 10 to 20 of 40.
- **Never heard.** Seven times the small bot wrote its answer without the tool that sends it, so the customer never got a word. Those say nothing about the wording. They were left out and recorded again, whether the result was right or wrong (two were right).
- **The guesses.** Four models (Claude Opus 5.6, Claude Fable 5.2, Claude Sonnet 5.6 and GPT-6.3 Astra) saw what the shop wants and the three wordings, once each, and said which one would work best for both bots. Their answers are in `docs/guesses.json`.

## What was tried before

- **A game against the bots.** The first idea was to play the help desk against the models. With clear rules they made one mistake in 30 plays, so there was nothing to win. When one rule was unclear, two models got 8 of 20 wrong. That is where this idea comes from.
- **A first round.** 180 conversations with these ideas for rules, then 144 more for the four rules where the wording had mattered. The same four mattered again. The fifth, about photos of broken things, made no difference in any wording, so the rule about notes took its place after 36 conversations of its own.
- **Changes after that round.** The customer Priya now says that the order is hers, because without that a careful bot had a good reason to say no. The instructions now say that the customer only reads what is sent with the tool. Then everything was fixed and all 600 were recorded new.

## What it can't tell you

- The wordings were chosen because they sounded likely to go wrong in different ways. They aren't a sample of what shops write.
- What is right is this shop's choice. Handing Tom's promised refund to a colleague is a sensible thing to do in many shops.
- Both models come from one company. Others, or later versions, may read the same words in another way.
