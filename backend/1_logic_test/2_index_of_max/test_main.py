import unittest

from main import Solution


class IndexOfMaxTest(unittest.TestCase):
    def setUp(self):
        self.s = Solution()

    def test_examples(self):
        self.assertEqual(self.s.find_max_index([1, 2, 1, 3, 5, 6, 4]), 5)
        self.assertEqual(self.s.find_max_index([]), "list can not blank")

    def test_other_cases(self):
        self.assertEqual(self.s.find_max_index([7]), 0)
        self.assertEqual(self.s.find_max_index([-5, -2, -9]), 1)
        self.assertEqual(self.s.find_max_index([3, 9, 9, 1]), 1)  # first max wins
        self.assertEqual(self.s.find_max_index([1.5, 2.5, 0]), 1)


if __name__ == "__main__":
    unittest.main()
