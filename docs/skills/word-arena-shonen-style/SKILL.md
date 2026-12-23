---
name: word-arena-shonen-style
description: 'Word Arena TW Style 1 (Sunlit Budokai Chibi Shonen) complete art bible v1.1: 2.75-head-tall Cute-Cool SD chibi proportions for K–G2, strict head-size parity & Male/Female facial-expression differentiation law, bright-stage high-contrast ink/albedo law, 100% original IP anti-Gundam/anti-clone rules, 7-hero exclusive elemental hue wheel & zero-duplicate roster matrix, 5-stage QA gates, and 4-state WebP production pipeline.'
---
# Word Arena TW — Style 1 (Sunlit Budokai Chibi Shonen) Art Bible & Production Skill (v1.1)

Follow this specification strictly whenever generating, editing, or reviewing characters, weapons, cut-ins, or battle stages for **《言靈決鬥場 WORD ARENA》Style 1（熱血王道・Q版日間武道會）**, targeting **Kindergarten to Grade 1–2 (ages 5–8)** and bright classroom projectors.

---

## 1. Mandatory Cross-Roster Consistency & Readability Iron Laws (`Q版熱血全陣容鐵律`)

Every character in Style 1 must look drawn by the **exact same lead chibi anime artist**, share the **exact same head size & 2.75-head-tall SD proportion**, and pop razor-sharp against ALL 4 bright sunlit stages (`stage_pvp_budokai`, `stage_easy_meadow`, `stage_normal_sanctuary`, `stage_hard_volcano`, luminance `L* = 60%–92%`).

### Law 1 — Strict 2.75-Head-Tall "Cute-Cool" Chibi Proportion & Head-Size Parity (`2.75頭身萌帥＋等頭圍鐵律`)
- **Target Aesthetic**: **"Cute-Cool" (身形 Q 萌 × 眼神與武器超帥)** — inspired by *Brawl Stars*, *MapleStory*, and classic sunlit adventure anime. NEVER "baby-show / 幼幼台" pastel bean-eyes, and NEVER 7-head realistic tall proportions (reserved for Style 2 Cyber).
- **Locked Proportion**: **2.75 heads tall** (head height ≈ `33%–36%` of total barefoot-to-crown body height). Big expressive eyes, chunky oversized gauntlets/weapons, sturdy wide sneakers/boots.
- **Anti-Weapon-Shrink Rule (CRITICAL!)**: Weapons MUST stay compact/angled within the character's vertical height envelope (never towering >20% above the crown or extending far below the feet). During WebP normalization, **scale all 12 humanoid heroes by body height (sole of feet → crown of head)** — NEVER blindly by weapon bounding box — so **every hero's head diameter and eye line align within `±5%`** on the lineup strip!

### Law 1B — Chibi Male vs. Female Facial, Expression & Silhouette Grammar (`男女神情五官與體態黃金鐵律`)
**NEVER create a female chibi by pasting a wig onto a male face/body!** Lock the exact same **2.75-head-tall head size & total height**, while enforcing strict gender differentiation on face, eyebrows, eyelashes, mouth, blush, and stance:

| Dimension | Shonen Boy (`男角`) | Cute-Cool Girl (`女角`) | Strictly Forbidden on Girls (`女角禁區`) |
|---|---|---|---|
| **Eyebrows** | Thick bold brows pressed close to upper eye, 20°–30° downward slant | **Thin graceful arched brows** (~40–50% of boy thickness) with clear space above eyes; determined type tilts gently 8°–12° ONLY | NO thick low heavy brows, NO angry brow furrow |
| **Eyes & Lashes** | Slightly rectangular/sharp eyes, thick straight upper lid, no outer lashes | **15%–20% taller big round/almond eyes**, curved thick upper liner + **2–3 crisp upturned outer eyelash flicks**, **dual glossy highlights** (upper main catchlight + lower sparkle dot) + luminous gradient iris | NO narrow boyish eyes, NO missing eyelashes, NO single flat dot highlight |
| **Nose & Blush** | Tiny triangular nose shadow; minimal/no blush | **Minimal tiny dot/tick nose (NO heavy shadow block)** + **soft peach-pink cheek blush** + fairer luminous skin tone | NO triangular dark nose shadow, NO muddy warm-dark male skin tone |
| **Mouth & Jaw** | Side-smirk or bold wide grin; slightly broader square-round jaw | **Symmetrical bright confident smile**, cheerful open `'D'` smile, or gentle spirited smile; softer gently-tapered oval-rounded chin | **STRICTLY NO boyish one-sided smirk**, NO heavy lower-lip shadow |
| **Body & Stance** | Broader shoulders (~65% head width), muscular arms, wide sturdy horse-stance | **Narrower shoulders (~50–55% head width)**, ~15% slimmer limbs & petite hands, clear cinched waist / flared skirt or puff sleeves, **agile poised combat step** (weight slightly on one hip, legs closer together); weapon held cleanly to the side/back so shaft **NEVER cuts across chest or waist** | NO wide-legged macho horse-stance, NO muscular male arms, NO weapon shaft blocking waist silhouette |

- **Anti-Clone-Face Rule for 6 Female Heroes**: Rotate across **3 distinct female expression archetypes** (all keeping thin brows + lashes + dual highlights + dot nose + blush):
  1. **元氣開朗型 (Energetic Cheerful — e.g., Blaze F / Volt F)**: Big round sparkling eyes + cheerful open `'D'` smile + upbeat arched brows.
  2. **英氣凜然型 (Noble Spirited — e.g., Frost F / Titan F)**: Tall almond slightly-upturned eyes + warm symmetrical confident closed smile + slender determined brows with clean spacing.
  3. **靈動俏皮型 (Playful Graceful — e.g., Sylvia F / Nova F)**: Bright curved/almond eyes + playful gentle `'w'` / soft smile + rounder cute cheeks.

### Law 2 — Bright-Stage High-Contrast Ink & Anchor Law (`亮背景粗墨線＋深色錨點鐵律`)
The exact inverse of Style 2's dark-stage law:
- **Bold `#1C1917` Comic Ink Outlines (`4–5px` outer contour)** on EVERY body part AND every 2D cel-shaded elemental weapon aura (STRICTLY ZERO blurry airbrush haze or translucent Photoshop fog so chroma-key is 100% lossless).
- **No Background Color Blending**: Because Style 1 stages include bright blue skies (`PvP`) AND orange-gold volcanic skies (`Hard Boss`):
  - Blue heroes (`02 Frost`) MUST include **~35% crisp snow-white / silver-white** (fur-trimmed collar, white puffed sleeves, white pleated under-skirt) so they pop cleanly off the blue sky!
  - Gold/warm heroes (`Ω Solar-Lion Mecha`) MUST use **crisp pearl-platinum white & deep royal-navy** as main armor plates, reserving gold strictly for the lion-mane crest and focal accents so they pop cleanly off the orange-gold volcano sky!
  - Every hero MUST keep dark grounding anchors (navy/charcoal pants, inner shorts, dark joints, or boot soles) + bold `#1C1917` outlines.

### Law 3 — 100% Original IP & Strict Anti-Gundam / Anti-Clone Law (`100% 原創・禁鋼彈與商用 IP 雷區`)
- **ZERO Third-Party IP**: NEVER pass commercial game/anime art into `ImagePaths`, NEVER include sneaker logos or text/kanji/letters in sprites or 16:9 Cut-Ins.
- **STRICTLY ZERO Gundam / Commercial Mecha DNA on `Ω 白金太陽獅王機神`**:
  - **FORBIDDEN**: NO V-fin forehead antenna, NO white-blue-red Gundam faceplate/chin vents, NO twin green Gundam eyes, NO Gundam beam-saber silhouette!
  - **CANON ORIGINAL DESIGN**: **SD 白金太陽獅王機神（Chibi Platinum Solar-Lion Guardian Mecha）** — chunky rounded golden-lion mane helmet with a single sleek glowing sky-cyan panoramic arcade visor (displaying fierce golden LED eyes inside), **crisp pearl-platinum white main armor**, deep royal-navy mechanical joints & twin back cannon pods, crimson shoulder caps, glowing sun-core chest emblem, and an oversized platinum-and-gold sun-hammer wrapped in crisp 2D cel-shaded white-cyan-gold energy aura!

### Law 4 — Exclusive Elemental Glow Hue Wheel & Same-Hero M/F Cohesion (`專屬光效輪盤＋男女統一`)
- `01 焰拳・赤陽 (blaze)`: **Crimson-Orange Comic Flames**
- `02 冰槍・蒼雪 (frost)`: **Exclusive Ice-Cyan Frost Ribbons & Crystal Shards** (with ~35% snow-white outfit accents to pop off blue skies)
- `03 雷刃・迅影 (volt)`: **Pure Electric-Yellow & White Lightning Arcs** (ZERO cyan!)
- `04 森弓・翡翠 (sylvia)`: **Emerald-Green & Gold Gale-Wind Leaf Blades** (**MUST generate on `#FF00FF` pure magenta chroma-key background!**)
- `05 鋼盾・鐵壁 (titan)`: **Molten-Amber & Solar-Gold Shockwave**
- `06 星法・黎明 (nova)`: **Starlight-Violet & Star-Gold Astral Orbits** (ZERO cyan! Cute anthropomorphic **white-and-lilac chibi rabbit-kin beastfolk** for BOTH Male & Female)
- `Ω 白金太陽獅王機神 (zakk_mecha)`: **White-Core Sky-Cyan & Solar-Gold Aura** (100% original SD Solar-Lion Guardian Mecha — ZERO V-fin, ZERO Gundam faceplate!)

### Law 5 — Kid-Friendly 4-State Q版 Emotion & Unified 3/4 RIGHT Facing Rules (`零恐懼四態＋全陣容統一朝右鐵律`)
- **Unified 3/4 RIGHT Facing (`1P/2P 鏡像對稱前提`)**: Every Standing & DMG sprite MUST natively face **3/4 RIGHT** (head gaze, torso, weapon held cleanly in the viewer-right (front) hand pointing UP-RIGHT without crossing the chest/dress, cape billowing LEFT, DMG steam puff exhaling RIGHT) so 1P renders natively and 2P mirrors via `scaleX(-1)` in true head-to-head symmetry. **NEVER naively horizontal-flip an asymmetric or mixed-polarity sprite** (e.g., weapon leaning left while gaze, cape, or DMG steam already face right — flipping turns gaze, cape, and steam backwards; redraw instead).
- **Standing (`450×600` WebP)**: 3/4 front-right heroic combat stance, feet grounded at `maxY = 585px`, active 2D weapon aura.
- **DMG (`450×600` WebP)**: Cute comic battle damage — cheek X-bandage, forehead white bandage, ruffled hair/armor scuff, puffed-cheek determined unyielding expression, tiny comic steam puff exhaling RIGHT, feet locked to the exact same `maxY = 585px` ground-line as Standing (**ZERO realistic blood, cuts, or scary gore!**).
- **KO (`540×420` WebP)**: Cute unyielding chibi defeat — sitting/kneeling bump on head with tiny dizzy comic stars & spiral/>< eyes, holding weapon defensively (**non-humiliating, cute, zero grim death!**).
- **16:9 Cut-In (`768×432` WebP)**: Explosive anime close-up of burning chibi eyes + oversized weapon lunge + bright sunlit gold-crimson radial speedlines (**STRICTLY ZERO text, kanji, katakana, or numbers inside the image!**).

---

## 2. Standing-First Sign-Off & 5 Mandatory QA Gates (`五道量化驗收閘門`)
NEVER generate `DMG / KO / Cut-In` until ALL 13 Standing poses pass **Gates 1–4** via Clean Context Art QA; then enforce **Gate 5** across all 4 states, redraws, and automated pixel checks:
1. **Gate 1 — Head-Size, Eye-Line & Ground-Line Parity Gate**: Composite all 13 Standing sprites side-by-side on one lineup strip; verify every humanoid hero's **head diameter and eye line align within `±5%`** and feet lock to `maxY = 585px`.
2. **Gate 2 — Gender Readability & Anti-Clone-Face Gate**: Verify every Female hero passes Law 1B (thin arched brows, outer eyelash flicks, dual eye highlights, dot nose, soft blush, symmetrical feminine smile, agile feminine stance, unobstructed waist — ZERO masculine face/stance!) and rotates across the 3 female expression archetypes.
3. **Gate 3 — 100% Original IP & Clean Chroma-Key Gate**: Zero commercial IP resemblance, zero green/magenta fringe or enclosed background pockets (`#FF00FF` for `04 sylvia`, `#00FF00` for all others via Pillow BFS flood-fill + 2px despill).
4. **Gate 4 — All 4 Sunlit Stages Readability Gate**: Composite onto `stage_pvp_budokai`, `stage_easy_meadow`, `stage_normal_sanctuary`, and `stage_hard_volcano` — verify zero washout or background color blending.
5. **Gate 5 — Single-Anchor 4-State Continuity, Anti-Style-Drift Redraw & Automated Pixel Symmetry Gate**:
   - Pass each locked Standing sprite as `ImagePaths[0]` when generating its `DMG`, `KO`, and `Cut-In` so hair, outfit, and weapon stay 100% identical across all 4 states.
   - **Anti-Style-Drift Redraw Rule**: When redrawing an existing sprite for facing or pose fixes, ALWAYS anchor `ImagePaths` directly to the original production sprite + sibling M/F & cut-in sprites — **NEVER chain off an unapproved or flatter-style intermediate draft** (prevents brushwork, proportion, and costume drift).
   - **Automated Pixel Lock**: After saving WebPs and rebuilding derived `assets/artbook-shonen/` avatars/stage lineups, update `tests/unit/sprite-facing-manifest.json` and pass `npm run test:unit` (`tests/unit/sprites-facing.test.mjs` verifies dimensions, alpha, 34 M/F horizontal silhouette IoU pairs, and 26 Stand→DMG ground-line continuity checks).


---

## 3. Enemy & Mob Asset Economy & Visual Sign-Off (`敵人省圖、去背與看圖簽核鐵律`)
1. **Standing-Only Regular Mobs (`非魔王小怪只畫站姿，省下 75% 圖量`)**:
   - Regular Solo/Endless mobs (`SHONEN_MOB_HEROES`) MUST use **Standing-only (`450×600` WebP)** with `dmgM` / `koM` / `cutinM` omitted, relying on the engine's built-in CSS hurt-shake, KO tilt-fade, and portrait Cut-In fallback. Reserve 4-state sprites (`Stand / DMG / KO / Cut-In`) strictly for Bosses (`oni_boss`, `zakk_mecha`) and playable heroes.
2. **Bespoke 1-Sprite > Rigid Paper-Doll Layering (`獨立整圖勝過生硬紙娃娃`)**:
   - NEVER use rigid 4-layer paper-doll sticker assembly (`body + headgear + weapon-with-generic-fist + back`) for chibi mobs—it forces stiff poses and "slapped-on sticker" seams. Draw **bespoke, expressive single-standing-sprite** mobs (`mob_*.webp`) and multiply variety via the engine's 7 `ENDLESS_MUTATIONS` & 8 `ENDLESS_SPECIALTIES`.
3. **Strict 3/4 RIGHT Facing, Chroma-Key Choice & Inked Flames (`統一朝右・洋紅底・火焰加粗墨線`)**:
   - Every raw enemy/mob WebP MUST face **3/4 RIGHT** (2P mirrors to face LEFT in battle via CSS `scaleX(-1)`).
   - Use `#FF00FF` pure magenta chroma-key for green-skinned or emerald-rune mobs; `#00FF00` for others.
   - ALL flames, spirit auras, and energy trails MUST have **bold `#1C1917` comic ink outlines and ZERO blurry translucent glow** so chroma-key flood-fill never bleeds green into semi-transparent edges.
4. **Show Artwork Inline Before Committing (`先給使用者看圖再 commit／push`)**:
   - ALWAYS let the user visually inspect generated sprites (`generate_image` inline outputs, or a compact `<agent-embed>` inline base64 widget when compositing) and confirm approval **before** committing or requesting a push. Never rely on local `file:///...` links or external `.md`/`.html` artifact URLs for image sign-off, as remote/mobile clients may block them.
