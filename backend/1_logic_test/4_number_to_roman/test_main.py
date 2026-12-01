import unittest

from main import Solution


class NumberToRomanTest(unittest.TestCase):
    def setUp(self):
        self.s = Solution()

    def test_examples(self):
        self.assertEqual(self.s.number_to_roman(101), "CI")
        self.assertEqual(self.s.number_to_roman(-1), "number can not less than 0")

    def test_cases(self):
        cases = {1: "I", 4: "IV", 9: "IX", 14: "XIV", 40: "XL", 90: "XC",
                 400: "CD", 1994: "MCMXCIV", 2024: "MMXXIV", 3999: "MMMCMXCIX"}
        for number, expected in cases.items():
            with self.subTest(number=number):
                self.assertEqual(self.s.number_to_roman(number), expected)

    def test_out_of_range(self):
        self.assertEqual(self.s.number_to_roman(0), "roman numeral has no zero")
        self.assertEqual(self.s.number_to_roman(4000), "number can not more than 3999")


if __name__ == "__main__":
    unittest.main()
