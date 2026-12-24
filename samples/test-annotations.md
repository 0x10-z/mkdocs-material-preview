# Annotation Tests

Click the circles to open the annotations.

## In text

Annotations add details (1) without breaking the flow of the text (2).
{ .annotate }

1.  They can contain **any** Markdown. (1)
    { .annotate }

    1.  Even another annotation.

2.  Such as code:

    ```py
    print("Hello")
    ```

## In code

``` yaml title="mkdocs.yml"
theme:
  name: material # (1)!
  features:
    - content.code.annotate # Keeps the comment (2)
```

1.  The `!` after the marker removes the comment characters.
2.  Without it, the comment stays.

## In admonitions

!!! note annotate "Title (1)"

    Content (2)

1.  From the title.
2.  From the content.
