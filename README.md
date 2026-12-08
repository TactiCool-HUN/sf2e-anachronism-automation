# Origins
As I started running an ME: Andromeda inspired Starfinder 2e campaign I found some things are missing that I could easily automate, so I made a little collection for it.

# What does it do?
**Mystic**
- Mystic automatically recharges the proper amount of vitality network points in encounter mode at the start of their turn.
- Adds a macro for the Transfer Vitality action.

**Operative**
- Optional reminder for the Kill Steal feat.

**Envoy: Get 'Em!**
- A macro that automatically applies the effect of Get 'Em! to all allied token on the scene.
- - Dedication is handled correctly.
- - Initial strike is now automatic, no longer needed to click a button to activate/deactivate it!

**Environmental Protection**
- Players can toggle their environmental protection on/off using a macro, there is also a macro to reset the duration.
  - Protection is tracked by the armor, feel free to swap them around and such, as long as it's the same 
- Automatically detect Exposed armors
  - Including the rule that all Pathfinder armor are Exposed (technically all non-starfinder armor is marked as Exposed, this can be turned off).
  - Also detects if an armor has a subitem that includes "environmental protection" in its name.
- Optional rule to make environmental protection actually fully airtight (just adds immunity to olfactory tbh, but this is how I run it so the option is there).

**Force Field**
- Makes the "Effect: Force Field" effect act like temporary hit points on top of temporary hit points, using the effect's badge value.
- - This correctly filters by damage type (as Force Field only blocks physical and energy damage)
- Automatically regenerates the Force Field's hit points at the start of your turn.
- - Requires you to apply "Effect: Force Field" from the item, basically it checks what the starting value of it is when applied.
- Reminds you that it might negate critical hits you take.
**Knight of Golarion: Iomedae's Shield**
- A macro for the Iomedae's Shield feat. Select your token, target up to 5 allies, and run:
  `game.modules.get("sf2e-anachronism-automation").macros.iomedaesShield();`
- Gives you and your targets a force field (14 HP, 26 at level 10, 37 at level 16) for 1 minute, plus 1 hour of immunity.
- The shield regenerates on the creator's turn (2, 5 or 7 HP) and does not trigger the critical hit reminder.

**Battery Recharge**
- An inventory button that allows you to recharge all batteries in your inventory with a single click!

# In the Works

Nothing, I no longer have an active SF2e campaign and thus don't look much at here, but still try to fix bugs.

# Settings
Explanation is in this [subfile](Settings.md).

# Contribution
If you have suggestions for settings or features please let me know by opening an issue with the suggestion tag!

## Contributors

[mechamaya](https://github.com/mechamaya) has made a wonderful little update for me while I was busy with university, lots of thanks to her too!
[Michael_B](https://github.com/Michael-B-23) contributed the Iomedae's Shield feat automation.

# You can support me on Ko-Fi!
Not at all required, but I'm always happy to have a bit more spending money, uni life is though. >.<

https://ko-fi.com/tacticool

# Install
The module can be found on Foundry's built-in module search, or installed directly through this manifest URL: https://github.com/TactiCool-HUN/sf2e-anachronism-automation/releases/latest/download/module.json
