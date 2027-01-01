import copy
import json
import os
import tempfile
import unittest
from pathlib import Path
from PIL import Image
import guard

class GuardTests(unittest.TestCase):
    def setUp(self):
        self.baseline=json.loads((guard.ROOT/"baseline.json").read_text())

    def test_pending_baseline_blocks(self):
        b=copy.deepcopy(self.baseline)
        b["status"]="PENDING_APPROVAL"
        self.assertTrue(guard.validate_baseline(b))

    def test_missing_case_and_wrong_sha_block(self):
        with tempfile.TemporaryDirectory() as d:
            errors=guard.validate_report(self.baseline,{"candidate_sha":"a"*40,"cases":{}},Path(d),"b"*40)
        self.assertTrue(any("SHA mismatch" in e for e in errors))
        self.assertTrue(any("coverage" in e for e in errors))

    def test_real_phone_sizes_and_all_class_cards(self):
        self.assertIn((360,674),guard.VIEWPORTS)
        self.assertIn((360,730),guard.VIEWPORTS)
        self.assertEqual(len(guard.case_ids()),117)
        self.assertEqual(len(guard.CLASSES),4)

    def test_visual_diff_detects_missing_art(self):
        with tempfile.TemporaryDirectory() as d:
            a,b=Path(d)/"a.png",Path(d)/"b.png"
            Image.new("RGB",(10,10),"blue").save(a)
            Image.new("RGB",(10,10),"white").save(b)
            self.assertEqual(guard.diff_ratio(a,a),0)
            self.assertEqual(guard.diff_ratio(a,b),1)
            with self.assertRaises(ValueError): guard.diff_ratio(a,b,(0,0,100,100))

    def test_no_performance_without_measurements(self):
        with tempfile.TemporaryDirectory() as d:
            errors=guard.validate_report(self.baseline,{"candidate_sha":"a"*40,"cases":{}},Path(d),"a"*40)
        self.assertEqual(sum("NOT_TESTED (3 real samples" in e for e in errors),3)

    def test_layout_overlap_and_clip_geometry(self):
        label={"top":282.5,"bottom":302.5,"left":19,"right":47.6}
        button={"top":271,"bottom":315,"left":96.1,"right":168.1}
        self.assertEqual(guard.rect_overlap_area(label,button),0)
        self.assertGreater(guard.rect_overlap_area(label,{**button,"left":40}),0)
        modal={"top":106.25,"bottom":483,"left":11,"right":309}
        below_fold={"top":446.2,"bottom":490.2,"left":221,"right":293}
        after_scroll={"top":439.2,"bottom":483.2,"left":221,"right":293}
        self.assertFalse(guard.rect_fully_inside(below_fold,modal))
        self.assertTrue(guard.rect_fully_inside(after_scroll,modal))

    def test_detect_markup_without_art(self):
        # Synthetic known regression: image validator must reject a white 1px placeholder.
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ.get('REGRESSION_CHROMIUM_EXECUTABLE'))
            page=browser.new_page()
            page.set_content('<div class="advCard"><span class="stageMark">기본</span></div>')
            self.assertEqual(page.locator(".advCard img").count(),0)
            page.set_content('<img id="sample" style="width:20px;height:20px" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=">')
            self.assertTrue(page.locator("#sample").evaluate(guard.IMAGE_JS))
            page.set_content('<img id="sample" style="width:48px;height:48px;opacity:0" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2248%22 height=%2248%22%3E%3Crect width=%2248%22 height=%2248%22 fill=%22red%22/%3E%3C/svg%3E">')
            page.locator("#sample").evaluate("img=>img.decode()")
            self.assertIn("hidden",page.locator("#sample").evaluate(guard.IMAGE_JS))
            page.locator("#sample").evaluate("n=>n.style.opacity=1")
            self.assertEqual(page.locator("#sample").evaluate(guard.IMAGE_JS),"")
            browser.close()

if __name__=="__main__": unittest.main()
