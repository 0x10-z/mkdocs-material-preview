# Formatting Tests

## Text

- ==This was marked (highlight)==
- ^^This was inserted (underline)^^
- ~~This was deleted (strikethrough)~~
- H~2~O and A^T^A

## Keys

++ctrl+alt+del++, ++cmd+shift+p++, ++enter++, ++arrow-up++ and ++"Custom key"++

## Task list

- [x] Write the plugin
- [ ] Release it
    - [x] Update the docs
    - [ ] Push the tag

## Admonitions

!!! note ""
    An empty title removes the title bar.

!!! warning annotate "With a modifier"
    The `annotate` modifier no longer breaks the admonition.

## Code

``` { .py title="calculator.py" hl_lines="3-4" linenums="1" }
class Calculator:
    """Adds numbers."""
    def __init__(self):
        self.result = 0

    def add(self, value: int) -> "Calculator":
        self.result += value  # chainable
        return self
```
