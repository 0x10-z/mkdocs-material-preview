# PyMdown Block Tests

## Admonitions and details

/// note | A note
Blocks end with the same number of slashes.
///

/// details | More information
    type: warning
    open: true

This block starts open.
///

//// tip | Nested
Use more slashes in the outer block.

/// danger
Inner block
///
////

## Tabs

/// tab | First
Content of the first tab
///

/// tab | Second
Content of the second tab
///

## HTML and definitions

//// html | div.grid

/// html | div.card
A card
///

/// html | div.card
Another card
///

////

/// define
Term

- Its definition

///

## Captions

![Icon](../media/icon.png){ width="96" }
/// figure-caption
Numbered figure
///

| Name | Value |
|------|-------|
| a    | 1     |

/// table-caption | <
Numbered table, with the caption above
///

## Callouts

> [!TIP]
> Callouts render as admonitions.

> [!WARNING]- Closed by default
> Hidden content
