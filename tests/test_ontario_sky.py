import json, unittest
from pathlib import Path
from scripts.ontario_sky import fire,view,xyz,LAT,LON

class London(unittest.TestCase):
    def test_projection(self):
        self.assertAlmostEqual(view(xyz(LAT,LON,100))[1],90)
        self.assertEqual(fire(0),[274.0,70.1])
        self.assertEqual(fire(1),[80.5,7.4])
    def test_transcript(self):
        p=Path(__file__).resolve().parents[1]/'web/explain-the-light'
        d=json.loads((p/'sky.json').read_text())
        self.assertEqual(len(d['satellites']),9)
        self.assertEqual(d['path'],[fire(i/100) for i in range(101)])
        for t in d['satellites'].values():
            self.assertLess(t['at'][1],0)
            self.assertIn(str(-t['at'][1])+'° below',(p/'index.html').read_text())
