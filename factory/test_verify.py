import os, subprocess, tempfile, unittest
from pathlib import Path
import runner

class VerifyTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)/'repo'
        runner.run('git','clone','--quiet','--no-local',str(Path(__file__).resolve().parents[1]),str(self.root))
        self.git('update-ref','refs/remotes/origin/main','HEAD')

    def git(self,*args):
        return runner.run('git',*args,cwd=self.root)

    def change(self,path,text):
        file = self.root/path
        file.parent.mkdir(exist_ok=True,parents=True)
        with file.open('a') as f:
            f.write(text)
        self.git('add','--',path)

    def test_empty_or_tests_only(self):
        with self.assertRaises(ValueError):
            runner.verify(self.root)
        self.change('quiz/quiz.test.js','\n')
        with self.assertRaises(ValueError):
            runner.verify(self.root)

    @unittest.skipUnless(os.getenv('VERIFY_DOCKER'), 'Set VERIFY_DOCKER=1')
    def test_checks(self):
        self.change('quiz/style.css','\n/* verification */\n')
        result = runner.verify(self.root)
        self.assertFalse(result['flagged'])
        self.assertGreater(int(result['verified']),0)
        self.change('.github/example','example')
        self.assertTrue(runner.verify(self.root)['flagged'])
        self.git('restore','--staged','--','.github')
        (self.root/'.github/example').unlink()
        self.change('quiz/quiz.test.js','\n')
        self.assertTrue(runner.verify(self.root)['flagged'])
        self.change('quiz/broken.test.js',"throw Error('expected failure')")
        with self.assertRaises(subprocess.CalledProcessError):
            runner.verify(self.root)
