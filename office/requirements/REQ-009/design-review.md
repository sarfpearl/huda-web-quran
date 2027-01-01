# REQ-009 design review (2027-01-01)

**DESIGN CHANGES**

| Screen | Defect | Measured | Expected | Screenshot (design-review/) | Fix |
|---|---|---|---|---|---|
| Hero, 1280x800, en + ta | Video autoplay ஆகுது, ஆனா pause button முதல் screen-க்குக் கீழே | button y 816–860, viewport 800 | button 800-க்குள் (phone height-ஐ viewport பொறுத்துக் குறை) | 1280x800-toggle-below-fold.png | frontend-developer |
| Inside the app, Prototype tag (light) | contrast குறைவு | 11px #a97c33 on #f5f1e8 = 3.3:1 | 4.5:1 | 375-ta-proto-contrast.png | frontend-developer |

Checked (Chrome headless): 375 / 768 / 1280, en + ta: horizontal overflow 0, CLS ≈ 0, play/pause labels, hover tooltip, off-screen pause, 4 images load; reduced motion (375 en): starts paused. Not checked: keyboard focus, real iPhone/Safari.
