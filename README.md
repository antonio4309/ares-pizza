# ARES PIZZA — Make It Yours

Vertical, phone-first interactive pizza builder for Ant's Ares brand.
Flow mirrors the reference reel: closed branded box → tap to open →
grab-and-drop toppings (tomato sauce, mozzarella, pepperoni, mushrooms,
basil) onto a photoreal dough → live paper receipt → oven timer →
baked pizza → close the box.

- Static site: `index.html`, `styles.css`, `script.js`, `assets/`
  (photoreal WebP cut-outs, ~640KB total). No build step.
- Drag-and-drop is the primary interaction (Pointer Events, touch +
  mouse); tap/keyboard fallback; aria live region; reduced-motion safe.
- Prices are demo/sample prices, labelled on the receipt.
  Full build (base + all five toppings) = £19.00.
- Brand: terracotta #C85A32, olive #4A5D3F, cream #F5EFE6,
  Playfair Display + Plus Jakarta Sans, exact Ares helmet mark.
- Deploy: import this repo into Vercel as a static site (no framework,
  no build command, root directory = repo root).
