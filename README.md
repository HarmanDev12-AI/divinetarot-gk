# ✦ DivineTarot.Gk

Daily cosmic guidance landing page — subscription-based tarot readings delivered every morning. ₹444/month.

## Quick Start

```bash
cd divine-tarot
node server/index.js
```

Then open **http://localhost:3000**

Zero dependencies — uses only Node.js built-in modules.

## Project Structure

```
divine-tarot/
├── server/index.js              # Zero-dep HTTP server
├── public/
│   ├── index.html
│   ├── css/style.css
│   ├── js/app.js
│   └── images/testimonials/     # ← Your portrait + chat screenshots
│       ├── avatar1.jpg ... avatar4.jpg
│       └── chat1.jpg ... chat4.jpg
├── data/
│   ├── tarot-cards.json
│   └── testimonials.json        # ← Edit to manage testimonials
└── package.json
```

## Sections

1. **Hero** — DivineTarot.Gk intro + CTA
2. **Arcana Game** — Click to draw 3 random cards (fun mode, no spread)
3. **Card Reading** — Choose spread (single / three-card / Celtic Cross) and draw
4. **About** — Why tarot + personalised guidance
5. **Testimonials** — 4 subscriber quotes with portrait avatars + "View Chat Proof" buttons that open WhatsApp screenshots
6. **Subscription** — What You Receive / Why Subscription Wins / How to Join / UPI payment card
7. **Contact** — Form + WhatsApp number

## Pricing & Payment Details

- **Price:** ₹444/month
- **UPI ID:** `aleenaarora28@okhdfcbank`
- **Account:** Vivek Srivastava
- **WhatsApp:** +91 84370 78861

All of the above can be edited in `public/index.html` (search for "UPI" or "84370").

## Managing Testimonials

Edit `data/testimonials.json` — each entry supports `name`, `avatar` (image path), `initials`, `rating`, `quote`, and `chatImage` (WhatsApp screenshot path).

To swap photos or chat screenshots, replace the files in `public/images/testimonials/` keeping the same filenames, or update the paths in `testimonials.json`.
