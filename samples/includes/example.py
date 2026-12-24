import os

# --8<-- [start:greet]
def greet(name: str) -> str:
    return f"Hello, {name}!"
# --8<-- [end:greet]


print(greet(os.getlogin()))
