# Session09 — AS10 analytical balance register (not gameplay tuning)

Pinned catalog blob 10c4007e7b018187c4ad87457ef390fcbf44feb5; source values unchanged. All examples are normalized arithmetic under explicitly stated assumptions, not measured combat, loot, or economy outcomes. No modifier execution, caps, cost, tier, frequency, occurrence or persistence policy approved. The following eight cohorts are from MASTER_ROADMAP AS10.

## Juggernaut — guardian + vital

Health 100 → 115; damage 100 → 90; continuous effective-health index 127.777778 (no rounding, no shield).

Required owner qualification: Check max-HP transitions without free healing, damage mitigation order, guard/armor/absorption caps and survival encounters.

## Treasure hunter — gambler + fortune

Hypothetical eligible rare weight 1 vs ordinary weight 99 → normalized rare probability 1.098901%; incoming damage 100 → 120; 10% extra-currency chance target, amount/eligibility unresolved.

Required owner qualification: Do not equate weight to percentage points; no second loot settlement, duplicate currency or recursive reward rolls. Actual tables and owner economics required.

## Blood knight — bloodbound + berserker

If below threshold 30% and damage 100 eligible, damage → 120; if leech uses that dealt damage, raw leech 3.6; other healing 100 → 80.

Required owner qualification: Leech only from owner-confirmed effective eligible damage, exclude self/proc/overkill/duplicate/immune damage, cap to missing health; threshold timing and penalty interaction unresolved.

## Archmage — arcanist + mystic

Eligible damage 100 → 110; mana cost 100 → 90; continuous damage-per-mana index 122.222222.

Required owner qualification: Nonzero cost floors, integer rounding, cooldown, actual resource debit, no recursion or free casts.

## Master craftsman — prospector + artificer

10% additional ore chance target; personal eligible resonance cost 100 → 90. Under one extra unit per eligible event assumption, 100 single-unit events yield expected 110.00000000000001 units.

Required owner qualification: Do not discount shared machinery or activation by default. No mined-output recycling, recursive bonuses, invalid reservations or rounding-to-zero cost.

## Silent hunter — shadow + assassin

Detection range 100 → 85; illustrative critical probability 10% → 18% (percentage-point increase, before cap).

Required owner qualification: Actual perception and crit eligibility, range floors and chance caps; no immunity from stealth or automatic crits.

## Explorer — wanderer + enduring

Speed 100 → 110; stamina consumption 100 → 85; if stamina cost is per unit time, distance-per-stamina index 129.411765.

Required owner qualification: Distance-per-stamina expression not valid for distance-based costs. Verify swimming, climbing, sprinting, stamina floor, physics and creative exclusions.

## Skilling specialist — scholar + harvester

Eligible XP 100 → 105; 10% extra-unit chance target; if 100 single-unit eligible actions each award one extra unit at most, expected 110 units.

Required owner qualification: Do not grant extra XP merely because extra item proc occurs. Canonical XP and gathering receipt, capacity, duplicate claim and recursion safeguards.

## Full pair key audit
190 distinct unordered pairs inspected. Direct shared effect key collisions: [{"pair":"guardian + gambler","shared":["incomingDamage"]}]. Different keys may still compose within the same canonical metric. Phoenix outOfCombatRegen remains null. No final caps or ordering selected. Guardian/Gambler incomingDamage composition needs specific owner and creator choice (additive vs multiplicative and cap ordering). All eight decisions in SESSION08_CREATOR_DECISIONS remain open.
