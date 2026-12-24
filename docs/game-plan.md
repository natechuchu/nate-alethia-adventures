# The Adventures of Alethia and Nate: game plan

A single-player love story told through six short levels, played in a web browser. You play as Alethia, except in Levels 4 and 6, where you play as Nate.

Status: draft. Items marked **(proposed)** are suggestions that have not been confirmed yet.

## At a glance

| | |
|---|---|
| Art style | A, Storybook: 2D pixel art with warm colors and soft shading |
| Screen | 320×180 pixels, scaled up to fill the window |
| Length | 2 to 3 minutes per level, about 15 to 20 minutes in total with dialogue |
| Difficulty | Balanced: 3 hearts per level, and the level restarts when they run out |
| Controls | Arrow keys to move, Space for the action **(proposed)** |
| Built with | Phaser, a free 2D game framework |
| Dialogue | Written by you, in [dialogue.md](dialogue.md) |

## Characters

### Alethia (main character)
- American, with brown eyes and brown hair
- Round, coiled low bun at the nape of her neck, with the hair swept back past her ears
- Two loose strands framing her face, one on each side
- Round gold earrings
- From the side: a rounded profile with a small nose, and eyes closed in a smile
- Black V-neck T-shirt, dark navy jeans, light sneakers
- Played in Levels 1, 2, 3 and 5; passenger in Level 4

### Nate
- Asian, with black eyes and black hair in a middle part
- White T-shirt, light blue jeans, light sneakers
- Follows Alethia in Levels 1, 3 and 5. He copies her path a moment later, cannot be hurt or spotted, and never blocks her
- In Level 2, stands on top of the Freedom Tower, throwing text messages
- Played in Level 4, driving, and in Level 6, fighting Jerry

### Others
- **Campus cops** (Level 3 only): blue uniform, cap and flashlight
- **Jerry** (Level 6 boss): a giant red gummy bear, shiny and grumpy

## Rules shared by every level

- **Flow:** title screen → black screens → dialogue → level → dialogue → next level → ending.
- **Black screens:** tell the story between levels, one line at a time. Space shows the next line. There are none before Level 6, because Jerry appears right at the end of the climb.
- **Hearts:** each level starts with 3. After a hit, you flash and cannot be hurt for 1.5 seconds **(proposed)**.
- **Losing:** with no hearts left, the level restarts from the beginning. The black screens and opening dialogue are skipped on a retry **(proposed)**.
- **Saving:** the browser remembers the furthest level reached. For now every finished level is unlocked for testing (`ALL_UNLOCKED` in `src/progress.js`).
- **Menu:** the title screen lists the levels you can play. A Menu button in the top left corner of every level (or Esc) returns to it.
- **First few seconds:** each level opens with a safe moment that shows its controls.

- **Easter eggs:** pressing `*` in any level brings back one lost heart, up to 3. Pressing `!` in Level 6 swaps Nate's blaster for a rocket launcher, and back. A rocket does 10 times the damage and flies through any candy, but takes 1.5 seconds to reload.

All numbers below are starting points to adjust once we can play them.

## Level 1: Love Hoops

**Story:** Alethia and Nate meet for the first time and shoot hoops together.
**Setting:** a college gym, seen from the side, with the Liberty University logo on the court and a running track looping around the second floor.
**You play:** Alethia. Nate stands beside her and cheers.
**Status:** playable.

- **Goal:** make 10 baskets.
- **How it plays:** hold Space to fill a power bar, and release to shoot. More power sends the ball farther. The hoop keeps moving, so you have to time the release as well. A dotted arc shows where the ball will go while the bar fills.
- **Losing a heart:** 3 misses in a row cost one heart.

| Baskets | Hoop |
|---|---|
| 1 to 3 | Moves slowly up and down (warm-up) |
| 4 to 7 | Moves faster, and toward and away from you |
| 8 to 10 | Changes speed and direction |

## Level 2: Left On Read

**Story:** Nate keeps texting. Alethia is trying to ignore him.
**Setting:** the campus lawn on a sunny day, seen from the side, with the Freedom Tower in the middle. Nate stands on its roof.
**You play:** Alethia. Arrow keys (or A and D) run, and Space (or Up) jumps.
**Status:** playable.

- **Goal:** survive three waves of 40 seconds each, with a short break before each one.
- **Losing a heart:** being hit by a message. Hearts do not refill between waves.
- **Messages:**
  - **Text** (cream) is thrown in an arc.
  - **Heart** (blue) floats down, swaying from side to side.
  - **Typing** (green) stops in the air, then drops fast.
  - **Sliding** (orange) lands beside Alethia and slides along the ground, so she has to jump. Only one appears at a time.

| Wave | What Nate throws |
|---|---|
| 1 | Texts, slowly. Hearts join after 10 seconds, and typing bubbles after 22 |
| 2 | Texts, hearts and typing bubbles, faster. At least 6 sliding messages, starting after 4 seconds |
| 3 | Everything from the start, faster again, with at least 6 sliding messages |

## Level 3: Curfew Crisis

**Story:** they sneak back to the dorms after dark.
**Setting:** campus at night. They start at the front doors of the Jerry Falwell Library and head left to Alethia's dorm. The main sidewalk is gray stone, with red brick sidewalks branching off it.
**You play:** Alethia, moving in four directions with the arrow keys (or WASD). Nate follows behind.
**Status:** playable.

- **Goal:** reach the dorm entrance.
- **Clock:** each section has its own time limit, so you cannot wait in one place for long. Reaching a checkpoint starts a fresh clock. Running out of time costs a heart.
- **Hiding:** stand in a bush to be invisible, even in a flashlight beam. The edges of the screen darken while she is hidden. Walls, trees and benches block the light.
- **Cops:** walk fixed routes, so you can watch and learn them. Bumping into one counts as being caught, even from behind.
- **Getting spotted:** if the light touches Alethia, she is caught at once. It costs a heart and sends her to the last checkpoint.
- **Nate:** the light ignores him, and he hides when she does.

| Section | Time | What is new |
|---|---|---|
| Library lawn | 40 seconds | Two cops: one on the main sidewalk, one crossing it |
| Main quad (checkpoint) | 50 seconds | Three cops, closer together |
| Dorm path (checkpoint) | 50 seconds | Four cops, including one who turns around early |

The layout is in `src/level3_map.json`. After changing it, run `npm run assets` to redraw the campus.

## Level 4: Lola and Us

**Story:** Nate drives Alethia safely back to her dorm.
**Setting:** a tree-lined country road at dusk, seen from behind a white sedan. The road winds through hills, then becomes a town street with stores, restaurants and apartments. It ends at Alethia's dorm, the same building as in Level 3.
**You play:** Nate. Alethia sits beside him.
**Status:** playable. A full drive takes about 2 minutes.

- **Goal:** get home safely. A bar shows the distance left.
- **How it plays:** similar to Subway Surfers. The car drives itself, and the left and right arrows (or A and D) switch between three lanes.
- **Obstacles:** spike strips, traffic cones and road barriers, placed differently every time.
- **Losing a heart:** hitting an obstacle. Losing all three restarts the drive.
- **Fairness rule:** at least one lane is always clear, and it is never more than one lane change from the last clear one.

| Stretch | What changes |
|---|---|
| Country road | One obstacle at a time |
| Winding hills | Often two lanes blocked at once, and a faster car |
| Town | Quick lane changes in a row, with short rests |
| Campus | No obstacles. The dorm comes into view and the car pulls over at the entrance |

There are no cops, chases or hiding in this level.

## Level 5: Tip-Top Sharptop

**Story:** a hike up the mountain, with a surprise at the top.
**Setting:** Sharptop at sunrise, seen from the side.
**You play:** Alethia. Nate climbs behind her.
**Status:** playable. The climb takes about 1 to 2 minutes.

- **Goal:** reach the summit. A bar shows how far is left.
- **Controls:** arrow keys to run, Space or Up to jump. Holding the button jumps higher.
- **Losing a heart:** being hit by a boulder, or falling off the bottom of the screen. After a fall, you return to the last mossy ledge you stood on.
- **Losing all three:** the climb restarts from the bottom.

| Rock | What it does |
|---|---|
| Mossy | Holds still |
| Blue-gray | Floats, sliding from side to side or up and down, and carries you along |
| Cracked orange | Shakes, then falls after 1 second. It comes back later |

| Stretch | What changes |
|---|---|
| Foothills | Mossy ledges, then the first sliding rock |
| Sliding rocks | Several sliding rocks in a row |
| Falling boulders | A "!" shows where each boulder will fall, one second ahead. Cracked rocks appear |
| Near the summit | Sliding rocks and boulders together |

**At the summit:** Jerry the gummy bear interrupts. After a short dialogue, he traps Alethia in a bubblegum bubble, the sky turns dark, and Level 6 begins right away. Choosing Level 6 on the title screen starts here, so this scene is never skipped.

## Level 6: Jerry's Revenge

**Story:** Nate fights a giant gummy bear to free Alethia.
**Setting:** the bare rock summit above the clouds, with no way back down.
**You play:** Nate, with a blaster.
**Status:** playable. A fight takes about 90 seconds.

- **Goal:** empty Jerry's health bar.
- **Controls:** left and right arrows to move, Up to jump, Space to fire. Holding Space keeps firing.
- **How it plays:** in turns, similar to Undertale. Jerry says the taunt for his next attack, throws one kind of candy for 7 seconds, then gets tired. Shots do double damage while he is tired.
- **Blocking:** one shot breaks a gumdrop or jelly bean, and three break a gumball. Peppermints and jawbreakers never break.
- **Hearts:** you start with 3. Losing them all restarts the fight, not the climb in Level 5.

| Jerry's health | His attacks |
|---|---|
| Full | Lobbed gumdrops; bouncing gumballs |
| Two thirds | Peppermints, rolling low or flying overhead; jelly bean rain |
| One third | Giant bouncing jawbreakers; gumdrops and peppermints together |

**Ending:** Jerry is defeated, the sky clears, the bubble pops, and Alethia runs up to Nate and gives him a peck. Then she steps back, and they talk a few steps apart.

## Build order

Each step ends with something you can play.

1. **Foundation and Level 1:** title screen, movement, hearts, dialogue boxes with placeholder text
2. **Level 2:** falling objects and dodging, which the boss fight uses again
3. **Level 4:** the three-lane road
4. **Level 3:** cops, flashlights and hiding
5. **Level 5:** the climb
6. **Level 6:** the boss
7. **Finish:** music, sound effects and difficulty tuning

## Still to decide

1. **Phones:** the plan assumes a computer with a keyboard. Touch controls would need to be designed in from the start.
2. **Music and sound:** what mood, and are there any songs you have the rights to use?
