# Corebyte — layout base

Static HTML/CSS/JavaScript, based on the Corebyte style guide. `css/style.css` is the only stylesheet and `js/app.js` only handles the responsive navigation and footer year. No framework or build step is required.

## Assets
- `assets/logos/*.svg`: scalable Corebyte wordmark and symbol, recreated from the provided reference. Compare with the official master logo before publishing.
- `assets/icons/*.svg`: 14 scalable English-named icons.
- `assets/images/*.webp`: English-inspired Corebyte hero crop and individual high-resolution *illustrative* hardware renders. They are not official product photography; do not advertise them as specific real SKUs.
- Source asset kit was based on `corebyte-assets(1).zip` and previously generated artwork.

## API integration (later)

Replace the sample content inside `<div id="featured-products" data-products-grid>` using `GET /v1/corebyte-product` (the Spring Boot response is paginated with a `content` array). Use product `imageUrl`, `name`, `price` and `stock` returned by the API. Remove placeholder products before publication. Categories in this static base are navigation placeholders; the current backend has no category field/filter.

## Preview

Run the repository with VS Code Live Server or another static HTTP server; open `index.html`. Linked pages already exist in your project but their content is not part of this branch. New frontend modules should use the same stylesheet.
