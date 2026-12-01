"""
เขียบนโปรแกรมหาจำนวนเลข 0 ที่ออยู่ติดกันหลังสุดของค่า factorial โดยห้ามใช้ function from math

[Input]
number: as an integer

[Output]
count: count of tailing zero as an integer

[Example 1]
input = 7
output = 1

[Example 2]
input = -10
output = number can not be negative
"""


class Solution:

    def find_tailing_zeroes(self, number: int) -> int | str:
        # bool is a subclass of int, reject it explicitly
        if isinstance(number, bool) or not isinstance(number, int):
            return "number must be an integer"
        if number < 0:
            return "number can not be negative"

        # Every trailing zero of n! comes from a factor pair (2, 5).
        # There are always more 2s than 5s, so we only count the 5s:
        # n // 5 + n // 25 + n // 125 + ...
        # Runs in O(log5 n) and never computes the factorial itself.
        count = 0
        divisor = 5
        while divisor <= number:
            count += number // divisor
            divisor *= 5
        return count
