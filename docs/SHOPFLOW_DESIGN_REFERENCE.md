# ShopFlow Visual Reference

**Status:** Initial reference-inspired visual pass implemented in ShopFlow. TypeScript and production build pass; browser visual review is pending.

## Intent

Use the supplied fashion storefront as visual inspiration for ShopFlow, BugForge's independent e-commerce practice application. Aim for a clean, editorial shopping experience with strong product discovery and clear purchase actions. Treat the reference as composition and usability guidance; do not copy its Shop.co branding, product images, text, or exact screen design.

## Visual cues to adapt

- Use a light neutral storefront canvas with crisp black text, restrained borders, and a compact black announcement strip where existing ShopFlow content supports it.
- Keep the header simple: ShopFlow identity, a short set of existing shopping destinations, search, and compact account/cart actions. Do not add decorative or nonfunctional controls.
- Give the home page a clear editorial hero: a concise, confident headline, short supporting copy, one primary shopping action, and a relevant ShopFlow image or product composition.
- Follow the hero with purposeful merchandising such as product categories, new arrivals, or best sellers, based on existing ShopFlow features and data.
- Use a structured product grid with consistent image proportions, readable names and prices, and restrained rating or sale details when those values exist.
- Product detail pages should make the gallery, product identity, price, variants, quantity, and add-to-cart action easy to scan.
- Keep cart contents and order summary distinct, with clear quantity controls and checkout progression.
- Present the same hierarchy responsively: desktop product grids can reduce columns on tablets, while mobile prioritizes search, product imagery, variant selection, and purchase actions.

## ShopFlow-specific boundaries

ShopFlow remains visually independent from BugForge's monochromatic platform workspace. This reference does not change ShopFlow's identity, routes, data, checkout behavior, or practice purpose. Preserve every intentional defect and its discoverability; do not repair a behavior as part of a visual pass. Use existing working actions and routes only, and do not seed mock claims such as customer counts, brands, reviews, or ratings unless supported by current ShopFlow data.

## Implementation status

The initial ShopFlow visual pass is implemented. Future refinement remains separately scoped from the BugForge platform, and intentional practice defects must remain intact.
