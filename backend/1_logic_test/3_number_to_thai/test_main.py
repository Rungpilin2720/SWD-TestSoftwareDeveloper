import unittest

from main import Solution


class NumberToThaiTest(unittest.TestCase):
    def setUp(self):
        self.s = Solution()

    def test_examples(self):
        self.assertEqual(self.s.number_to_thai(101), "หนึ่งร้อยเอ็ด")
        self.assertEqual(self.s.number_to_thai(-1), "number can not less than 0")

    def test_cases(self):
        cases = {
            0: "ศูนย์",
            1: "หนึ่ง",
            10: "สิบ",
            11: "สิบเอ็ด",
            20: "ยี่สิบ",
            21: "ยี่สิบเอ็ด",
            22: "ยี่สิบสอง",
            100: "หนึ่งร้อย",
            111: "หนึ่งร้อยสิบเอ็ด",
            1_000: "หนึ่งพัน",
            1_234: "หนึ่งพันสองร้อยสามสิบสี่",
            10_000: "หนึ่งหมื่น",
            100_000: "หนึ่งแสน",
            1_000_000: "หนึ่งล้าน",
            1_000_001: "หนึ่งล้านเอ็ด",
            2_500_000: "สองล้านห้าแสน",
            10_000_000: "สิบล้าน",
        }
        for number, expected in cases.items():
            with self.subTest(number=number):
                self.assertEqual(self.s.number_to_thai(number), expected)

    def test_out_of_range(self):
        self.assertIsInstance(self.s.number_to_thai(10_000_001), str)
        self.assertNotEqual(self.s.number_to_thai(10_000_001), "สิบล้านหนึ่ง")


if __name__ == "__main__":
    unittest.main()
