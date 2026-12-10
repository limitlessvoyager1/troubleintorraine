# Enemy elemental damage rules

Use these rules for enemy affinities across Trouble in Torraine.

| Response | Damage or healing |
| --- | --- |
| Neutral | 100% of the damage the attack would normally deal. |
| Weak | 150% damage from the corresponding element. |
| Resistant | 50% damage from the corresponding element. |
| Absorb | Convert the damage the hit would have dealt into HP, capped at the enemy's maximum HP. |

Normal Glade Moth is weak to Wind and Ice and resistant to Fire. Other elements deal normal damage. Lightning-only attacks are distinct from Wind. Absorb takes precedence if conflicting affinity flags are supplied. It causes no damage reaction.

The Moth implementation uses the canonical rules. Existing enemies and older move-specific affinity logic need a separate migration before the new rules are enforced against the whole roster.

Volt Beetle uses the species-specific values in its behavior spec. It takes 140% from Ice and 50% from Lightning. Wind is neutral, and combined Wind and Lightning attacks apply both values. Its shell multiplies incoming damage separately. Ice status effects last 20 extra frames and Lightning cannot electrocute it.

Volt Beetle shell reduction drops from 30% to 15% inside Antenna Lash range. Four sustained hits flip it over for 60 frames. Ice hits count twice toward the threshold, and the buildup clears after a gap longer than 48 frames.

Yellow Jackets take 140% from Ice and 100% from other elements. They fall while frozen and cannot be grabbed or lifted by Magnetic Manipulation.

Ringo Oni takes 140% Fire and Lightning damage and 70% Earth damage. Wind and other neutral elements use 100%. Its upright daze is the knockdown state and blocks incoming damage, including damage over time, until it stands steady again.
