import unittest, tempfile
from pathlib import Path
from unittest.mock import patch
import runner

class RunnerTest(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.issue={'user':{'login':'me'},'state':'open','labels':[{'name':'Building'}]}
        for p in (patch.object(runner,'result',Path(temp.name)/'job.json'),
                  patch.object(runner,'owner','me',create=True),
                  patch.object(runner,'github',return_value=self.issue),
                  patch.object(runner.threading,'Thread')):
            p.start()
            self.addCleanup(p.stop)
        self.task=dict(op='start',number=1,spec='Test')

    def test_lock(self):
        runner.dispatch(self.task)
        with self.assertRaises(ValueError):
            runner.dispatch(self.task)
        with self.assertRaises(ValueError):
            runner.dispatch(dict(op='ack',id=runner.current()['id']))

    def test_author(self):
        self.issue['user']['login']='other'
        with self.assertRaises(ValueError):
            runner.dispatch(self.task)

    def test_state(self):
        self.issue['labels']=[]
        with self.assertRaises(ValueError):
            runner.dispatch(self.task)

if __name__=='__main__':
    unittest.main()
