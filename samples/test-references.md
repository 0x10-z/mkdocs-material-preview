# Footnote, Definition and Abbreviation Tests

## Footnotes

A sentence with a footnote.[^1] Another one,[^long] and the first again.[^1]

[^1]: A short footnote.
[^long]:
    A footnote with several paragraphs.

    They are indented by four spaces.

## Definition lists

`Lorem ipsum`
:   Dolor sit amet, consectetur adipiscing elit.

`Cras arcu libero`

:   Aliquam metus eros, pretium sed nulla.

    A second paragraph.

## Abbreviations

The HTML specification is maintained by the W3C. The PR was merged.

*[PR]: Pull request

## Critic markup

Text can be {--deleted--}, {++added++}, {~~replaced~>changed~~}, {==highlighted==} and {>>commented<<}.

{++

A whole block that was added.

++}

## Inline code

The `#!python range(10)` function and `#!js const a = "text";`.
