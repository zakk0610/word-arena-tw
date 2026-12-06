---
name: word-arena-cyber-style
description: 'Word Arena TW Style 2 (Neon Cyber-Manga) art bible v2.0: 2D ink/cel-shading, 60-30-10 & 4-Zone value-delta laws, cross-roster glow/accessory exclusivity, 7-axis roster matrix, 4-stage QA gates, and WebP sprite pipeline. Use whenever generating, editing, or reviewing Style 2 art in word-arena-tw.'
---
# Word Arena TW — Style 2 (Neon Cyber-Manga) Art Bible & Production Skill (v2.0)

Follow this specification strictly whenever generating, editing, or reviewing characters, weapons, cut-ins, or battle stages for **《言靈決鬥場 WORD ARENA》Style 2（霓虹賽博漫畫）**.

---

## 1. Mandatory Cross-Roster Consistency & Readability Iron Laws (`全陣容一致性與可讀性鐵律`)

Every character in Style 2 must look drawn by the **exact same lead manga artist**, at the **exact same body scale**, and remain **100% readable in grayscale at 25% thumbnail size** on ALL 4 dark battle stages (`Stage A/B/C/D v2`, background luminance `L* = 5%–25%`).

### Law 1 — Equal 2D Comic-Inked Weapon Aura & Body-First Readability (`武器霸氣同步＋本體優先原則`)
- **ALL heroes (`01`–`06` + `Ω`)** MUST carry a dynamic elemental weapon/arm aura at **equal visual intensity** on their standing and combat sprites — NEVER leave half the cast "dry/static" while others blaze with energy.
- **Body-First Readability (Riot Clarity Law)**: Even if you mentally hide the weapon & glowing aura, the character's **naked outfit silhouette and internal color blocks MUST ALREADY read cleanly** on dark stages! NEVER rely on bright weapons or giant white shields to rescue a dark-blob torso/legs.
- **Rendering Grammar**: ALL weapon auras MUST be **crisp, solid 2D cel-shaded shapes with bold `#05070C` comic black ink outlines** — strictly **ZERO blurry airbrush haze or translucent Photoshop fog** so every sprite chroma-keys losslessly.

### Law 2 — Exclusive Elemental Glow Hue Wheel (`專屬光效零撞色輪盤`)
- Each hero family owns **ONE exclusive elemental glow hue** (STRICTLY ZERO cross-contamination, e.g., ZERO cyan goggles/sparks on `03 VOLT`!):
  - `01 熾 BLAZE`: **Blazing Crimson-Orange Fire**
  - `02 霜 FROST`: **Exclusive Ice-Cyan & Frost-White** (ONLY hero with ice-cyan energy!)
  - `03 霆 VOLT`: **Pure High-Voltage Electric-Yellow & White (`#FFF04D`)** (ZERO cyan!)
  - `04 翠 SYLVIA`: **Emerald-Green & Mint-Gold Gale Wind**
  - `05 鎧 TITAN`: **Molten-Amber & Solar-Orange Kinetic Shockwave**
  - `06 星 NOVA`: **Starlight-Violet / Electric-Magenta & Star-Gold (`#A855F7` / `#FDE047`)** (ZERO cyan!)
  - `Ω 機神` (Hidden SSR, Locked A+): **Achromatic Apex — White-Core Pitch-Black Void Ink Flames with Hairline Holographic Rainbow Prism Glints** (exclusive monochrome-holographic secret-boss tier; ZERO pastel pink/purple overlap with `06`!).

### Law 3 — Same-Hero M/F Species, Value & Palette Cohesion (`同角色男女種族、明度與配色統一`)
- Male and Female variants of the same hero MUST share the **exact same species** (BOTH `06 NOVA M` and `06 NOVA F` are true anthropomorphic furry rabbit-kin beastfolk), plus matching **upper/lower luminance tier** (NEVER bright-skirt Female paired with dark-blob-pants Male!), armor/footwear palette, and accessory slot.

### Law 4 — AAA Cyberpunk 60-30-10 & 4-Zone Adjacent Value-Delta Law (`賽博非全黑！四區相鄰明度斷裂鐵律`)
Derived from Valve (*Dota 2 Character Art Guide*), Riot (*VALORANT* / *2XKO* Clarity), Arc System Works (*Guilty Gear Strive*), *Cyberpunk: Edgerunners*, and *Zenless Zone Zero*:
- **Debunking the "All-Black Cyberpunk" Myth**: Because cyber battle stages are ALREADY dark (`L* = 5%–25%`), AAA cyber-anime characters do NOT wear dark-on-dark monochrome! They use **High-Key Cyber-Streetwear Neutrals** (`Bone White`, `Pearl White`, `Concrete Gray`, `Titanium Silver`, `Warm Sand / Khaki`, `Washed Ash-Denim`, `Pale Sage`) paired with **bold color-blocks (30%)** and **tactical dark accents (20%–30% MAX)** — NEVER dark-charcoal-on-dark-charcoal!
- **60-30-10 Anti-Monochrome-Mush Rule**: Split every hero into **60% Neutral Base (MUST include high/mid-key streetwear neutrals, NOT all black!) + 30% Signature Hero Color Block + 10% Focal Accent & Elemental Glow**. NEVER dye >3 adjacent body zones (hat / coat / pants / boots / aura) in the same hue & value.
- **4-Zone Adjacent Value-Delta Minimum (`ΔV` Hard Gate, Rec.709 `0–100%`)**:
  - **Zone 1 (Hair/Head) ↔ Zone 2A (Collar/Shoulders/Cape)**: `|ΔV| ≥ 25%` (e.g., jet-black hair MUST sit against a bright ceramic-white/silver/sand collar or armor trim — NEVER black hair touching black collar/cape!).
  - **Zone 2B (Outer Jacket/Armor) ↔ Zone 2A (Inner Shirt)**: `|ΔV| ≥ 30%` (and inner/contrast zones must be LARGE graphic blocks, not a tiny 5% sliver!).
  - **Zone 2 (Upper Body / Coat) ↔ Zone 3 (Bottomwear / Pants / Skirt)**: `|ΔV| ≥ 20%` (strictly choose **Bright Top × Mid/Dark Bottom** OR **Dark/Mid Top × Light/Mid-High Bottom** — **NEVER dark coat + dark pants!** NEVER leave Bottomwear color unspecified!).
  - **Zone 3 (Bottomwear) ↔ Zone 4 (Footwear / Greaves)**: `|ΔV| ≥ 20%` OR separated by a bright metallic cuff/strap (`V ≥ 70%`) so boots never melt into dark floors.

### Law 4B — Base Albedo Floor, Dark-Pixel Cap & 2D Cel Rim-Light (`禁純黑布料・死暗上限・漫畫硬邊輪廓光`)
Prevent the **"Black Ink (`#05070C`) + Dark Fabric (`#111–#222`) + Dark Stage"** Triple Value Collapse:
- **Base Albedo Floor**: `#05070C` (`V ≈ 2%`) is reserved STRICTLY for comic ink outlines & deepest crevice shadows. Any "black/dark" cloth or armor lit base MUST stay at **`V ≥ 26%` (`#3A414E`+ cool slate / blue-gray / warm iron-gray)** so `#05070C` interior seam lines and cel-shading stay 100% readable at `450×600` battle size!
- **Dark-Pixel Budget Cap (Automated Telemetry Gate)**: Inside the character's opaque foreground silhouette, dead-dark pixels (`V < 18%`) MUST be **`≤ 30%` overall** (and **`≤ 35%` in the lower half**), while mid-high/high-key anchor pixels (`V ≥ 50%`) MUST cover **`≥ 35%`** of the body!
- **Mandatory 2D Hard-Edge Cel Rim-Light**: Wherever dark hair, dark capes, dark trousers, or black void flames meet the outer silhouette, paint crisp **`2–4px` hard-edged 2D cel rim-highlights** (cool silver-white or hero accent hue, ZERO blurry glow) to slice the silhouette cleanly off `Stage A (4.3%)` and `Stage D v2 (5.2%)`.

### Law 5 — AAA "One-Slot, One-Owner" Accessory Law & Areas of Rest (`一槽一主・90/10 留白・戰鬥合理性`)
- **Zero-Duplicate Accessory Slot Law**: Across the 6 humanoid families, the 6 body accessory slots are **strictly exclusive — ONE hero family per slot**:
  - `01 BLAZE` = Chest silver dog-tags & single hip chain ONLY
  - `02 FROST` = Right-shoulder gold/ice medal & gold aiguillette ONLY
  - `03 VOLT` = Glowing yellow cyber-circuit neck tattoo ONLY
  - `04 SYLVIA` = Pure natural elf ear jewelry (+ leaf hairpin F) ONLY
  - `05 TITAN` = Symmetrical heavy brass shoulder cloak clasps (+ braid cuffs F) ONLY
  - `06 NOVA` = Tilted mini cosmic top-hat (F) & single hanging waist star tassel ONLY
- **Valve 90/10 & `≥5px` Noise Gate + Riot Combat-Logic Gate**: NO monocles/glasses in battle, NO glove rings, NO bow-snagging wrist beads, NO waist feathers on rangers, NO floppy hip keychains on speedsters, NO duplicate necklaces.

### Law 6 — Heroic 3/4-Front Stance, Ink Grammar, Beast Anatomy & Zero Third-Party IP
- **Standing Pose**: Feet shoulder-width apart, upright ~85–90% of 3:4 frame, torso 3/4 right unobstructed, weapon poised cleanly.
- **Line & Shade**: Bold `#05070C` comic outer contours, crisp interior seams, subtle manga hatching, 2-to-3-step cel-shading (with `V ≥ 26%` base floor on dark fabrics!), unified pale cyber-manga skin (`#F2EAE5`).
- **Beast Anatomy Rule**: `Ω 機神` uses imposing bipedal **Titanium Mecha-Kaiju Dragon Z** anatomy (sleek angular gunmetal kaiju dragon head with twin swept horns + high-key pearl-titanium white armor with crimson trim + twin 6-cell shoulder missile pods + gold `Z` right-shoulder crest + glowing chest reactor + twin-barrel forearm cannons + massive segmented armored tail + jagged white-core pitch-black void-ink dorsal fins — 100% original silhouette, ZERO commercial Gundam/IP motifs).
- **100% Original IP**: NEVER pass third-party commercial game/anime art into `generate_image`'s `ImagePaths`. ZERO sneaker brand logos ("AIR"/swooshes). ZERO text/katakana/letters inside 16:9 Cut-Ins.

---

## 2. 7-Axis Zero-Duplicate Roster & 4-Zone Value Matrix (`全陣容 7 維零重複＋4 區明度配色總表`)

Every hero specifies an **exclusive high-key cyber-streetwear neutral** AND explicit **Top vs Inner vs Bottom vs Footwear** value separation (`H` ≥65% / `M` 40–64% / `MD` 26–39% / `D` <26%):

| # | Hero | Hair / Fur (Z1) | Exclusive Streetwear Neutral | Upper / Inner / Outer (Z2) | Bottomwear (Z3 — NEVER Unspecified!) | Footwear (Z4) | Exclusive Accessory Slot | Weapon + Synced 2D Manga Aura |
|---|---|---|---|---|---|---|---|---|
| **01** | `熾 BLAZE` | Vivid Crimson-Red (`M`) | **Concrete Gray / Washed Ash-Denim** | **Ivory-White (`H`)** inner tee + **Crimson-Red / Concrete-Gray color-block** bomber (or Slate-Charcoal `#363C48` torso + Crimson/Ivory sleeves — NEVER all-black!) | **Light Concrete-Gray (`M-H`, `#8E96A4`) or Washed Ash-Denim (`M`, `#6E7885`)** baggy cargo pants (breaks dark-on-dark!) | Red / White / Black chunky high-top basketball sneakers (logo-free) | Chest silver dog-tags + single hip silver chain ONLY | Compact Titanium Flame Mecha-Arm + **Crimson-Orange Comic Flame Tongues** |
| **02** | `霜 FROST` | Cobalt-Blue (`M`) | **Pearl-Silk White** | **Pearl-White (`H`, `#EFF3F8`)** knight trench coat + **Ice-Silver / Light Steel-Blue (`M`)** inner tunic + bright silver-gold waist belt | **Steel-Blue / Slate (`MD`, `#3A4866`)** slim knight breeches (distinct from inner tunic!) | **White-Silver (`H`)** armored knight greaves | Right-shoulder gold/ice medal + gold epaulette chain ONLY (ZERO monocle!) | Shield-Lance + **Exclusive Ice-Cyan Cryo-Wind Ribbons & Crystal Shards** |
| **03** | `霆 VOLT` | Snow-White (`H`) | **Titanium Silver-Gray** | **Electric-Yellow (`H`, `#FFE438`)** cropped jacket + **Light Titanium-Gray (`M-H`, `#B8C2CE`)** inner tech-top (breaks black torso-shorts fusion!) + amber/smoked goggles (ZERO cyan lens!) | **Medium Slate-Gray (`MD-M`, `#454E5E`)** tactical shorts | **Brushed Titanium-Silver (`H`)** & Carbon rotary-gear mechanical sprint legs + Yellow/Black split-toe feet | Glowing electric-yellow cyber-circuit neck tattoo ONLY | Dual Plasma Katanas + **Pure High-Voltage Yellow-White Lightning Arcs** (ZERO cyan!) |
| **04** | `翠 SYLVIA` | Champagne-Gold (`H`) | **Bone-White & Warm Sand Khaki** | **Pearl/Bone-White (`H`, `#EAE7DF`)** inner ranger tunic & bright shoulder capelet (≥40% area) + **Bright Emerald-Teal (`M`, `#1FA87A`, V≥48%)** ranger coat — NEVER dark pine-black! | **Warm Sand / Light Khaki (`M-H`, `#A89C84`)** tactical ranger trousers (crisp contrast against emerald coat & walnut boots!) | **Warm Caramel-Walnut (`M-MD`, `#6E452C`)** leather gold-buckle ranger boots + ivory cuff trim | Pure horizontal elf ear gold/emerald jewelry (+ leaf hairpin F) ONLY | Compound Laser Bow + **Emerald-Gold Gale-Wind Ribbons & Wind-Leaf Blades** |
| **05** | `鎧 TITAN` | Jet-Black (`D`, with crisp cool-silver cel highlights!) | **Matte Ceramic Bone-White** | **Ceramic Bone-White (`H`, `#E2E4E8`)** high collar ring & upper shoulder plates (isolates jet-black hair from cape!) + **Safety Terracotta-Orange (`M`, `#E86824`)** chest armor + **Medium Warm-Slate (`M`, `#5A6270`)** cape | **Warm Stone-Gray (`M`, `#787B82`)** armored trousers / pleated valkyrie skirt + orange/white knee guards | Gunmetal & Terracotta-Orange wide square-toe heavy mech boots with silver trim | Symmetrical heavy brass shoulder cloak clasps (+ orange-brass braid cuffs F) ONLY | Ceramic Pearl-Ivory & Obsidian Fortress Shield + **Molten-Amber Kinetic Shockwave Aura** |
| **06** | `星 NOVA` | Snow-White & Pale-Lilac Rabbit Fur (`H`) | **Ivory-White & Star-Champagne Gold** | **Pearl-White (`H`)** cyber-haori (M) / cropped tailcoat (F) + **Star-Gold (`H`)** wide obi sash (M) / midnight-indigo starry bodice (F) | **M: Mid-Lavender Indigo (`M`, `#5E62A8`, V≥45%)** cyber-hakama with gold constellations (ZERO black mud!); **F: Starry Violet-Magenta (`M`)** pleated skirt + **Ivory/Silver-Gray (`H`)** over-knee socks (breaks purple-on-purple!) | Cosmic-Purple & Star-Gold platform arcane boots with bright gold orbital rings | Tilted mini cosmic top-hat (F, bright gold band) + single hanging waist star tassel ONLY | Orbital Gyro-Scepter & Floating Cube + **Starlight-Violet/Gold (M) or Magenta-Violet/Gold (F) Astral Orbits** |
| **Ω** | `機神` (Hidden SSR, Locked A+) | **Gunmetal-Slate Dragon Crest & Twin Horns (`M`)** | **Titanium Pearl-White & Crimson Trim** | **Bipedal Titanium Mecha-Kaiju Z (`H`, `#E6ECF4–#FFFFFF`)** + **Gunmetal-Slate Inner Frame (`MD`, `#3A414E`)** + crimson panel trim + gold `Z` right-shoulder crest + twin 6-cell shoulder missile pods + glowing circular chest reactor | Heavy armored kaiju thighs & segmented armored curving tail with jagged dorsal fins | 3-Taloned heavy titanium-white kaiju feet | Twin shoulder 6-cell missile pods + gold `Z` crest | **Twin-Barrel Forearm Rail-Cannons + White-Core Pitch-Black Void Ink Dorsal Flames with Holographic Prism Glints** + **16:9 Full-Burst Salvo (龍吐息＋雙肩飛彈＋雙管砲齊射)** |

---

## 3. Standing-First Sign-Off & 4 Mandatory QA Gates (`四道量化驗收閘門`)
NEVER generate `DMG / KO / Cut-In` sprites until ALL standing poses pass **ALL 4 Gates**:
1. **Gate 1 — Grayscale & 25% Squint-Test Gate**: Desaturate the full lineup to pure Rec.709 grayscale (`L*`) and inspect at 25% scale. Hair↔Collar, Coat↔Inner, Top↔Pants, and Pants↔Boots MUST separate cleanly with zero dark-blob merging.
2. **Gate 2 — Automated Value Telemetry Gate**: Measure foreground pixel luminance inside alpha mask: dead-dark (`V < 18%`) **`≤ 30%`** overall (lower half `≤ 35%`), adjacent `|ΔV| ≥ 20%`, and zero enclosed green/magenta chroma-key pockets inside weapons/limbs.
3. **Gate 3 — All 4 Live Stages QA Gate**: Composite on ALL 4 live stages (`Stage A Crimson 4.3%`, `Stage B Rooftop`, `Stage C Colosseum`, `Stage D v2 Midnight 5.2%`) — NEVER rely only on Stage B!
4. **Gate 4 — Canon-Sync & Single-Anchor 4-State Continuity**: Whenever a hero's locked Standing concept changes, immediately sync this Skill BEFORE producing `<id>_dmg_m/f.webp` (`450×600`), `<id>_ko_m/f.webp` (`540×420`), and `<id>_cutin/_f.webp` (`960×540`, **ZERO text/katakana/numbers**!). Chroma-key with `#FF00FF` for emerald heroes (`04 SYLVIA`) and `#00FF00` for all others via pure Pillow BFS flood-fill + 2px border despill.
