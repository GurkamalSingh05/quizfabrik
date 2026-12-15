import os, subprocess, tempfile, unittest, secrets
from pathlib import Path
from isolated_agent import command, snapshot, validate

class IsolationTests(unittest.TestCase):
    def test_allowed_paths(self):
        for path in ('../.env','/etc/passwd','../factory/a.js','.git/config','x/y.js','.env'):
            with self.subTest(path=path), self.assertRaises(ValueError):
                validate({path:'test'})

    def test_snapshot(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            (root/'quiz').mkdir()
            (root/'.env').write_text('private')
            (root/'quiz/.gitkeep').touch()
            (root/'quiz/index.html').write_text('quiz')
            self.assertEqual(snapshot(root),{'index.html':'quiz'})
            (root/'quiz/link.js').symlink_to(root/'.env')
            with self.assertRaises(ValueError):
                snapshot(root)

    @unittest.skipUnless(os.getenv('VERIFY_DOCKER'), 'Set VERIFY_DOCKER=1')
    def test_no_network_or_credentials(self):
        args=command('quiz-probe-'+secrets.token_hex(5))
        probe="""
        const fs=require('node:fs'),assert=require('node:assert/strict')
        assert.deepEqual(Object.keys(require('node:os').networkInterfaces()),['lo'])
        assert.equal(process.getuid(),1000)
        for(const name of ['GH_TOKEN','GITHUB_TOKEN','FACTORY_KEY','OPENAI_API_KEY','SSH_AUTH_SOCK'])
          assert.equal(process.env[name],undefined)
        for(const path of ['/var/run/docker.sock','/tmp/.git','/home/node/.ssh','/home/node/.config/gh'])
          assert.equal(fs.existsSync(path),false)
        assert.throws(()=>fs.writeFileSync('/opt/bridge.cjs','test'))
        """
        subprocess.run(args[:-1]+['--entrypoint','node',args[-1],'-e',probe],check=True,timeout=30)

    @unittest.skipUnless(os.getenv('VERIFY_AGENT'), 'Set VERIFY_AGENT=1')
    def test_local_edit(self):
        import runner
        from isolated_agent import isolated
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)/'repo'
            runner.run('git','clone','--quiet','--no-local',str(Path(__file__).resolve().parents[1]),str(root))
            runner.run('git','update-ref','refs/remotes/origin/main','HEAD',cwd=root)
            before=snapshot(root)
            with tempfile.TemporaryFile('w+') as log:
                result=isolated(root,'In quiz/style.css change only --night: #061327; to --night: #061328; . Use one exact edit.',log)
            self.assertEqual(result['status'],'done')
            self.assertTrue(result['message'])
            self.assertIn('--night: #061327;',before['style.css'])
            before['style.css']=before['style.css'].replace('--night: #061327;','--night: #061328;',1)
            self.assertEqual(snapshot(root),before)
            runner.run('git','add','quiz',cwd=root)
            self.assertFalse(runner.verify(root)['flagged'])
