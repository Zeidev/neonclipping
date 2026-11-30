"""The video that finishes uploading must survive a page reload.

An in-app update restarts the app and the page then comes back empty, so the file sat in the data folder while every
step answered "önce bir video yükle". /last-upload hands the finished upload back, and the page takes that source again.
"""
import os
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

ROOT = Path(__file__).resolve().parent.parent
VIDEO = b'\x00\x00\x00\x18ftypmp42' + b'neonclipping-source' * 400


class LastUpload(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        os.environ['NEONCLIPPING_DATA_DIR'] = cls.tmp.name
        import importlib
        import app as A
        importlib.reload(A)
        A.probe = lambda p: {'w': 1920, 'h': 1080, 'duration': 12.5}      # no ffprobe in a unit test
        cls.A = A
        from fastapi.testclient import TestClient
        cls.client = TestClient(A.app, client=('127.0.0.1', 40011))      # the PC itself: the phone gate must not refuse it

    @classmethod
    def tearDownClass(cls):
        os.environ.pop('NEONCLIPPING_DATA_DIR', None)
        cls.tmp.cleanup()

    def setUp(self):
        (self.A.DATA / self.A.LAST_FILE).unlink(missing_ok=True)
        for f in self.A.DATA.glob('*.mp4'):
            f.unlink()

    def stream(self, body=VIDEO, name='oyun kaydı.mp4'):
        headers = {'Content-Type': 'video/mp4'}
        if name is not None:
            from urllib.parse import quote
            headers['X-File-Name'] = quote(name)
        r = self.client.post('/upload/stream', content=body, headers=headers)
        self.assertEqual(r.status_code, 200, r.text)
        return r.json()

    def test_a_finished_upload_is_handed_back_after_a_reload(self):
        j = self.stream()
        again = self.client.get('/last-upload').json()
        self.assertEqual(again['id'], j['id'])
        self.assertEqual((again['w'], again['h']), (1920, 1080))
        self.assertEqual(again['duration'], 12.5)
        self.assertEqual(again['name'], 'oyun kaydı.mp4')
        self.assertEqual(again['size'], len(VIDEO))
        self.assertGreater(again['at'], 0)
        self.assertTrue((self.A.DATA / (j['id'] + '.mp4')).exists())

    def test_the_record_survives_a_restart(self):
        j = self.stream()
        import importlib
        importlib.reload(self.A)                       # a fresh process: only what is on disk is left
        self.A.probe = lambda p: {'w': 1, 'h': 1, 'duration': 1}
        from fastapi.testclient import TestClient
        again = TestClient(self.A.app, client=('127.0.0.1', 40012)).get('/last-upload').json()
        self.assertEqual(again['id'], j['id'])

    def test_nothing_is_handed_back_before_any_upload(self):
        self.assertEqual(self.client.get('/last-upload').json(), {})

    def test_a_deleted_video_is_never_handed_back(self):
        j = self.stream()
        (self.A.DATA / (j['id'] + '.mp4')).unlink()
        self.assertEqual(self.client.get('/last-upload').json(), {})

    def test_a_half_written_record_is_ignored(self):
        (self.A.DATA / self.A.LAST_FILE).write_text('{not json', encoding='utf-8')
        self.assertEqual(self.client.get('/last-upload').json(), {})

    def test_a_record_pointing_outside_the_data_folder_is_ignored(self):
        (self.A.DATA / self.A.LAST_FILE).write_text('{"id":"../../etc/passwd","w":1,"h":1,"duration":1}', encoding='utf-8')
        self.assertEqual(self.client.get('/last-upload').json(), {})

    def test_a_name_with_a_path_or_a_line_break_is_cleaned(self):
        j = self.stream(body=b'x' * 100, name='C:\\Users\\x\\kapak\r\nscript.mp4')
        self.assertEqual(j['name'], 'CUsersxkapakscript.mp4')
        self.assertNotIn('\\', self.client.get('/last-upload').json()['name'])

    def test_an_upload_without_a_name_still_works(self):
        j = self.stream(body=b'x' * 100, name=None)
        self.assertEqual(j['name'], '')
        self.assertTrue(self.client.get('/last-upload').json()['id'])

    def test_a_failed_upload_leaves_the_earlier_one_alone(self):
        good = self.stream(body=b'x' * 100, name='iyi.mp4')
        bad = self.client.post('/upload/stream', content=b'', headers={'Content-Type': 'video/mp4'})
        self.assertEqual(bad.status_code, 400)
        self.assertEqual(self.client.get('/last-upload').json()['id'], good['id'])
        self.assertEqual(list(self.A.DATA.glob('*.part')), [])

    def test_the_multipart_route_records_too(self):
        r = self.client.post('/upload', files={'file': ('telefon.mp4', VIDEO, 'video/mp4')})
        self.assertEqual(r.status_code, 200, r.text)
        again = self.client.get('/last-upload').json()
        self.assertEqual(again['id'], r.json()['id'])
        self.assertEqual(again['name'], 'telefon.mp4')

    def test_the_record_is_not_mistaken_for_a_clip(self):
        j = self.stream()
        self.assertEqual(self.client.get('/library').json(), [])
        import storage
        plan = storage.plan(self.A.DATA, 'temp')
        self.assertNotIn(self.A.DATA / self.A.LAST_FILE, plan['files'])
        self.assertTrue((self.A.DATA / (j['id'] + '.mp4')).exists())


if __name__ == '__main__':
    unittest.main()
