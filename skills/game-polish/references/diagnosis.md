# Is it the rules, the controls or the feedback?

Read this before adding juice to a game that players call boring, shallow, samey or unfair. The same complaint can come from a game with no decision in it and from a good game that hides its decisions. The first needs new rules, which are the designer's call. The second needs polish, which is yours.

Most of this comes from Raph Koster's essays, talks and comments. The tests are adaptations of his ideas for someone working from code. They find what is missing. Passing them all doesn't prove a game is fun.

## Contents
1. Which layer is it? Rules, inputs, feedback
2. Six quick tests
3. Three kinds of "boring"
4. "Unfair" when nothing was hidden
5. Four questions for every action
6. How juice goes wrong
7. What polish can break
8. Sources

---

## 1. Which layer is it?

Check in this order: the rules, then the inputs, then the feedback. Great effects on a dull decision wear off, and a good decision behind unreadable feedback looks dull.

| What you find | Whose job | Do |
|---|---|---|
| There is a real decision, but the player can't see what it depends on | Polish | Show the hidden state. This is often the best value in the whole pass |
| There is a real decision, but the controls get in the way | Polish | Fix the input first (`game-feel.md` §1–§2) |
| There is no real decision: one move always works | Design | Do the polish you were asked for, and say this at the top of the note, with numbers |
| The game is meant to be calm or familiar | Neither | Keep the challenge as it is. Polish the senses (`fun-and-motivation.md` §3, satisfaction) |

**A player's symptom is usually right and their cure is often wrong.** "Add more enemy types" may mean "I can't tell what the enemies are thinking". Work out the experience behind a requested feature before building it.

## 2. Six quick tests

Run the ones that fit. Each takes minutes, and the first three can run headlessly.

1. **Hidden depth.** List the variables that change what happens (suspicion, stamina, wind, combo, enemy intent). For each, count the states the rules tell apart and the states the player can see or hear. Twelve levels of anger drawn with three faces are three levels to the player. *Many inside, few outside:* show more. *Not worth showing:* suggest cutting it. Do this **before** you call a design shallow.
2. **Mash test.** Run the game with one button mashed, then with random input, then with sensible play (`mashInput` and `runWithInput` in `headless-game.mjs`, or a small script calling the game's rules). Compare win rate, time and health left. If mashing does as well as sensible play, skill doesn't matter yet. Reading the numbers can be enough: damage per second for each move, and what the enemy can do about it.
3. **Same-tactic test.** Take the inputs or strategy that beat enemy, wave or level N and use them on N+1. If they still win, N+1 is the old challenge with bigger numbers, and new art won't make it feel new. Find the first wave that breaks the opening strategy. If none does, that is the finding.
4. **Strip test.** Turn off effects, music and art until only plain shapes and one neutral cue are left. Is there still something to decide? If the game is only interesting with the effects on, expect it to pall.
5. **Macro test.** Which part would players automate if they could? That part is tedious. Shorten it, merge its steps, or suggest cutting it.
6. **Reward path.** Trace the fastest route to each reward. Players take it even when it skips the best part of the game. If it does, suggest moving the reward.

## 3. Three kinds of "boring"

They look alike in a complaint and need opposite fixes. Ask "What do you think the game wants you to do?" and watch what the player does.

| Kind | Sign | Fix |
|---|---|---|
| **Mastered.** Nothing left to work out | Plays well, without looking; one tactic everywhere; stops after winning | New situations for the same verb: terrain, combinations, a second goal that competes with the first. A design recommendation. More feedback won't help |
| **Noise.** The pattern can't be seen | Plays randomly; can't say why they lost; calls it random | Make causes visible, introduce one thing at a time, slow the first examples. Mostly polish |
| **Calm by design.** Repetition is the point | Plays for long, relaxed sessions; asks for more content, not more challenge | Leave the challenge alone. Smooth the friction and refine the sounds and motion |

Don't call a comfortable loop a defect because a theory says fun is learning. Critics of that theory point to the hundreds of hours people happily spend on play they mastered long ago, and a 2024 report of a talk has Koster calling his earlier view narrow.

**"Too hard" also has three kinds:** the problem is deep, the timing is tight, or there is too much on screen before anything was explained. Simplifying the rules only helps the first. Don't assume medium difficulty is best either: in studies of one online maths game, players usually stayed longer with easier versions, and medium won only when they had chosen it.

## 4. "Unfair" when nothing was hidden

Poor warning is one cause (`game-feel.md` §7). When the warnings are fine, check these:

- **What does a failure rule out?** After losing, the player should know one thing not to do next time. If a wrong guess costs a life and narrows nothing, the game invites guessing and punishes it. Show how close it was, which part was wrong, or the state that decided it. In a puzzle, allow more mistakes than there are plausible wrong answers.
- **How far back was the mistake?** If the cause was minutes before the loss, the player can't connect them. Fail sooner, or replay the moment.
- **Can a correct answer be refused?** Valid but unintended solutions feel arbitrary. Search generated puzzles for other solutions (`verification.md` §18).
- **Do the odds add up?** Chances multiply. Ten fights at 90% each are survived about 35% of the time, and at 80% each about 11%. Work out the chance of reaching the next checkpoint, not of winning one fight.
- **Is the dice bad luck or bad pacing?** Independent rolls give long droughts. Drawing from a shuffled bag gives the same average without them. It changes the odds from roll to roll, so recommend it.
- **Can the player be punished for an accident?** A dangerous action needs a clear sign beforehand.

## 5. Four questions for every action

For each verb, ask whether the feedback shows:

1. **What can I do?** Available, on cooldown, out of range.
2. **Did I do it?** The input was accepted, within about 100 ms.
3. **What changed?** The enemy's health, the door, the score, and who or what caused it.
4. **Did that help?** Better, worse or wasted.

Juice usually covers the second and forgets the fourth. Compare the effects for a good hit, a blocked hit and a wasted one. If they look and sound the same, the player can't learn from them. The answer must also be consistent: the same outcome gets the same kind of signal every time.

Choose the channel to suit the information. Direction, speed and force read best as motion or shape. Good and bad read best as sound and colour. Exact amounts need numbers, and history needs a log or a trace that stays on screen, such as the last shot's path.

**Find the cue that teaches the control.** For a sailing ship it is the wake, which shows turning, speed and drift. Polish that cue first and drive it from live values. A canned loop looks the same and teaches nothing. Scrolling specks or clouds do this job for flight.

## 6. How juice goes wrong

- **Big feedback, small problem, unclear rule.** This is how a slot machine holds people. If you are asked to make that louder, do the work and say what you see.
- **The loudest thing becomes the goal.** Players chase whatever gets the biggest response, whatever the rules say. Rank events by the size of their feedback (`verification.md` §10) and compare that with what the game wants players to care about.
- **Same press, same effect.** An effect that never varies with how the player acted goes stale fastest. Tie its size, pitch or direction to timing, speed or angle.
- **It wears off.** A first-minute vote favours the new effect. Ask again in a later session, or after the hundredth time.
- **It went where polish was easy.** Rank actions by how often the player meets them, and start at the top. A small roughness in movement or the camera is met thousands of times.

## 7. What polish can break

- **A toy that was fine without a goal.** Koster added a course, wind and a fail state to a flapping toy players called Zen, and its charm went. If playing with the controls is the appeal, don't add scoring or failure. Suggest them as a separate mode.
- **Controls that are hard on purpose.** Clumsy or indirect control can be the joke or the point. Ask before smoothing it.
- **A quirk players love.** An odd trick someone discovered may be the best thing in the game. Before fixing it, ask whether it hurts anyone.
- **The problem itself.** Interface friction should go. The game's own problem should stay and become easier to see. A painted racing line removes the lesson about cornering, so name the skill an assist takes away.
- **Rules tied to the picture.** If damage or cooldown follows the length of an animation, retiming the animation rebalances the game. Look for hits fired from animation-end callbacks. Keep the timing in the rules and fit the animation to it.
- **Basic actions made unreliable.** Never add chance to whether a move, turn or shot responds.
- **Helpful moves that fire uninvited.** Auto-grab, snap-to-cover and auto-aim annoy when they trigger by accident. Count the unwanted triggers in a playtest. If you can't get them rare, cut the move.
- **Trust in what things look like.** If one crate breaks, every crate that looks the same should break.

## 8. Sources

By Raph Koster unless noted:
[Notes on game feedback](https://www.raphkoster.com/2011/12/08/notes-on-game-feedback/) (hidden depth, channels) ·
[Fun vs features](https://www.raphkoster.com/2012/01/25/fun-vs-features/) (rules, inputs, feedback) ·
[Game design is simple, actually](https://www.raphkoster.com/2025/11/03/game-design-is-simple-actually/) (four questions) ·
[An atomic theory of fun game design](https://www.raphkoster.com/2012/01/24/an-atomic-theory-of-fun-game-design/) (same tactics) ·
[Narrative is not a game mechanic](https://www.raphkoster.com/2012/01/20/narrative-is-not-a-game-mechanic/) (strip test) ·
[Why NYT's Connections makes you feel bad](https://www.raphkoster.com/2023/09/02/why-nyts-connections-makes-you-feel-bad/) (what a failure rules out) ·
[(Dis)Assembling Experience](https://www.raphkoster.com/games/presentations/disassembling-games/) (the wake) ·
[Gritty Systems Design for Retention](https://www.raphkoster.com/games/presentations/gritty-systems-design-for-retention/) (odds, shuffled bags) ·
[On getting criticism](https://www.raphkoster.com/2013/10/14/on-getting-criticism/) (symptoms and cures) ·
[Movement and camera](https://www.playableworlds.com/movement-and-camera/) (polish by exposure, unwanted triggers).

Limits: [Revisiting Fun](https://www.raphkoster.com/games/presentations/revisiting-fun-20-years-of-a-theory-of-fun/) says large parts of the science behind *A Theory of Fun* hit a replication crisis, so use the tests and not the brain chemistry. See also [Brian Upton's critique](https://hamsterkingdom.blogspot.com/2008/01/critique-of-theory-of-fun-for-game.html) and [Lomas and others on difficulty](https://repository.tudelft.nl/record/uuid:c8957097-737e-4587-9ec8-c42984c48957).
