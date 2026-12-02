# GhanaMarket product categories

Category support is prepared on branch `copilot/ghana-market-story` in `categories.js` and `categories.sql`.

## Enable it

1. Run `categories.sql` in the Supabase SQL Editor. It adds a category column, gives existing products the `Other` category, restricts new values to the supported category list, and adds a category/status index.
2. In `index.html`, add this script tag after the existing inline application script and before `</body>`:

   ```html
   <script src="categories.js"></script>
   ```

The enhancement adds category selection to the seller product form, category chips to the storefront, category labels to product cards, and combined category/search filtering. The insert hook attaches the selected category to new product records. Existing products are automatically given a best-effort display category based on their names until sellers can edit them.

**Important:** The current repository tools available here can add files but cannot apply a partial edit to the large existing `index.html` safely. The script tag is therefore a required integration step before this feature becomes active on the live storefront.
