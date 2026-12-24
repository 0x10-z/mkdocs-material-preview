# Project Option Tests

This syntax depends on [`mkdocs.yml`](mkdocs.yml). It is off if the project does not enable it.

## Snippets

--8<-- "includes/note.md"

```py title="example.py"
--8<-- "includes/example.py:greet"
```

## Glossary

HTML and W3C are defined in `includes/abbreviations.md`, added with `auto_append`.

## Smart symbols

(c) (r) (tm) --> <-- <--> +/- =/= 1/2 3/4 1st 2nd

## Math

Inline \(e^{i\pi} + 1 = 0\) and block:

\[
\sum_{k=1}^{n} k = \frac{n(n+1)}{2}
\]

## Custom block types

/// version-added | Added in 1.0.0
The type `version-added` is in the `types` option.
///

## Linked tabs

Selecting a tab changes both sets.

=== ":simple-python: Python"

    ```py
    print("Hello")
    ```

=== ":simple-javascript: JavaScript"

    ```js
    console.log("Hello");
    ```

And the second set:

=== ":simple-python: Python"

    Install it with `pip`.

=== ":simple-javascript: JavaScript"

    Install it with `npm`.

## Light and dark images

![Light theme](../media/screenshots/buttons-images.png#only-light){ width="300" }
![Dark theme](../media/icon.png#only-dark){ width="96" }
