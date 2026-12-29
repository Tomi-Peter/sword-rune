import unittest
import public_qa

class PublicIdentityTests(unittest.TestCase):
    def setUp(self):
        self.source="1"*40
        self.package="2"*40
        self.manifest={"environment":"QA","sourceCommit":self.source,"commit":self.package,"saveNamespace":"sword-rune-qa"}
        self.html=f"const SR_BASE = 'https://raw.githubusercontent.com/Tomi-Peter/sword-rune/{self.package}/phase1/qa/integrated/';".encode()
        self.digest=public_qa.digest(self.html)

    def check(self,manifest=None,html=None,source=None,package=None,digest=None):
        return public_qa.check_identity(self.manifest if manifest is None else manifest,self.html if html is None else html,source or self.source,package or self.package,digest or self.digest)

    def test_exact_trusted_artifact(self):
        self.assertEqual(self.check(),[])

    def test_old_qa_manifest(self):
        self.assertIn("QA manifest sourceCommit != tested source SHA",self.check(manifest={**self.manifest,"sourceCommit":"3"*40}))

    def test_loader_mismatch_even_if_manifest_new(self):
        self.assertTrue(any("Pinned loader" in e for e in self.check(html=self.html.replace(self.package.encode(),b"3"*40))))

    def test_changed_package_bytes(self):
        self.assertIn("Published index bytes differ from tested package",self.check(html=self.html+b"changed"))

    def test_production_namespace_and_old_package(self):
        errors=self.check(manifest={**self.manifest,"saveNamespace":"sword-rune","commit":"4"*40})
        self.assertEqual(len(errors),2)

    def test_short_or_untrusted_digest_fails(self):
        self.assertTrue(self.check(digest="abcd"))

    def test_missing_or_duplicate_loader_fails(self):
        self.assertTrue(any("Pinned loader" in e for e in self.check(html=b"")))
        self.assertTrue(any("Pinned loader" in e for e in self.check(html=self.html+self.html)))

if __name__=="__main__":
    unittest.main()
