# Tab Merge N Sort legacy core

Source version `0.99.1` from commit `77720836593e657a1e191a22d0d0b1da8ac3eb1e`. The archive has no browser manifest or install task. The source revision retains the former complete implementation and its licenses.

- `extension_chrome/src/policy.js` owns stable numeric/case-insensitive ordering, pinned tab precedence, eligible windows, and saved `sortBy` choices.
- `background.js` covers invoked-window routing, merge, current-window sort, all-window sort, merge-and-sort, and post-move readback. Incognito windows stay outside regular operations.
- Safari's legacy policy matched Chrome's. Safari lacked the Chrome `tabs.move` operation.

Run `deno test --no-config tests/tab_merge_n_sort_test.ts` in this directory for retained policy and simulated worker tests.
