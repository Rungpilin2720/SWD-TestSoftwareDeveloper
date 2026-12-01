import unittest

from main import Solution


class FindTailingZeroTest(unittest.TestCase):
    def setUp(self):
        self.s = Solution()

    def test_examples(self):
        self.assertEqual(self.s.find_tailing_zeroes(7), 1)
        self.assertEqual(self.s.find_tailing_zeroes(-10), "number can not be negative")

    def test_edges_and_big(self):
        self.assertEqual(self.s.find_tailing_zeroes(0), 0)
        self.assertEqual(self.s.find_tailing_zeroes(4), 0)
        self.assertEqual(self.s.find_tailing_zeroes(5), 1)
        self.assertEqual(self.s.find_tailing_zeroes(25), 6)
        self.assertEqual(self.s.find_tailing_zeroes(100), 24)
        self.assertEqual(self.s.find_tailing_zeroes(10**18), 249999999999999995)

    def test_invalid_type(self):
        self.assertIsInstance(self.s.find_tailing_zeroes(1.5), str)
        self.assertIsInstance(self.s.find_tailing_zeroes(True), str)


if __name__ == "__main__":
    unittest.main()
