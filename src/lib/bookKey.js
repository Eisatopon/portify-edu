// Unique key of a book for favourites, ratings and reading history.
// `id` is shared by some editions of the same subject and grade; those books
// carry their own `key` (see scripts/fixBookKeys.cjs).
export function bookKey(book) {
  return book?.key || book?.id;
}
