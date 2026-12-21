# Shared fixtures of the ListSpec v1 contract

`list-spec-v1.json` is a **byte-for-byte copy** of
`tests/Fixtures/Admin/list-spec-v1.json` in the `back` repository. JSON has no comments, so the
warning lives here: **do not edit the copy.**

The file is the contract in executable form (`back/src/Admin/List/README.md`). Pest runs it
against the PHP parser (`back/tests/Unit/Admin/List/ListSpecParserTest.php`), Vitest runs it
against this one (`../__tests__/listSpecContract.test.ts`). The two parsers agree for as long
as the two files are the same.

## Changing it

A change to this file is a change of contract. It is made in `back` first, copied here, and
shipped as a pair of merge requests, one per repository — or it is a bug in one of them.

```bash
# from the directory that holds both repositories
cp back/tests/Fixtures/Admin/list-spec-v1.json \
   front/src/components/admin/list/core/__fixtures__/list-spec-v1.json

# and to check that nothing drifted
cmp back/tests/Fixtures/Admin/list-spec-v1.json \
    front/src/components/admin/list/core/__fixtures__/list-spec-v1.json
```

The copy is listed in `.prettierignore`: a formatter that rewrote it would make it differ from
its source without changing a single case.

If a case fails here and passes in `back`, the parsers disagree: fix the parser, or report the
case. Never bend the fixture on one side.

## The users definition

`list-definition-user.json` is a **byte-for-byte copy** of
`tests/Fixtures/Admin/list-definition-user.json` in `back`: the schema `UserListDefinition`
describes (fields, operators, choices, which fields sort and count). The back owns which fields
and operators exist; `userListConfig.ts` only renders them. Vitest checks that every field,
operator, choice, sort and facet the config offers is in this file
(`users/__tests__/userListConfig.test.ts`), so the list never offers a filter the server
refuses.

Same rules as above: changed in `back` first (`UPDATE_LIST_FIXTURES=1` regenerates it there),
copied here unchanged, listed in `.prettierignore`.

```bash
cp back/tests/Fixtures/Admin/list-definition-user.json \
   front/src/components/admin/list/core/__fixtures__/list-definition-user.json
cmp back/tests/Fixtures/Admin/list-definition-user.json \
    front/src/components/admin/list/core/__fixtures__/list-definition-user.json
```

## The networks and communities definitions

`list-definition-network.json` and `list-definition-community.json` are **byte-for-byte copies**
of the files of the same name in `back/tests/Fixtures/Admin/`: the schemas of
`NetworkListDefinition` and `CommunityListDefinition`. `networkListConfig.ts` and
`communityListConfig.ts` render them, checked by `networks/__tests__/networkListConfig.test.ts`
and `communities/__tests__/communityListConfig.test.ts` (shared checks in
`../__tests__/configContract.ts`). Same rules as above.

```bash
for entity in network community; do
  cp back/tests/Fixtures/Admin/list-definition-$entity.json \
     front/src/components/admin/list/core/__fixtures__/list-definition-$entity.json
  cmp back/tests/Fixtures/Admin/list-definition-$entity.json \
      front/src/components/admin/list/core/__fixtures__/list-definition-$entity.json
done
```

## The bookings definition

`list-definition-booking.json` is a **byte-for-byte copy** of the file of the same name in
`back/tests/Fixtures/Admin/`: the schema of `BookingListDefinition`. `bookingListConfig.ts`
renders it, checked by `bookings/__tests__/bookingListConfig.test.ts`. Same rules as above.

```bash
cp back/tests/Fixtures/Admin/list-definition-booking.json \
   front/src/components/admin/list/core/__fixtures__/list-definition-booking.json
cmp back/tests/Fixtures/Admin/list-definition-booking.json \
    front/src/components/admin/list/core/__fixtures__/list-definition-booking.json
```

## The materials definition

`list-definition-material.json` is a **byte-for-byte copy** of the file of the same name in
`back/tests/Fixtures/Admin/`: the schema of `MaterialListDefinition`. `materialListConfig.ts`
renders it, checked by `materials/__tests__/materialListConfig.test.ts`. Same rules as above.

```bash
cp back/tests/Fixtures/Admin/list-definition-material.json \
   front/src/components/admin/list/core/__fixtures__/list-definition-material.json
cmp back/tests/Fixtures/Admin/list-definition-material.json \
    front/src/components/admin/list/core/__fixtures__/list-definition-material.json
```
