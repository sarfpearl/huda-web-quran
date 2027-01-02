# Social images (visual-designer, revised 2026-12-15 to the owner's older brand board)

Files in `social-images/` (generator: `build.py`, Chrome headless + Pillow; free local tools only). Reference: `social-images/reference/brand-board-1.png`, `-2.png` (Figma VrJGGiD0SZthKttQUbW9Tc, node 1616:124393).

## Tokens (read from the board's palette swatches; the 700 px board is low-res, so the hex labels printed on it were used)
| Token | Hex | Use |
|---|---|---|
| Cream | #F8F3EC | profile ground, light cover ground, logo tile on dark |
| Brand green | #0F5A52 | dark ground start, secondary text on cream (7.3:1) |
| Deep green | #0A403A | wordmark and English line on cream (10.5:1), dark ground end |
| Gold | #D4AF37 | thin rules only (1.9:1 on cream, so never text) |
| Gold light | #E9C46B | tagline and URL on green (7.0:1 on #0A403A, 4.8:1 on #0F5A52) |
| Gold text | #7A5C00 | tagline on cream (5.7:1; plain #D4AF37 fails) |

## Rules
- Logo: only `public/Huda_Logo_Master.png`, cropped to its drawn area, never recoloured, never copied from the board.
- Latin type: Poppins everywhere (wordmark "HuDa" 600, tagline 500 caps with .2em spacing, English line 600, URL 500). The board's serif is not used. Tamil line: Tamil Sangam MN Bold (the closest weight to Poppins 600); text unchanged.
- No brand pattern, no stars, no handles. Plain ground, thin gold rule.
- Texts: "HuDa" / "GUIDANCE FOR EVERY MOMENT" / "Quran with meaning, in your language" / "உங்கள் மொழியில் குர்ஆனின் பொருள்" / hudaguidance.com.

## Profiles (flat cream, logo about 64%, centred; no text)
Instagram 1080, YouTube 800, Facebook 720, X 400, WhatsApp 640. Circle crops checked on `contact-sheet.png` (110 px): arch, dome and crescent stay inside the circle and readable.

## Covers (main = cream; block = logo | gold rule | wordmark, tagline, short gold rule, English, Tamil, URL)
- YouTube 2048x1152: block measured x 662-1385, y 427-725; safe area 1235x338 (x 413-1635, y 407-745): inside.
- Facebook 1640x624: block x 410-1229, y 139-484; inside the middle 1280 px.
- X 1500x500: block x 655-1304, y 111-389, right of centre so the profile circle never covers it; inside y 80-420.
- Dark variants in `social-images/dark/*-dark.png`, same sizes and positions: ground gradient #0F5A52 to #0A403A, text cream and light gold.

## Dark variants: why the logo sits on a cream tile
The master logo's dome, arch and beads are dark green; placed straight on deep green they disappear. So the dark covers carry the unchanged logo on a rounded cream tile (radius 12 percent, padding 10 percent). Logo stays fully visible. If the owner dislikes the tile, drop the dark set.

## Concerns
- Tamil line should be read by a Tamil reader.
- On a small phone the YouTube banner text is small; that is the platform's safe area.
- Palette hexes come from the board's printed labels and swatches at 700 px; the Figma file was not opened.
