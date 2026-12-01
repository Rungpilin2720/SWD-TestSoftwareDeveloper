"""
เขียบนโปรแกรมแปลงตัวเลยเป็นตัวเลข roman

[Input]
number: list of numbers

[Output]
roman_text: roman number

[Example 1]
input = 101
output = CI

[Example 2]
input = -1
output = number can not less than 0
"""


ROMAN_SYMBOLS = [
    (1000, "M"),
    (900, "CM"),
    (500, "D"),
    (400, "CD"),
    (100, "C"),
    (90, "XC"),
    (50, "L"),
    (40, "XL"),
    (10, "X"),
    (9, "IX"),
    (5, "V"),
    (4, "IV"),
    (1, "I"),
]
MAX_NUMBER = 3999  # standard roman numerals have no symbol above "MMMCMXCIX"


class Solution:

    def number_to_roman(self, number: int) -> str:
        if isinstance(number, bool) or not isinstance(number, int):
            return "number must be an integer"
        if number < 0:
            return "number can not less than 0"
        if number == 0:
            return "roman numeral has no zero"
        if number > MAX_NUMBER:
            return f"number can not more than {MAX_NUMBER}"

        # Greedy: always take the biggest symbol that still fits.
        result = []
        for value, symbol in ROMAN_SYMBOLS:
            count, number = divmod(number, value)
            result.append(symbol * count)
        return "".join(result)
