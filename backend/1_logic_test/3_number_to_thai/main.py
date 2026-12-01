"""
เขียบนโปรแกรมแปลงตัวเลยเป็นคำอ่านภาษาไทย

[Input]
number: positive number rang from 0 to 10_000_000

[Output]
num_text: string of thai number call

[Example 1]
input = 101
output = หนึ่งร้อยเอ็ด

[Example 2]
input = -1
output = number can not less than 0
"""


DIGITS = ["ศูนย์", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"]
# positions inside a group of six digits: units, tens, hundreds, thousands, ten-thousands, hundred-thousands
POSITIONS = ["", "สิบ", "ร้อย", "พัน", "หมื่น", "แสน"]
MAX_NUMBER = 10_000_000


class Solution:

    def number_to_thai(self, number: int) -> str:
        if isinstance(number, bool) or not isinstance(number, int):
            return "number must be an integer"
        if number < 0:
            return "number can not less than 0"
        if number > MAX_NUMBER:
            return f"number can not more than {MAX_NUMBER}"
        if number == 0:
            return DIGITS[0]
        return self._convert(number)

    def _convert(self, number: int) -> str:
        """Convert number > 0. Numbers of 1,000,000 and above are split on "ล้าน"."""
        millions, rest = divmod(number, 1_000_000)
        if millions == 0:
            return self._convert_group(rest, has_higher_group=False)

        text = self._convert(millions) + "ล้าน"
        if rest:
            text += self._convert_group(rest, has_higher_group=True)
        return text

    def _convert_group(self, number: int, has_higher_group: bool) -> str:
        """Convert 1..999,999 digit by digit, applying the Thai reading rules."""
        digits = str(number)
        length = len(digits)
        parts = []
        for i, char in enumerate(digits):
            digit = int(char)
            position = length - i - 1
            if digit == 0:
                continue
            if position == 1:  # tens
                if digit == 1:
                    parts.append("สิบ")  # 10-19: "สิบ" (no "หนึ่ง")
                elif digit == 2:
                    parts.append("ยี่สิบ")  # 20-29: "ยี่สิบ"
                else:
                    parts.append(DIGITS[digit] + "สิบ")
            elif position == 0 and digit == 1 and (length > 1 or has_higher_group):
                parts.append("เอ็ด")  # trailing 1 after something bigger: "เอ็ด"
            else:
                parts.append(DIGITS[digit] + POSITIONS[position])
        return "".join(parts)
