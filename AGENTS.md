# GeoCASe UI

GeoCASe is a multilingual collection search portal. Nuxt 4 renders the Vue 3 app on the client (`ssr: false`). Nitro serves the API, catalogs, maps and sitemap.

## Choosing a UI pattern

- **New UI** — Use Vue Composition API with `<script setup>`, Nuxt UI 4 components and Tailwind CSS 4. See `app/components/search/FastSearch.vue` for a search control and `app/components/app_markup/app_header/SearchDrawer.vue` for a responsive panel.
- **Legacy fixes** — Keep small fixes focused. When replacing or substantially reworking a component, migrate that component to the new stack. Preserve its props, slots, emitted events and named `v-model` bindings unless the task changes the contract. Check callers before removing wrappers.
- **Mixed components** — Check the template and dependencies even when the script uses Composition API. Both layouts still use `<v-app>` inside the root `<UApp>`. Keep Vuetify registration and styles while consumers remain. Avoid introducing new Vuetify dependencies or Options API mixins.
- **Styling** — Reuse theme tokens in `app/assets/css/tailwind.css` and Nuxt UI defaults in `app/app.config.ts`. Write complete, unprefixed Tailwind classes so the scanner can detect them. Component auto-imports omit folder prefixes, so choose names unique across `app/components/`.

## Simplifying state

- Keep state in the closest component or page that owns it. Use `ref` for mutable values and `computed` for derived values. Pass data down through props and changes up through events or `v-model`.
- Use plain functions for transformations. Extract a composable when several callers need the same reactive behavior. For example, each call to `useToggle()` owns its own state.
- Reuse existing sources of truth such as route query parameters. If unrelated components genuinely need the same mutable value, consider a small keyed Nuxt `useState` for that value.
- Phase out Pinia incrementally. Avoid new stores and new responsibilities in existing stores. When simplifying a feature, trace its readers and writers, move one responsibility at a time and remove the old state once all consumers use the new owner. Check navigation and persisted preferences where relevant. Avoid recreating a whole store inside a composable.

## Where changes belong

- **Navigation and copy** — Use `useAppNavigation().localePath` for localized links. English has no prefix. Keep `/ee` and `/de` in URLs and update all three files in `app/i18n/translations/`. The `ee` to `et` conversion for Nuxt UI and HTML lives in `app/app.vue`.
- **Search** — For URL changes, trace `app/pages/[[locale]]/search.vue`, its bindings to `app/mixins/queryMixin.ts` and `app/stores/query.ts`. For filter semantics, start in `shared/utils/searchQuery.ts`. Both the client and `server/utils/mapSearch.ts` consume it. Check that reloading a filtered URL restores the same filters and that the table and map apply them consistently. Records without coordinates may only appear in the table.
- **Data access** — Reuse same-origin Nitro endpoints. Files under `server/api/` get the `/api` prefix. Files under `server/routes/` map directly to paths such as `/catalog` and `/map`. Keep upstream URLs in server runtime config so tests can substitute local fixtures.

## Review and verification

Use the Node version in `.nvmrc` and npm with `package-lock.json`. See `README.md` for setup.

- Use braces and multiline bodies for control flow. Choose descriptive names and small, single-purpose functions. Make orchestration clear through naming or a short comment. Reread the diff against these preferences.
- Run `npm run lint`, `npm run typecheck` and `npm test` for code changes. Add regression cases under `tests/unit/` for query and data transformations.
- **Never run Playwright tests**, directly or indirectly. This includes individual tests, `npm run test:e2e` and scripts or workflows that invoke Playwright. You may read the specs in `tests/e2e/` to understand expected behavior.
- When replacing UI controls, manually check keyboard focus, mobile layouts and translated labels.
